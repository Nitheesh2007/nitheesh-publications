import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

function createLimiter({ windowMs, max, message, skipSuccessfulRequests = false, skip }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    ...(skip ? { skip } : {}),
    message: {
      success: false,
      message,
    },
  });
}

export const loginRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 15,
  skipSuccessfulRequests: true,
  skip: () => env.nodeEnv !== 'production' && !process.env.LOGIN_RATE_LIMIT_MAX,
  message: 'Too many login attempts. Please try again after 15 minutes.',
});

export const registerRateLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.REGISTER_RATE_LIMIT_MAX) || 30,
  skip: () => env.nodeEnv !== 'production' && !process.env.REGISTER_RATE_LIMIT_MAX,
  message: 'Too many registration attempts from this IP. Please try again later.',
});

export const enquiryRateLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.ENQUIRY_RATE_LIMIT_MAX) || 20,
  skip: () => env.nodeEnv !== 'production' && !process.env.ENQUIRY_RATE_LIMIT_MAX,
  message: 'Too many enquiries submitted. Please try again later.',
});
