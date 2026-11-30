export type EncryptMode = 'single' | 'bulk' | 'clipboard' | 'timelock' | 'bookmarklet';

export type TimelockType = 'datetime' | 'daily';

export type ThemeMode = 'dark' | 'light';

export type LightThemeId = 'pastel' | 'sakura' | 'kyoto' | 'momiji';
export type DarkThemeId = 'noir' | 'abyss' | 'kintsugi' | 'budou';
export type ThemePresetId = LightThemeId | DarkThemeId;

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  mode: ThemeMode;
  primaryHex: string;
  bgHex: string;
  surfaceHex: string;
  accentHex: string;
}

export interface DatetimeTimelock {
  type: 'datetime';
  unlock: string;
  timezone: string;
  offset: string;
}

export interface DailyTimelock {
  type: 'daily';
  start: string;
  end: string;
  timezone: string;
  offset: string;
}

export type TimelockData = DatetimeTimelock | DailyTimelock;

export interface EncryptedResult {
  id: string;
  original: string;
  encrypted: string;
  timelock?: boolean;
  timelockData?: TimelockData;
  createdAt: number;
}

export interface DecryptedPayload {
  url: string;
  timelock?: TimelockData;
}

export interface AppSettings {
  autoRedirect: boolean;
  redirectDelay: number;
  showPasswordStrength: boolean;
  autoCopy: boolean;
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
