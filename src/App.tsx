import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { DecryptView } from './components/DecryptView';
import { EncryptWorkspace } from './components/EncryptWorkspace';
import { Header } from './components/Header';
import { HelpSheet } from './components/HelpSheet';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ResultsPanel } from './components/ResultsPanel';
import { SettingsSheet } from './components/SettingsSheet';
import { ThemeSheet } from './components/ThemeSheet';
import { Toast } from './components/Toast';
import {
  applyThemeToDocument,
  DEFAULT_DARK_THEME,
  getThemePreset,
} from './lib/themes';
import type {
  AppSettings,
  EncryptedResult,
  EncryptMode,
  ThemeMode,
  ThemePreset,
  ThemePresetId,
  ToastItem,
} from './types/encolink';

const MODE_ORDER: EncryptMode[] = ['single', 'bulk', 'clipboard', 'timelock', 'bookmarklet'];

const DEFAULT_SETTINGS: AppSettings = {
  autoRedirect: true,
  redirectDelay: 0,
  showPasswordStrength: true,
  autoCopy: true,
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
  };
};

interface FallbackWave {
  id: number;
  bgHex: string;
  primaryHex: string;
}

function readInitialThemeState(): {
  mode: ThemeMode;
  activeId: ThemePresetId;
} {
  try {
    const rawMode = localStorage.getItem('themeMode') || localStorage.getItem('theme');
    const mode: ThemeMode = rawMode === 'light' ? 'light' : 'dark';
    const savedPreset = localStorage.getItem('themePreset') as ThemePresetId | null;
    const preset = getThemePreset(savedPreset, mode);
    return {
      mode: preset.mode,
      activeId: preset.id,
    };
  } catch {
    return {
      mode: 'dark',
      activeId: DEFAULT_DARK_THEME,
    };
  }
}

