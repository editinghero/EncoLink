import type { TimelockData } from '../types/encolink';

export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

export function getTimezoneOffset(): string {
  const offset = -new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '+' : '-';
  return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchWorldTime(): Promise<number> {
  const res = await fetchWithTimeout('https://worldtimeapi.org/api/ip', {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('worldtime failed');
  const data = await res.json();
  const parsed = Date.parse(data.datetime);
  if (Number.isNaN(parsed)) throw new Error('invalid date');
  return parsed;
}

async function fetchTimeApi(): Promise<number> {
  const res = await fetchWithTimeout('https://timeapi.io/api/time/current/zone?timeZone=UTC', {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('timeapi failed');
  const data = await res.json();
  let dateStr: string = data.dateTime || '';
  if (!dateStr.includes('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
    dateStr += 'Z';
  }
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) throw new Error('invalid date');
  return parsed;
}

async function fetchSameOriginDate(): Promise<number> {
  const res = await fetchWithTimeout(`${window.location.origin}${window.location.pathname}?_t=${Date.now()}`, {
    method: 'HEAD',
    cache: 'no-store',
  });
  const header = res.headers.get('date');
  if (!header) throw new Error('no date header');
  const parsed = Date.parse(header);
  if (Number.isNaN(parsed)) throw new Error('invalid date header');
  return parsed;
}

export async function getVerifiedServerTimeMs(): Promise<number> {
  try {
    return await Promise.any([fetchWorldTime(), fetchTimeApi()]);
  } catch {
    return await fetchSameOriginDate();
  }
}

export interface TimelockCheckResult {
  allowed: boolean;
  serverNowMs: number;
  remainingMs: number;
}

export async function verifyTimelock(timelock: TimelockData): Promise<TimelockCheckResult> {
  const serverNowMs = await getVerifiedServerTimeMs();
  const now = new Date(serverNowMs);

  if (timelock.type === 'datetime') {
    const unlockMs = new Date(timelock.unlock).getTime();
    const diff = unlockMs - serverNowMs;
    return {
      allowed: diff <= 0,
      serverNowMs,
      remainingMs: Math.max(0, diff),
    };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [startH, startM] = timelock.start.split(':').map(Number);
  const [endH, endM] = timelock.end.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  const allowed =
    startMinutes <= endMinutes
      ? currentMinutes >= startMinutes && currentMinutes <= endMinutes
      : currentMinutes >= startMinutes || currentMinutes <= endMinutes;

  if (allowed) {
    return { allowed: true, serverNowMs, remainingMs: 0 };
  }

  let minutesUntil =
    currentMinutes < startMinutes
      ? startMinutes - currentMinutes
      : 24 * 60 - currentMinutes + startMinutes;

  const secondsElapsedInMinute = now.getSeconds();
  const remainingMs = Math.max(0, minutesUntil * 60 * 1000 - secondsElapsedInMinute * 1000);

  return {
    allowed: false,
    serverNowMs,
    remainingMs,
  };
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(' ');
}
