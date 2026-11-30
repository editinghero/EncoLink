import { Bookmark, ClipboardPaste, Clock, Layers, Link2 } from 'lucide-react';
import type { EncryptMode } from '../types/encolink';

interface MobileBottomNavProps {
  activeMode: EncryptMode;
  onSelectMode: (mode: EncryptMode) => void;
}

const TABS: { id: EncryptMode; label: string; icon: typeof Link2 }[] = [
  { id: 'single', label: 'Link', icon: Link2 },
  { id: 'bulk', label: 'Bulk', icon: Layers },
  { id: 'clipboard', label: 'Clip', icon: ClipboardPaste },
  { id: 'timelock', label: 'Timer', icon: Clock },
  { id: 'bookmarklet', label: 'Quick', icon: Bookmark },
];

export function MobileBottomNav({ activeMode, onSelectMode }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mode navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-bottom-bar border-t border-border/80 pb-safe"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-2 items-center">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectMode(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[46px] transition-colors duration-150 focus-visible:outline-none ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="text-[10px] font-semibold leading-none tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
