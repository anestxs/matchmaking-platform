import { api } from '@/lib/api';

export type Session = {
  id: string;
  device: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  current: boolean;
};

export type DeviceInfo = { name: string; mobile: boolean };

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SYSTEMS: [RegExp, string][] = [
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
];

const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function sessionsQueryKey(userId: string) {
  return ['sessions', userId] as const;
}

export function describeDevice(userAgent: string | null): DeviceInfo {
  if (!userAgent) return { name: 'Unknown device', mobile: false };

  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const name = [browser, system].filter(Boolean).join(' on ') || 'Unknown device';

  return { name, mobile: /Mobile|Android|iPhone|iPad/.test(userAgent) };
}

export function lastActive(iso: string | null, now = Date.now()) {
  if (!iso) return 'Active earlier';

  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (minutes > -2) return 'Active now';
  if (minutes > -60) return `Active ${RELATIVE.format(minutes, 'minute')}`;

  const hours = Math.round(minutes / 60);
  if (hours > -24) return `Active ${RELATIVE.format(hours, 'hour')}`;

  return `Active ${RELATIVE.format(Math.round(hours / 24), 'day')}`;
}

export function fetchSessions() {
  return api<Session[]>('/auth/sessions');
}

export function revokeSession(id: string) {
  return api<{ success: boolean }>(`/auth/sessions/${id}`, { method: 'DELETE' });
}

export function revokeOtherSessions() {
  return api<{ success: boolean }>('/auth/sessions/revoke-others', { method: 'POST' });
}
