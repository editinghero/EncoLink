import CryptoJS from 'crypto-js';
import type { DecryptedPayload, TimelockData } from '../types/encolink';

export function isValidUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeUrlInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"'`]+/g) || [];
  const seen = new Set<string>();
  const valid: string[] = [];

  for (const raw of matches) {
    const cleaned = raw.replace(/[),.;!?]+$/, '');
    if (isValidUrl(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned);
      valid.push(cleaned);
    }
  }

  return valid;
}

export function calculatePasswordStrength(password: string): {
  score: number;
  label: string;
} {
  if (!password) return { score: 0, label: '' };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-zA-Z\d]/.test(password)) score++;

  const clamped = Math.min(score, 3);
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  return { score: clamped, label: labels[clamped] };
}

export function generateSecurePassword(length = 16): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  let output = '';
  for (let i = 0; i < length; i++) {
    output += chars[array[i] % chars.length];
  }
  return output;
}

export function buildEncryptedLink(
  url: string,
  password: string,
  timelockData?: TimelockData
): string {
  const plaintext = timelockData
    ? JSON.stringify({ url, timelock: timelockData })
    : url;

  const encrypted = CryptoJS.AES.encrypt(plaintext, password).toString();
  const encodedData = encodeURIComponent(encrypted);
  return `${window.location.origin}${window.location.pathname}?data=${encodedData}`;
}

export function decryptEncryptedData(
  rawData: string,
  password: string
): DecryptedPayload | null {
  const candidates = new Set<string>();

  try {
    const decoded = decodeURIComponent(rawData);
    candidates.add(decoded);
    candidates.add(decoded.replace(/ /g, '+'));
  } catch {
  }

  candidates.add(rawData);
  candidates.add(rawData.replace(/ /g, '+'));

  for (const candidate of candidates) {
    try {
      const decrypted = CryptoJS.AES.decrypt(candidate, password).toString(CryptoJS.enc.Utf8);
      if (!decrypted) continue;

      try {
        const parsed = JSON.parse(decrypted);
        if (parsed && typeof parsed.url === 'string' && isValidUrl(parsed.url)) {
          return {
            url: parsed.url,
            timelock: parsed.timelock,
          };
        }
      } catch {
      }

      if (isValidUrl(decrypted)) {
        return { url: decrypted };
      }
    } catch {
      continue;
    }
  }

  return null;
}

export const BOOKMARKLET_NAME = 'Save to Encolink';

export function buildBookmarkletCode(baseUrl: string): string {
  // Opens EncoLink in a new tab with the current page prefilled. If a popup
  // blocker stops window.open (common on desktop), fall back to navigating
  // the current tab so the bookmark always does something.
  return (
    "javascript:(function(){" +
    "var u=encodeURIComponent(location.href),t=encodeURIComponent(document.title)," +
    `l='${baseUrl}?save='+u+'&title='+t;` +
    "if(!window.open(l,'_blank')){location.href=l;}" +
    "})();"
  );
}

export function hashToken(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
