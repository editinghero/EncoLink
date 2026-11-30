import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { decryptEncryptedData, hashToken } from '../lib/crypto';
import { formatDuration, getTimezoneOffset, getUserTimezone, verifyTimelock } from '../lib/time';
import type { AppSettings, TimelockData } from '../types/encolink';
import { PadlockShieldIcon } from './BrandIcons';
import { PasswordInput } from './PasswordInput';

interface DecryptViewProps {
  encryptedData: string;
  settings: AppSettings;
  onGoHome: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type DecryptAction = 'go' | 'copy';

interface BlockedState {
  timelock: TimelockData;
  remainingMs: number;
  syncedAtClientMs: number;
  error?: boolean;
}

export function DecryptView({
  encryptedData,
  settings,
  onGoHome,
  onNotify,
}: DecryptViewProps) {
  const token = hashToken(encryptedData);
  const storageKey = `encolink_once_${token}`;

  const [password, setPassword] = useState('');
  const [busyAction, setBusyAction] = useState<DecryptAction | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(() => {
    const state = window.history.state as
      | { encolinkRedirected?: boolean; encolinkToken?: string; encolinkUrl?: string }
      | null;
    if (state?.encolinkRedirected && state.encolinkToken === token && state.encolinkUrl) {
      return state.encolinkUrl;
    }
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navEntries[0]?.type === 'back_forward') {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { url?: string };
          if (parsed.url) return parsed.url;
        }
      } catch {
      }
    }
    return null;
  });

  const [returnedFromRedirect, setReturnedFromRedirect] = useState<boolean>(() => {
    const state = window.history.state as
      | { encolinkRedirected?: boolean; encolinkToken?: string }
      | null;
    if (state?.encolinkRedirected && state.encolinkToken === token) {
      return true;
    }
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return navEntries[0]?.type === 'back_forward' && Boolean(sessionStorage.getItem(storageKey));
  });

  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState<BlockedState | null>(null);
  const [liveRemainingMs, setLiveRemainingMs] = useState<number>(0);

  const redirectTimerRef = useRef<number | null>(null);
  const copyResetRef = useRef<number | null>(null);
  const redirectedInVisitRef = useRef(false);

  const clearRedirectTimer = useCallback(() => {
    if (redirectTimerRef.current !== null) {
      window.clearInterval(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setRedirectCountdown(null);
  }, []);

  const performOneTimeRedirect = useCallback(
    (targetUrl: string) => {
      clearRedirectTimer();
      redirectedInVisitRef.current = true;
      setReturnedFromRedirect(true);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ url: targetUrl, at: Date.now() }));
      } catch {
      }
      try {
        window.history.replaceState(
          {
            ...(window.history.state || {}),
            encolinkRedirected: true,
            encolinkToken: token,
            encolinkUrl: targetUrl,
          },
          ''
        );
      } catch {
      }
      window.location.assign(targetUrl);
    },
    [clearRedirectTimer, storageKey, token]
  );

  useEffect(() => {
    const handlePageHide = () => {
      clearRedirectTimer();
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      clearRedirectTimer();
      const state = window.history.state as
        | { encolinkRedirected?: boolean; encolinkToken?: string; encolinkUrl?: string }
        | null;
      if (event.persisted || redirectedInVisitRef.current || state?.encolinkRedirected) {
        setReturnedFromRedirect(true);
        if (state?.encolinkToken === token && state.encolinkUrl) {
          setUnlockedUrl(state.encolinkUrl);
        }
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      clearRedirectTimer();
      if (copyResetRef.current !== null) {
        window.clearTimeout(copyResetRef.current);
      }
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [clearRedirectTimer, token]);

  useEffect(() => {
    if (!blocked || blocked.error) return;

    const tick = () => {
      const elapsed = Date.now() - blocked.syncedAtClientMs;
      const next = Math.max(0, blocked.remainingMs - elapsed);
      setLiveRemainingMs(next);
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [blocked]);

  const copyText = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        onNotify('Link copied to clipboard', 'success');
        if (copyResetRef.current !== null) {
          window.clearTimeout(copyResetRef.current);
        }
        copyResetRef.current = window.setTimeout(() => setCopied(false), 1800);
        return true;
      } catch {
        onNotify('Unable to copy automatically', 'error');
        return false;
      }
    },
    [onNotify]
  );

  const handleDecrypt = async (action: DecryptAction) => {
    if (!password) {
      setErrorMessage('Enter the password to decrypt this link.');
      return;
    }

    clearRedirectTimer();
    setErrorMessage(null);
    setBlocked(null);
    setBusyAction(action);

    try {
      const payload = decryptEncryptedData(encryptedData, password);
      if (!payload) {
        setErrorMessage('Incorrect password. Please check and try again.');
        onNotify('Incorrect password', 'error');
        return;
      }

      if (payload.timelock) {
        try {
          const check = await verifyTimelock(payload.timelock);
          if (!check.allowed) {
            setBlocked({
              timelock: payload.timelock,
              remainingMs: check.remainingMs,
              syncedAtClientMs: Date.now(),
            });
            setLiveRemainingMs(check.remainingMs);
            onNotify('Link is currently time-locked', 'info');
            return;
          }
        } catch {
          setBlocked({
            timelock: payload.timelock,
            remainingMs: 0,
            syncedAtClientMs: Date.now(),
            error: true,
          });
          onNotify('Could not verify server time', 'error');
          return;
        }
      }

      setUnlockedUrl(payload.url);

      if (action === 'copy') {
        setReturnedFromRedirect(false);
        await copyText(payload.url);
        return;
      }

      const delay = settings.autoRedirect ? Math.max(0, settings.redirectDelay) : 0;

      if (delay === 0) {
        performOneTimeRedirect(payload.url);
        return;
      }

      let remaining = delay;
      setRedirectCountdown(remaining);
      redirectTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          performOneTimeRedirect(payload.url);
        } else {
          setRedirectCountdown(remaining);
        }
      }, 1000);
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetLock = () => {
    clearRedirectTimer();
    setUnlockedUrl(null);
    setReturnedFromRedirect(false);
    setBlocked(null);
    setErrorMessage(null);
    setPassword('');
    try {
      sessionStorage.removeItem(storageKey);
      window.history.replaceState(
        {
          ...(window.history.state || {}),
          encolinkRedirected: false,
          encolinkUrl: undefined,
        },
        ''
      );
    } catch {
    }
  };

  const userTz = getUserTimezone();
  const userOffset = getTimezoneOffset();

  return (
    <div className="w-full max-w-lg mx-auto py-8 md:py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="space-y-4"
      >
        {blocked && (
          <div className="rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-6 md:p-7 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-warning/15 text-warning flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-foreground">
                  {blocked.timelock.type === 'datetime' ? 'Link Time-Locked' : 'Outside Access Window'}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {blocked.timelock.type === 'datetime'
                    ? `Unlocks on ${new Date(blocked.timelock.unlock).toLocaleString()}`
                    : `Available daily from ${blocked.timelock.start} to ${blocked.timelock.end}`}
                </p>
                <p className="text-xs text-muted-foreground/80 mt-1">
                  {userTz} · UTC{userOffset}
                </p>
              </div>
            </div>

            {blocked.error ? (
              <div className="rounded-2xl bg-destructive/12 border border-destructive/25 p-3.5 flex items-start gap-2.5 text-sm text-destructive">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Internet connection required to verify server time.</span>
              </div>
            ) : (
              <div className="rounded-3xl bg-surface-2/80 border border-border p-5 text-center">
                <div className="text-2xl md:text-3xl font-mono font-bold tabular-nums text-primary">
                  {formatDuration(liveRemainingMs)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Verified server time remaining
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleDecrypt('go')}
                disabled={busyAction !== null}
                className="h-12 px-4 rounded-full btn-primary-glow disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${busyAction ? 'animate-spin' : ''}`} />
                <span>Check Again</span>
              </motion.button>
              <button
                type="button"
                onClick={onGoHome}
                className="h-12 px-4 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Home</span>
              </button>
            </div>
          </div>
        )}

        {unlockedUrl && !blocked ? (
          <div className="rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-6 md:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-success/15 text-success flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground">
                    Link Unlocked
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    {redirectCountdown !== null
                      ? `Redirecting in ${redirectCountdown}s`
                      : returnedFromRedirect
                        ? 'Returned from link · Auto-redirect paused'
                        : 'Decrypted locally in your browser'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-2/80 border border-border p-4">
              <a
                href={unlockedUrl}
                rel="noopener noreferrer"
                className="block font-mono text-sm text-primary break-all hover:underline"
              >
                {unlockedUrl}
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {redirectCountdown !== null ? (
                <>
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => performOneTimeRedirect(unlockedUrl)}
                    className="h-12 px-4 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>Go Now</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => {
                      clearRedirectTimer();
                      onNotify('Redirect cancelled', 'info');
                    }}
                    className="h-12 px-4 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>Cancel</span>
                  </button>
                </>
              ) : (
                <>
                  <a
                    href={unlockedUrl}
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      performOneTimeRedirect(unlockedUrl);
                    }}
                    className="h-12 px-4 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>Open Link</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => copyText(unlockedUrl)}
                    className="h-12 px-4 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </>
              )}
            </div>

            <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleResetLock}
                className="text-muted-foreground hover:text-foreground font-semibold py-1.5 transition-colors"
              >
                Lock again
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="text-muted-foreground hover:text-foreground font-semibold py-1.5 transition-colors"
              >
                Encrypt new link
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-6 md:p-7 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                <PadlockShieldIcon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">
                  Protected Link
                </h1>
                <p className="text-xs text-muted-foreground">
                  AES-256 · Enter password to unlock
                </p>
              </div>
            </div>

            <PasswordInput
              id="decrypt-password"
              label="Password"
              value={password}
              onChange={(val) => {
                setPassword(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Enter decryption password"
              onEnter={() => handleDecrypt('go')}
              autoFocus
            />

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl bg-destructive/12 border border-destructive/25 px-4 py-3 flex items-center gap-2.5 text-sm text-destructive font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleDecrypt('go')}
                disabled={busyAction !== null}
                className="h-12 px-5 rounded-full btn-primary-glow disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>{busyAction === 'go' ? 'Decrypting...' : 'Decrypt & Go'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleDecrypt('copy')}
                disabled={busyAction !== null}
                className="h-12 px-5 rounded-full bg-secondary hover:bg-secondary/80 border border-border disabled:opacity-60 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Copy className="w-4 h-4 text-primary" />
                <span>{busyAction === 'copy' ? 'Decrypting...' : 'Decrypt & Copy'}</span>
              </motion.button>
            </div>

            <div className="pt-2 border-t border-border/70 flex items-center justify-between">
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground py-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Create encrypted link</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
