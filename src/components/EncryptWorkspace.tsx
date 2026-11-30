import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  ClipboardPaste,
  Clock,
  Copy,
  Layers,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BOOKMARKLET_NAME,
  buildBookmarkletCode,
  buildEncryptedLink,
  extractUrls,
  generateSecurePassword,
  isValidUrl,
  normalizeUrlInput,
} from '../lib/crypto';
import { getTimezoneOffset, getUserTimezone } from '../lib/time';
import type {
  AppSettings,
  EncryptedResult,
  EncryptMode,
  TimelockData,
  TimelockType,
} from '../types/encolink';
import { BrandLinkMark, PadlockShieldIcon } from './BrandIcons';
import { PasswordInput } from './PasswordInput';

interface EncryptWorkspaceProps {
  activeMode: EncryptMode;
  direction: number;
  initialUrl: string;
  settings: AppSettings;
  onResults: (results: EncryptedResult[]) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function EncryptWorkspace({
  activeMode,
  direction,
  initialUrl,
  settings,
  onResults,
  onNotify,
}: EncryptWorkspaceProps) {
  const [singleUrl, setSingleUrl] = useState(initialUrl);
  const [singlePassword, setSinglePassword] = useState('');

  useEffect(() => {
    if (initialUrl) {
      setSingleUrl(initialUrl);
    }
  }, [initialUrl]);

  const [bulkText, setBulkText] = useState('');
  const [bulkPassword, setBulkPassword] = useState('');

  const [clipboardUrls, setClipboardUrls] = useState<string[]>([]);
  const [clipboardPassword, setClipboardPassword] = useState('');

  const [timelockUrl, setTimelockUrl] = useState('');
  const [timelockPassword, setTimelockPassword] = useState('');
  const [timelockType, setTimelockType] = useState<TimelockType>('datetime');
  const [unlockDatetime, setUnlockDatetime] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('21:00');

  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);

  const handleGenerate = async (setter: (value: string) => void) => {
    const generated = generateSecurePassword(16);
    setter(generated);
    try {
      await navigator.clipboard.writeText(generated);
      onNotify('Password generated and copied', 'success');
    } catch {
      onNotify('Password generated', 'success');
    }
  };

