import type { CookieOptions, Response } from 'express';

export const ACCESS_COOKIE = 'gairigaun_access';
export const REFRESH_COOKIE = 'gairigaun_refresh';
const FALLBACK_REFRESH_SECONDS = 60 * 60 * 24 * 7;

type AuthCookieTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
};

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

function cookieOptions(): CookieOptions {
  const production = isProduction();
  return {
    httpOnly: true,
    sameSite: production ? 'none' : 'lax',
    secure: production,
    path: '/',
  };
}

function secondsUntilExpiry(token: string, fallbackSeconds: number): number {
  const payload = token.split('.')[1];
  if (!payload) return fallbackSeconds;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { exp?: unknown };
    if (typeof decoded.exp === 'number') {
      return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000));
    }
  } catch {
    // Use the configured lifetime if the token payload cannot be decoded.
  }
  return fallbackSeconds;
}

export function getCookie(
  cookieHeader: string | undefined,
  name: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    const raw = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

export function setAuthCookies(
  response: Response,
  tokens: AuthCookieTokens,
): void {
  const base = cookieOptions();
  response.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...base,
    maxAge:
      secondsUntilExpiry(tokens.accessToken, tokens.expiresIn || 3600) * 1000,
  });
  response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...base,
    maxAge:
      secondsUntilExpiry(tokens.refreshToken, FALLBACK_REFRESH_SECONDS) * 1000,
  });
}

export function clearAuthCookies(response: Response): void {
  const base = cookieOptions();
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.clearCookie(name, base);
  }
}
