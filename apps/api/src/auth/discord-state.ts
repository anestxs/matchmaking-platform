import type { CookieOptions } from 'express';

export const DISCORD_STATE_COOKIE = 'discord_oauth_state';

export const DISCORD_STATE_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/auth/discord/callback',
};

export const DISCORD_STATE_TTL_MS = 10 * 60 * 1000;
