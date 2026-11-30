import { useState } from 'react';
import { ArrowUpRight, Check, Clock, Copy, Share2, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { EncryptedResult } from '../types/encolink';
import { PadlockShieldIcon } from './BrandIcons';

interface ResultsPanelProps {
  results: EncryptedResult[];
  onClear: () => void;
  onOpenEncrypted: (encryptedUrl: string) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function ResultsPanel({
  results,
  onClear,
  onOpenEncrypted,
  onNotify,
}: ResultsPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copySingle = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify('Link copied', 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1600);
    } catch {
      onNotify('Copy failed', 'error');
    }
  };

  const copyAll = async () => {
    const joined = results.map((r) => r.encrypted).join('\n');
    try {
      await navigator.clipboard.writeText(joined);
      setCopiedId('all');
      onNotify(`Copied ${results.length} links`, 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === 'all' ? null : prev));
      }, 1600);
    } catch {
      onNotify('Copy failed', 'error');
    }
  };

  const shareLink = async (url: string) => {
    try {
      await navigator.share({ title: 'EncoLink', url });
    } catch {
    }
  };

  if (results.length === 0) {
    return (
      <div className="hidden lg:flex flex-col justify-between rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-7 min-h-[360px]">
        <div className="space-y-4">
          <div className="w-11 h-11 rounded-2xl bg-primary/14 text-primary flex items-center justify-center">
            <PadlockShieldIcon className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-foreground">
              Encrypted Output
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Generated links appear here immediately. Encryption runs entirely in your browser with zero server storage.
            </p>
          </div>
        </div>

        <div className="pt-5 border-t border-border/80 space-y-2.5 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Cipher</span>
            <span className="font-mono font-semibold text-foreground">AES-256</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Time-lock check</span>
            <span className="font-mono font-semibold text-foreground">Verified server clock</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Link format</span>
            <span className="font-mono font-semibold text-foreground">Legacy compatible</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="rounded-[2rem] bg-card text-card-foreground border border-border shadow-soft p-6 md:p-7 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-foreground">
            Encrypted {results.length === 1 ? 'Link' : `Links (${results.length})`}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {results.length > 1 && (
            <button
              type="button"
              onClick={copyAll}
              className="h-9 px-3.5 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {copiedId === 'all' ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-primary" />
              )}
              <span>Copy All</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear results"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-secondary/70 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-0.5">
        <AnimatePresence initial={false}>
          {results.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 440, damping: 32 }}
              className="rounded-3xl bg-surface-2/75 border border-border p-4 space-y-3"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-muted-foreground">
                  Original
                </div>
                <div className="text-xs font-mono text-foreground truncate">
                  {item.original}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-muted-foreground">
                  Encrypted
                </div>
                <div className="text-xs font-mono text-primary break-all line-clamp-3">
                  {item.encrypted}
                </div>
              </div>

              {item.timelock && item.timelockData && (
                <div className="flex items-center gap-2 text-xs font-medium text-warning pt-0.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {item.timelockData.type === 'datetime'
                      ? `Unlocks ${new Date(item.timelockData.unlock).toLocaleString()}`
                      : `Daily ${item.timelockData.start} – ${item.timelockData.end} (${item.timelockData.offset})`}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => copySingle(item.id, item.encrypted)}
                  className="flex-1 h-10 px-4 rounded-full btn-primary-glow text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                </motion.button>

                <button
                  type="button"
                  onClick={() => onOpenEncrypted(item.encrypted)}
                  className="h-10 px-4 rounded-full bg-card border border-border hover:bg-secondary text-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Open</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {canShare && (
                  <button
                    type="button"
                    onClick={() => shareLink(item.encrypted)}
                    aria-label="Share link"
                    className="h-10 w-10 rounded-full bg-card border border-border hover:bg-secondary text-foreground inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
