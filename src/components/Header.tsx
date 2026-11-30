import { HelpCircle, Palette, Settings } from 'lucide-react';
import type { EncryptMode, ThemePreset } from '../types/encolink';
import { BrandLinkMark, PadlockShieldIcon } from './BrandIcons';

interface HeaderProps {
  isDecryptView: boolean;
  activeMode: EncryptMode;
  onSelectMode: (mode: EncryptMode) => void;
  onGoHome: () => void;
  activeTheme: ThemePreset;
  onOpenThemes: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

const NAV_ITEMS: { id: EncryptMode; label: string }[] = [
  { id: 'single', label: 'Single' },
  { id: 'bulk', label: 'Bulk' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'timelock', label: 'Time-Lock' },
  { id: 'bookmarklet', label: 'Bookmarklet' },
];

export function Header({
  isDecryptView,
  activeMode,
  onSelectMode,
  onGoHome,
  activeTheme,
  onOpenThemes,
  onOpenSettings,
  onOpenHelp,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-[58px] md:h-[68px] glass-header border-b border-border/80 pt-safe">
      <div className="max-w-6xl mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-3 text-foreground font-bold text-base md:text-lg tracking-tight whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full pr-2"
        >
          <span className="w-9 h-9 md:w-10 md:h-10 rounded-2xl btn-primary-glow flex items-center justify-center text-primary-foreground transition-transform duration-200 group-hover:scale-105">
            {isDecryptView ? (
              <PadlockShieldIcon className="w-5 h-5" />
            ) : (
              <BrandLinkMark className="w-5 h-5" />
            )}
          </span>
          <span>EncoLink</span>
        </button>

        {!isDecryptView ? (
          <nav
            aria-label="Encryption modes"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMode(item.id)}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none ${
                    isActive
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={onGoHome}
              className="px-4 py-2 rounded-full bg-secondary/70 hover:bg-secondary text-sm font-medium text-foreground whitespace-nowrap shrink-0 transition-colors"
            >
              Encrypt New Link
            </button>
          </nav>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenThemes}
            aria-label="Choose theme"
            className="h-10 px-3.5 rounded-full bg-secondary/80 hover:bg-secondary border border-border/80 text-foreground text-xs font-semibold inline-flex items-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-background border border-border"
              style={{ backgroundColor: activeTheme.primaryHex }}
            />
            <Palette className="w-4 h-4 text-primary shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">{activeTheme.name}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Help"
            className="h-10 w-10 flex items-center justify-center rounded-full bg-secondary/70 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <HelpCircle className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="h-10 w-10 flex items-center justify-center rounded-full bg-secondary/70 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
}
