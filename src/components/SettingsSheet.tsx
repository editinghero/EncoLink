import type { AppSettings } from '../types/encolink';
import { BottomSheet } from './BottomSheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onOpenThemes: () => void;
}

const DELAY_OPTIONS = [
  { value: 0, label: 'Instant' },
  { value: 1, label: '1s' },
  { value: 2, label: '2s' },
  { value: 3, label: '3s' },
  { value: 5, label: '5s' },
];

export function SettingsSheet({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onOpenThemes,
}: SettingsSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Settings">
      <div className="space-y-5">
        <div className="space-y-2.5">
          <div className="text-sm font-semibold text-foreground">
            Decrypt & Go Delay
          </div>
          <div className="grid grid-cols-5 gap-1.5 p-1.5 rounded-full bg-secondary/80 border border-border">
            {DELAY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    redirectDelay: opt.value,
                    autoRedirect: true,
                  })
                }
                className={`h-9 rounded-full text-xs font-semibold tabular-nums transition-all ${
                  settings.redirectDelay === opt.value
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-foreground">
              Auto-copy encrypted link
            </div>
            <div className="text-xs text-muted-foreground">
              Copy generated link right after encryption
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoCopy}
            onClick={() => onUpdateSettings({ autoCopy: !settings.autoCopy })}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              settings.autoCopy ? 'bg-primary' : 'bg-secondary border border-border'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full shadow-xs transition-transform duration-150 ${
                settings.autoCopy
                  ? 'translate-x-6 bg-primary-foreground'
                  : 'translate-x-1 bg-foreground/65'
              }`}
            />
          </button>
        </label>

        <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-foreground">
              Password strength meter
            </div>
            <div className="text-xs text-muted-foreground">
              Display live password security feedback
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showPasswordStrength}
            onClick={() =>
              onUpdateSettings({ showPasswordStrength: !settings.showPasswordStrength })
            }
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              settings.showPasswordStrength ? 'bg-primary' : 'bg-secondary border border-border'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full shadow-xs transition-transform duration-150 ${
                settings.showPasswordStrength
                  ? 'translate-x-6 bg-primary-foreground'
                  : 'translate-x-1 bg-foreground/65'
              }`}
            />
          </button>
        </label>

        <div className="pt-2 border-t border-border/80">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenThemes();
            }}
            className="w-full h-11 rounded-full bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold inline-flex items-center justify-center transition-colors"
          >
            Customize Appearance & Themes
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
