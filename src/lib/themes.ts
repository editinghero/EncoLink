import type { DarkThemeId, LightThemeId, ThemeMode, ThemePreset, ThemePresetId } from '../types/encolink';

export const LIGHT_THEMES: ThemePreset[] = [
  {
    id: 'pastel',
    name: 'Pastel Snack Box',
    subtitle: 'Creamy mint & warm biscuit',
    mode: 'light',
    primaryHex: '#317665',
    bgHex: '#faf6ee',
    surfaceHex: '#f6f1e6',
    accentHex: '#c94a7c',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    subtitle: 'Soft blossom & rose petal',
    mode: 'light',
    primaryHex: '#c87d8a',
    bgHex: '#f4ece1',
    surfaceHex: '#f8f1e9',
    accentHex: '#e6b8c0',
  },
  {
    id: 'kyoto',
    name: 'Paper',
    subtitle: 'Washi paper & persimmon ink',
    mode: 'light',
    primaryHex: '#b83b24',
    bgHex: '#f6f4ef',
    surfaceHex: '#f2efe8',
    accentHex: '#2f6d52',
  },
  {
    id: 'momiji',
    name: 'Momiji',
    subtitle: 'Autumn maple & warm amber',
    mode: 'light',
    primaryHex: '#b47248',
    bgHex: '#f6ede2',
    surfaceHex: '#fbf6f0',
    accentHex: '#d48756',
  },
];

export const DARK_THEMES: ThemePreset[] = [
  {
    id: 'noir',
    name: 'Noir',
    subtitle: 'Deep obsidian & crimson neon',
    mode: 'dark',
    primaryHex: '#f43f5e',
    bgHex: '#0d0d0d',
    surfaceHex: '#151515',
    accentHex: '#facc15',
  },
  {
    id: 'abyss',
    name: 'Abyss Coral',
    subtitle: 'Deep ocean slate & coral reef',
    mode: 'dark',
    primaryHex: '#f28261',
    bgHex: '#101b20',
    surfaceHex: '#17252b',
    accentHex: '#4ecdc4',
  },
  {
    id: 'kintsugi',
    name: 'Kintsugi',
    subtitle: 'Pure AMOLED black & white',
    mode: 'dark',
    primaryHex: '#ffffff',
    bgHex: '#000000',
    surfaceHex: '#0a0a0a',
    accentHex: '#a3a3a3',
  },
  {
    id: 'budou',
    name: 'Budou',
    subtitle: 'Midnight grape & orchid glow',
    mode: 'dark',
    primaryHex: '#bb8fe0',
    bgHex: '#14101a',
    surfaceHex: '#1d1826',
    accentHex: '#e08fb8',
  },
];

export const ALL_THEMES: ThemePreset[] = [...DARK_THEMES, ...LIGHT_THEMES];

export const DEFAULT_LIGHT_THEME: LightThemeId = 'pastel';
export const DEFAULT_DARK_THEME: DarkThemeId = 'noir';

export function getThemePreset(id: string | null | undefined, fallbackMode: ThemeMode = 'dark'): ThemePreset {
  const found = ALL_THEMES.find((t) => t.id === id);
  if (found) return found;
  return fallbackMode === 'light'
    ? LIGHT_THEMES[0]
    : DARK_THEMES[0];
}

export function buildFaviconSvgDataUri(preset: ThemePreset): string {
  const isPureWhitePrimary = preset.primaryHex.toLowerCase() === '#ffffff';
  const badgeFill = isPureWhitePrimary ? '#000000' : preset.primaryHex;
  const strokeHtml = isPureWhitePrimary
    ? `<rect x="2" y="2" width="60" height="60" rx="16" fill="${badgeFill}" stroke="#FFFFFF" stroke-width="3"/>`
    : `<rect width="64" height="64" rx="18" fill="${badgeFill}"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    ${strokeHtml}
    <path d="M27.5 36.5L36.5 27.5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <path d="M29 22.5L33.5 18C37.6421 13.8579 44.3579 13.8579 48.5 18C52.6421 22.1421 52.6421 28.8579 48.5 33L44 37.5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <path d="M35 41.5L30.5 46C26.3579 50.1421 19.6421 50.1421 15.5 46C11.3579 41.8579 11.3579 35.1421 15.5 31L20 26.5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

let activeManifestBlobUrl: string | null = null;

export function syncThemeFaviconAndPwa(preset: ThemePreset): void {
  const pwaColor = preset.id === 'kintsugi' ? '#000000' : preset.primaryHex;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', pwaColor);
  }

  const msTile = document.querySelector('meta[name="msapplication-TileColor"]');
  if (msTile) {
    msTile.setAttribute('content', pwaColor);
  }

  const faviconDataUri = buildFaviconSvgDataUri(preset);
  let faviconEl = document.getElementById('dynamic-favicon') as HTMLLinkElement | null;
  if (!faviconEl) {
    faviconEl = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
  }
  if (faviconEl) {
    faviconEl.type = 'image/svg+xml';
    faviconEl.href = faviconDataUri;
  }

  try {
    const manifestEl = document.getElementById('dynamic-manifest') as HTMLLinkElement | null;
    if (manifestEl) {
      const manifestData = {
        name: 'EncoLink - Secure Link Encryption',
        short_name: 'EncoLink',
        description: 'Encrypt and protect your URLs with AES-256 encryption and time-locked access control',
        start_url: window.location.origin + window.location.pathname,
        display: 'standalone',
        background_color: preset.bgHex,
        theme_color: pwaColor,
        orientation: 'portrait-primary',
        icons: [
          {
            src: faviconDataUri,
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      };
      if (activeManifestBlobUrl) {
        URL.revokeObjectURL(activeManifestBlobUrl);
      }
      const blob = new Blob([JSON.stringify(manifestData)], { type: 'application/manifest+json' });
      activeManifestBlobUrl = URL.createObjectURL(blob);
      manifestEl.href = activeManifestBlobUrl;
    }
  } catch {
  }
}

export function applyThemeToDocument(presetId: ThemePresetId): ThemePreset {
  const preset = getThemePreset(presetId);
  const root = document.documentElement;

  root.classList.toggle('dark', preset.mode === 'dark');
  root.classList.toggle('light', preset.mode === 'light');
  root.setAttribute('data-theme', preset.id);
  root.style.colorScheme = preset.mode;

  syncThemeFaviconAndPwa(preset);
  return preset;
}
