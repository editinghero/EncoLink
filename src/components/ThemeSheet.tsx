import { useEffect, useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import {
  DARK_THEMES,
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  LIGHT_THEMES,
} from '../lib/themes';
import type { ThemeMode, ThemePreset, ThemePresetId } from '../types/encolink';
import { BottomSheet } from './BottomSheet';

interface ThemeSheetProps {
  open: boolean;
  onClose: () => void;
  activeThemeId: ThemePresetId;
  activeMode: ThemeMode;
  onSelectTheme: (id: ThemePresetId) => void;
}

function ThemeCard({
  preset,
  index,
  selected,
  onSelect,
}: {
  preset: ThemePreset;
  index: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      onClick={onSelect}
      className={`group relative w-full text-left p-3.5 rounded-3xl border transition-all flex items-center justify-between gap-3.5 ${
        selected
          ? 'bg-secondary/90 border-primary shadow-soft ring-2 ring-primary/25'
          : 'bg-surface hover:bg-secondary/50 border-border'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-black/15 dark:border-white/15 shadow-xs relative overflow-hidden"
          style={{ backgroundColor: preset.bgHex }}
        >
          <span
            className="w-5 h-5 rounded-full shadow-xs border border-black/10"
            style={{ backgroundColor: preset.primaryHex }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full absolute bottom-1.5 right-1.5"
            style={{ backgroundColor: preset.accentHex }}
          />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground truncate">
            {index + 1}. {preset.name}
          </div>
          <div className="text-xs text-muted-foreground truncate mt-0.5">
            {preset.subtitle}
          </div>
        </div>
      </div>

      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-secondary text-transparent group-hover:border group-hover:border-border'
        }`}
      >
        <Check className="w-4 h-4" strokeWidth={2.5} />
      </div>
    </motion.button>
  );
}

export function ThemeSheet({
  open,
  onClose,
  activeThemeId,
  activeMode,
  onSelectTheme,
}: ThemeSheetProps) {
  const [tabMode, setTabMode] = useState<ThemeMode>(activeMode);

  useEffect(() => {
    if (open) {
      setTabMode(activeMode);
    }
  }, [open, activeMode]);

  const presets = tabMode === 'dark' ? DARK_THEMES : LIGHT_THEMES;

  return (
    <BottomSheet open={open} onClose={onClose} title="Appearance & Themes">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-secondary/80 border border-border">
          <button
            type="button"
            onClick={() => setTabMode('dark')}
            className={`relative h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all ${
              tabMode === 'dark'
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark Themes</span>
          </button>

          <button
            type="button"
            onClick={() => setTabMode('light')}
            className={`relative h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all ${
              tabMode === 'light'
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light Themes</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-muted-foreground">
              {tabMode === 'dark'
                ? 'Dark Mode (Default: 1. Noir)'
                : 'Light Mode (Default: 1. Pastel Snack Box)'}
            </span>
            <button
              type="button"
              onClick={() =>
                onSelectTheme(tabMode === 'dark' ? DEFAULT_DARK_THEME : DEFAULT_LIGHT_THEME)
              }
              className="text-xs font-semibold text-primary hover:underline"
            >
              Reset default
            </button>
          </div>

          <div className="space-y-2">
            {presets.map((preset, idx) => (
              <ThemeCard
                key={preset.id}
                preset={preset}
                index={idx}
                selected={activeThemeId === preset.id}
                onSelect={() => onSelectTheme(preset.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
