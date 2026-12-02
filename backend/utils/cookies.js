import crypto from 'crypto';
import env from '../config/env.js';

export const AUTH_COOKIE_NAME = 'np_auth';
export const CSRF_COOKIE_NAME = 'np_csrf';

function getCookieBaseOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}

export function issueCsrfCookie(res, maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...getCookieBaseOptions(),
    httpOnly: false,
    maxAge: maxAgeMs,
  });
  return csrfToken;
}

export function setAuthCookies(res, token, maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieBaseOptions(),
    httpOnly: true,
    maxAge: maxAgeMs,
  });
  return issueCsrfCookie(res, maxAgeMs);
}

export function clearAuthCookies(res) {
  const opts = getCookieBaseOptions();
  res.clearCookie(AUTH_COOKIE_NAME, { ...opts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...opts, httpOnly: false });
}