  const pasteIntoField = async (setter: (value: string) => void) => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        onNotify('Clipboard is empty', 'info');
        return;
      }
      setter(text.trim());
    } catch {
      onNotify('Clipboard permission denied', 'error');
    }
  };

  const handleEncryptSingle = () => {
    const normalized = normalizeUrlInput(singleUrl);
    if (!isValidUrl(normalized)) {
      onNotify('Enter a valid URL', 'error');
      return;
    }
    if (!singlePassword) {
      onNotify('Enter a password', 'error');
      return;
    }

    const encrypted = buildEncryptedLink(normalized, singlePassword);
    onResults([
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        original: normalized,
        encrypted,
        createdAt: Date.now(),
      },
    ]);
    setSingleUrl('');
    setSinglePassword('');
  };

  const detectedBulkUrls = extractUrls(bulkText);

  const handleEncryptBulk = () => {
    if (detectedBulkUrls.length === 0) {
      onNotify('No valid URLs detected', 'error');
      return;
    }
    if (!bulkPassword) {
      onNotify('Enter a password', 'error');
      return;
    }

    const now = Date.now();
    const results: EncryptedResult[] = detectedBulkUrls.map((url, idx) => ({
      id: `${now}-${idx}`,
      original: url,
      encrypted: buildEncryptedLink(url, bulkPassword),
      createdAt: now,
    }));

    onResults(results);
    setBulkText('');
    setBulkPassword('');
  };

  const handleReadClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const urls = extractUrls(text);
      if (urls.length === 0) {
        onNotify('No URLs found in clipboard', 'error');
        return;
      }
      setClipboardUrls(urls);
      onNotify(`Found ${urls.length} URL${urls.length === 1 ? '' : 's'}`, 'success');
    } catch {
      onNotify('Unable to read clipboard', 'error');
    }
  };

  const handleEncryptClipboard = () => {
    if (clipboardUrls.length === 0) {
      onNotify('Read URLs from clipboard first', 'error');
      return;
    }
    if (!clipboardPassword) {
      onNotify('Enter a password', 'error');
      return;
    }

    const now = Date.now();
    const results: EncryptedResult[] = clipboardUrls.map((url, idx) => ({
      id: `${now}-${idx}`,
      original: url,
      encrypted: buildEncryptedLink(url, clipboardPassword),
      createdAt: now,
    }));

    onResults(results);
    setClipboardUrls([]);
    setClipboardPassword('');
  };

  const handleEncryptTimelock = () => {
    const normalized = normalizeUrlInput(timelockUrl);
    if (!isValidUrl(normalized)) {
      onNotify('Enter a valid URL', 'error');
      return;
    }
    if (!timelockPassword) {
      onNotify('Enter a password', 'error');
      return;
    }

    let timelockData: TimelockData;
    const timezone = getUserTimezone();
    const offset = getTimezoneOffset();

    if (timelockType === 'datetime') {
      if (!unlockDatetime) {
        onNotify('Select an unlock date and time', 'error');
        return;
      }
      timelockData = {
        type: 'datetime',
        unlock: unlockDatetime,
        timezone,
        offset,
      };
    } else {
      if (!startTime || !endTime) {
        onNotify('Select a daily time window', 'error');
        return;
      }
      timelockData = {
        type: 'daily',
        start: startTime,
        end: endTime,
        timezone,
        offset,
      };
    }

    const encrypted = buildEncryptedLink(normalized, timelockPassword, timelockData);
    onResults([
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        original: normalized,
        encrypted,
        timelock: true,
        timelockData,
        createdAt: Date.now(),
      },
    ]);
    setTimelockUrl('');
    setTimelockPassword('');
  };

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const bookmarkletCode = buildBookmarkletCode(baseUrl);

  // Callback ref: sets the javascript: href the moment the anchor mounts.
  // (React 19 blocks javascript: URLs passed through the href prop, and a
  // useEffect + useRef version runs before AnimatePresence mounts the panel,
  // leaving the link without an href, which makes it undraggable.)
  const bookmarkletRef = useCallback(
    (node: HTMLAnchorElement | null) => {
      if (node) node.setAttribute('href', bookmarkletCode);
    },
    [bookmarkletCode]
  );

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopiedBookmarklet(true);
      onNotify('Bookmarklet code copied', 'success');
      window.setTimeout(() => setCopiedBookmarklet(false), 1800);
    } catch {
      onNotify('Unable to copy bookmarklet', 'error');
    }
  };

  const singleUrlValid = singleUrl.trim().length > 0 ? isValidUrl(normalizeUrlInput(singleUrl)) : null;
  const timelockUrlValid = timelockUrl.trim().length > 0 ? isValidUrl(normalizeUrlInput(timelockUrl)) : null;
  const currentTimezone = getUserTimezone();
  const currentOffset = getTimezoneOffset();

  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-6 md:p-7">
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={activeMode}
          custom={direction}
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.99 }}
          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
        >
          {activeMode === 'single' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                  <BrandLinkMark className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Single Link
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    AES-256 · Encrypted locally
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="single-url"
                    className="block text-sm font-medium text-foreground/90"
                  >
                    Destination URL
                  </label>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => pasteIntoField(setSingleUrl)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground bg-secondary hover:bg-secondary/80 py-1 px-3 rounded-full transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Paste</span>
                  </motion.button>
                </div>
                <input
                  id="single-url"
                  type="url"
                  value={singleUrl}
                  onChange={(e) => setSingleUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleEncryptSingle();
                    }
                  }}
                  placeholder="https://example.com"
                  className="w-full h-12 px-4 rounded-2xl bg-surface-2/75 border border-border text-foreground placeholder:text-muted-foreground/70 text-[15px] font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                />
                {singleUrlValid !== null && (
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold px-1 ${
                      singleUrlValid ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    {singleUrlValid ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{singleUrlValid ? 'Valid URL' : 'Invalid URL format'}</span>
                  </div>
                )}
              </div>

              <PasswordInput
                id="single-password"
                label="Password"
                value={singlePassword}
                onChange={setSinglePassword}
                placeholder="Set encryption password"
                showStrength={settings.showPasswordStrength}
                onGenerate={() => handleGenerate(setSinglePassword)}
                onEnter={handleEncryptSingle}
              />

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleEncryptSingle}
                className="w-full h-12 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2.5"
              >
                <PadlockShieldIcon className="w-5 h-5" />
                <span>Encrypt Link</span>
              </motion.button>
            </div>
          )}

          {activeMode === 'bulk' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">
                      Bulk Encrypt
                    </h2>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {detectedBulkUrls.length} valid URL{detectedBulkUrls.length === 1 ? '' : 's'} detected
                    </p>
                  </div>
                </div>
                {bulkText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBulkText('')}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground py-1.5 px-3 rounded-full bg-secondary"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="bulk-urls"
                  className="block text-sm font-medium text-foreground/90"
                >
                  URLs (one per line)
                </label>
                <textarea
                  id="bulk-urls"
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'https://example.com/one\nhttps://example.com/two'}
                  className="w-full p-4 rounded-2xl bg-surface-2/75 border border-border text-foreground placeholder:text-muted-foreground/70 text-sm font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150 resize-y"
                />
              </div>

              <PasswordInput
                id="bulk-password"
                label="Shared Password"
                value={bulkPassword}
                onChange={setBulkPassword}
                placeholder="Password for all links"
                showStrength={settings.showPasswordStrength}
                onGenerate={() => handleGenerate(setBulkPassword)}
                onEnter={handleEncryptBulk}
              />

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleEncryptBulk}
                className="w-full h-12 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2.5"
              >
                <PadlockShieldIcon className="w-5 h-5" />
                <span>
                  Encrypt {detectedBulkUrls.length > 0 ? `${detectedBulkUrls.length} ` : ''}Links
                </span>
              </motion.button>
            </div>
          )}

          {activeMode === 'clipboard' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                  <ClipboardPaste className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    From Clipboard
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Extract and encrypt links copied on your device
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleReadClipboard}
                className="w-full h-12 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 border border-border"
              >
                <ClipboardPaste className="w-4 h-4 text-primary" />
                <span>{clipboardUrls.length > 0 ? 'Scan Clipboard Again' : 'Read Clipboard'}</span>
              </motion.button>

              {clipboardUrls.length > 0 && (
                <div className="space-y-4">
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {clipboardUrls.map((url, idx) => (
                      <div
                        key={url}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-surface-2/75 border border-border"
                      >
                        <span className="text-xs font-mono text-foreground truncate">
                          {idx + 1}. {url}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setClipboardUrls((prev) => prev.filter((item) => item !== url))
                          }
                          aria-label="Remove URL"
                          className="h-8 w-8 flex items-center justify-center rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <PasswordInput
                    id="clipboard-password"
                    label="Password"
                    value={clipboardPassword}
                    onChange={setClipboardPassword}
                    placeholder="Set encryption password"
                    showStrength={settings.showPasswordStrength}
                    onGenerate={() => handleGenerate(setClipboardPassword)}
                    onEnter={handleEncryptClipboard}
                  />

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleEncryptClipboard}
                    className="w-full h-12 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2.5"
                  >
                    <PadlockShieldIcon className="w-5 h-5" />
                    <span>Encrypt {clipboardUrls.length} Detected</span>
                  </motion.button>
                </div>
              )}
            </div>
          )}

          {activeMode === 'timelock' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Time-Locked Link
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Server-time verified · {currentTimezone} ({currentOffset})
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="timelock-url"
                    className="block text-sm font-medium text-foreground/90"
                  >
                    Destination URL
                  </label>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => pasteIntoField(setTimelockUrl)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground bg-secondary hover:bg-secondary/80 py-1 px-3 rounded-full transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Paste</span>
                  </motion.button>
                </div>
                <input
                  id="timelock-url"
                  type="url"
                  value={timelockUrl}
                  onChange={(e) => setTimelockUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full h-12 px-4 rounded-2xl bg-surface-2/75 border border-border text-foreground placeholder:text-muted-foreground/70 text-[15px] font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                />
                {timelockUrlValid !== null && (
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold px-1 ${
                      timelockUrlValid ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    {timelockUrlValid ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{timelockUrlValid ? 'Valid URL' : 'Invalid URL format'}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-secondary/80 border border-border">
                <button
                  type="button"
                  onClick={() => setTimelockType('datetime')}
                  className={`h-9 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    timelockType === 'datetime'
                      ? 'bg-primary text-primary-foreground shadow-soft'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Specific Date
                </button>
                <button
                  type="button"
                  onClick={() => setTimelockType('daily')}
                  className={`h-9 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    timelockType === 'daily'
                      ? 'bg-primary text-primary-foreground shadow-soft'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Daily Window
                </button>
              </div>

              {timelockType === 'datetime' ? (
                <div className="space-y-2">
                  <label
                    htmlFor="unlock-datetime"
                    className="block text-sm font-medium text-foreground/90"
                  >
                    Unlock Date & Time
                  </label>
                  <input
                    id="unlock-datetime"
                    type="datetime-local"
                    value={unlockDatetime}
                    onChange={(e) => setUnlockDatetime(e.target.value)}
                    className="w-full h-12 px-4 rounded-2xl bg-surface-2/75 border border-border text-foreground text-sm font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label
                      htmlFor="start-time"
                      className="block text-sm font-medium text-foreground/90"
                    >
                      From
                    </label>
                    <input
                      id="start-time"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full h-12 px-4 rounded-2xl bg-surface-2/75 border border-border text-foreground text-sm font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="end-time"
                      className="block text-sm font-medium text-foreground/90"
                    >
                      Until
                    </label>
                    <input
                      id="end-time"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full h-12 px-4 rounded-2xl bg-surface-2/75 border border-border text-foreground text-sm font-mono focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              )}

              <PasswordInput
                id="timelock-password"
                label="Password"
                value={timelockPassword}
                onChange={setTimelockPassword}
                placeholder="Set encryption password"
                showStrength={settings.showPasswordStrength}
                onGenerate={() => handleGenerate(setTimelockPassword)}
                onEnter={handleEncryptTimelock}
              />

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleEncryptTimelock}
                className="w-full h-12 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2.5"
              >
                <Clock className="w-4 h-4" />
                <span>Create Time-Locked Link</span>
              </motion.button>
            </div>
          )}

          {activeMode === 'bookmarklet' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center shrink-0">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Quick Bookmarklet
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Send any open tab straight to EncoLink
                  </p>
                </div>
              </div>

              <div className="rounded-3xl bg-surface-2/75 border border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <a
                  ref={bookmarkletRef}
                  draggable="true"
                  title="Drag me to your bookmarks bar"
                  onClick={(e) => {
                    e.preventDefault();
                    onNotify('Drag this button to your bookmarks bar', 'info');
                  }}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copyLink';
                    e.dataTransfer.setData('text/uri-list', bookmarkletCode);
                    e.dataTransfer.setData('text/x-moz-url', `${bookmarkletCode}\n${BOOKMARKLET_NAME}`);
                    e.dataTransfer.setData('text/plain', bookmarkletCode);
                  }}
                  className="w-full sm:w-auto h-11 px-6 rounded-full btn-primary-glow text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-grab active:cursor-grabbing whitespace-nowrap"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>{BOOKMARKLET_NAME}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyBookmarklet}
                  className="w-full sm:w-auto h-11 px-5 rounded-full bg-card border border-border text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-secondary transition-colors whitespace-nowrap"
                >
                  {copiedBookmarklet ? (
                    <Check className="w-4 h-4 text-success" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedBookmarklet ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>

              <div className="space-y-4 text-sm text-muted-foreground px-1">
                <div>
                  <p className="font-semibold text-foreground mb-1.5">On PC</p>
                  <ol className="space-y-1.5 list-decimal list-inside">
                    <li>Drag <strong>{BOOKMARKLET_NAME}</strong> to your bookmarks bar (Ctrl+Shift+B shows it).</li>
                    <li>On any page you want to encrypt, click the bookmark. It opens EncoLink directly with that link filled in.</li>
                  </ol>
                </div>
                <div>
                  <p className="font-semibold text-foreground mb-1.5">On mobile</p>
                  <ol className="space-y-1.5 list-decimal list-inside">
                    <li>Tap <strong>Copy Code</strong>, then save any page as a bookmark and edit it: name it <strong>{BOOKMARKLET_NAME}</strong> and paste the code as its URL.</li>
                    <li>On the page you want to encrypt, type <strong>{BOOKMARKLET_NAME}</strong> in the search/address bar and tap the bookmark. It opens EncoLink with that website.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