function readInitialSettings(): AppSettings {
  try {
    const saved = localStorage.getItem('secureLinkSettings');
    if (!saved) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(saved) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readRouteParams(): { data: string | null; save: string } {
  const params = new URLSearchParams(window.location.search);
  return {
    data: params.get('data'),
    save: params.get('save') || '',
  };
}

export default function App() {
  const initialRoute = readRouteParams();
  const initialTheme = readInitialThemeState();

  const [encryptedData, setEncryptedData] = useState<string | null>(initialRoute.data);
  const [savedUrlPrefill, setSavedUrlPrefill] = useState<string>(initialRoute.save);
  const [activeMode, setActiveMode] = useState<EncryptMode>('single');
  const [modeDirection, setModeDirection] = useState(0);

  const [themeMode, setThemeMode] = useState<ThemeMode>(initialTheme.mode);
  const [themeId, setThemeId] = useState<ThemePresetId>(initialTheme.activeId);

  const [settings, setSettings] = useState<AppSettings>(readInitialSettings);
  const [results, setResults] = useState<EncryptedResult[]>([]);
  const [themesOpen, setThemesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [fallbackWave, setFallbackWave] = useState<FallbackWave | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const waveTimerRef = useRef<number | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  const activeTheme = getThemePreset(themeId, themeMode);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    []
  );

  const persistAndApplyTheme = useCallback((preset: ThemePreset) => {
    const applied = applyThemeToDocument(preset.id);
    try {
      localStorage.setItem('themeMode', applied.mode);
      localStorage.setItem('theme', applied.mode);
      localStorage.setItem('themePreset', applied.id);
      if (applied.mode === 'dark') {
        localStorage.setItem('themeLastDark', applied.id);
      } else {
        localStorage.setItem('themeLastLight', applied.id);
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    persistAndApplyTheme(getThemePreset(themeId, themeMode));
  }, [persistAndApplyTheme, themeId, themeMode]);

  const revealDelayTimerRef = useRef<number | null>(null);

  const runFeatheredTopCenterThemeReveal = useCallback(
    (nextPreset: ThemePreset) => {
      setThemesOpen(false);

      if (revealDelayTimerRef.current !== null) {
        window.clearTimeout(revealDelayTimerRef.current);
      }

      revealDelayTimerRef.current = window.setTimeout(() => {
        revealDelayTimerRef.current = null;
        const root = document.documentElement;
        root.style.setProperty('--reveal-x', '50vw');
        root.style.setProperty('--reveal-y', '28px');

        const applyNextState = () => {
          flushSync(() => {
            setThemeMode(nextPreset.mode);
            setThemeId(nextPreset.id);
          });
          persistAndApplyTheme(nextPreset);
        };

        const doc = document as DocumentWithViewTransition;
        if (typeof doc.startViewTransition === 'function') {
          try {
            doc.startViewTransition(() => {
              applyNextState();
            });
            return;
          } catch {
          }
        }

        if (waveTimerRef.current !== null) {
          window.clearTimeout(waveTimerRef.current);
        }
        setFallbackWave({
          id: Date.now(),
          bgHex: nextPreset.bgHex,
          primaryHex: nextPreset.primaryHex,
        });
        applyNextState();
        waveTimerRef.current = window.setTimeout(() => {
          setFallbackWave(null);
        }, 880);
      }, 360);
    },
    [persistAndApplyTheme]
  );

  const handleSelectTheme = useCallback(
    (id: ThemePresetId) => {
      if (id === themeId) {
        setThemesOpen(false);
        return;
      }
      const preset = getThemePreset(id);
      runFeatheredTopCenterThemeReveal(preset);
    },
    [runFeatheredTopCenterThemeReveal, themeId]
  );

  useEffect(() => {
    const handlePopState = () => {
      const next = readRouteParams();
      setEncryptedData(next.data);
      if (next.save) {
        setSavedUrlPrefill(next.save);
        setActiveMode('single');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (waveTimerRef.current !== null) {
        window.clearTimeout(waveTimerRef.current);
      }
      if (revealDelayTimerRef.current !== null) {
        window.clearTimeout(revealDelayTimerRef.current);
      }
    };
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: EncryptMode) => {
      if (nextMode === activeMode) return;
      const prevIdx = MODE_ORDER.indexOf(activeMode);
      const nextIdx = MODE_ORDER.indexOf(nextMode);
      setModeDirection(nextIdx > prevIdx ? 1 : -1);
      setActiveMode(nextMode);
    },
    [activeMode]
  );

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem('secureLinkSettings', JSON.stringify(next));
      } catch {
      }
      return next;
    });
  }, []);

  const handleGoHome = useCallback(() => {
    if (window.location.search) {
      window.history.pushState({}, '', window.location.pathname);
    }
    setEncryptedData(null);
    setSavedUrlPrefill('');
  }, []);

  const handleOpenEncrypted = useCallback((encryptedUrl: string) => {
    try {
      const parsed = new URL(encryptedUrl);
      const data = parsed.searchParams.get('data');
      if (data) {
        window.history.pushState({}, '', `${window.location.pathname}?data=${encodeURIComponent(data)}`);
        setEncryptedData(data);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } catch {
    }
  }, []);

  const handleResults = useCallback(
    async (newResults: EncryptedResult[]) => {
      setResults((prev) => [...newResults, ...prev].slice(0, 30));

      if (settings.autoCopy && newResults.length > 0) {
        try {
          await navigator.clipboard.writeText(newResults[0].encrypted);
          notify(
            newResults.length === 1
              ? 'Encrypted link copied'
              : `${newResults.length} links encrypted · First copied`,
            'success'
          );
        } catch {
          notify('Link encrypted', 'success');
        }
      } else {
        notify(
          newResults.length === 1
            ? 'Link encrypted'
            : `${newResults.length} links encrypted`,
          'success'
        );
      }

      if (window.innerWidth < 1024) {
        window.requestAnimationFrame(() => {
          resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    },
    [notify, settings.autoCopy]
  );

  const isDecryptView = encryptedData !== null && encryptedData.length > 0;

  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      <AnimatePresence>
        {fallbackWave && (
          <motion.div
            key={fallbackWave.id}
            initial={{ scale: 0, opacity: 0.95 }}
            animate={{ scale: 30, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.88, ease: [0.16, 1, 0.3, 1] }}
            style={{
              background: `radial-gradient(circle, ${fallbackWave.bgHex} 35%, ${fallbackWave.primaryHex}44 68%, transparent 100%)`,
            }}
            className="fixed top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full pointer-events-none z-[70] blur-xl"
          />
        )}
      </AnimatePresence>

      <Header
        isDecryptView={isDecryptView}
        activeMode={activeMode}
        onSelectMode={handleSelectMode}
        onGoHome={handleGoHome}
        activeTheme={activeTheme}
        onOpenThemes={() => setThemesOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <main className={`flex-1 ${!isDecryptView ? 'pb-24 md:pb-12' : 'pb-12'}`}>
        {isDecryptView ? (
          <DecryptView
            key={encryptedData}
            encryptedData={encryptedData}
            settings={settings}
            onGoHome={handleGoHome}
            onNotify={notify}
          />
        ) : (
          <div className="max-w-6xl mx-auto px-4 md:px-8 pt-6 md:pt-12">
            <div className="mb-6 md:mb-8 flex items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                  Encrypt Links
                </h1>
                <p className="text-xs md:text-sm text-muted-foreground mt-1">
                  AES-256 · Zero server storage
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <EncryptWorkspace
                  activeMode={activeMode}
                  direction={modeDirection}
                  initialUrl={savedUrlPrefill}
                  settings={settings}
                  onResults={handleResults}
                  onNotify={notify}
                />
              </div>

              <div ref={resultsAnchorRef} className="lg:col-span-5">
                <ResultsPanel
                  results={results}
                  onClear={() => setResults([])}
                  onOpenEncrypted={handleOpenEncrypted}
                  onNotify={notify}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {!isDecryptView && (
        <MobileBottomNav activeMode={activeMode} onSelectMode={handleSelectMode} />
      )}

      <ThemeSheet
        open={themesOpen}
        onClose={() => setThemesOpen(false)}
        activeThemeId={themeId}
        activeMode={themeMode}
        onSelectTheme={handleSelectTheme}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenThemes={() => setThemesOpen(true)}
      />

      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />

      <Toast toast={toast} />
    </div>
  );
}
