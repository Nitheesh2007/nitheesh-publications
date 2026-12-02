import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export function signAuthToken(payload, expiresIn = env.jwtExpiresIn) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

export function verifyAuthToken(token) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.verify(token, env.jwtSecret);
}

export function parseDurationToMs(durationStr, fallbackMs = 7 * 24 * 60 * 60 * 1000) {
  if (typeof durationStr !== 'string') return fallbackMs;
  const match = durationStr.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * (multipliers[unit] || 1000);
}
