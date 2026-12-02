import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { User } from '../models/index.js';
import { clearAuthCookies, setAuthCookies } from '../utils/cookies.js';
import { parseDurationToMs, signAuthToken } from '../utils/jwt.js';
import { mapUserRow } from '../utils/mappers.js';
import { sanitizeUser } from '../utils/sanitizeUser.js';

export async function loginAdmin(req, res, next) {
  try {
    const identifier = req.body.identifier.trim().toLowerCase();
    const { password } = req.body;

    const adminDoc = await User.findOne({
      role: 'admin',
      $or: [{ username: identifier }, { email: identifier }],
    }).lean();

    if (!adminDoc) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    if (adminDoc.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Administrator account is disabled.',
      });
    }

    const isMatch = await bcrypt.compare(password, adminDoc.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    const admin = mapUserRow(adminDoc);
    const token = signAuthToken(
      { sub: admin._id, role: admin.role },
      env.adminJwtExpiresIn
    );
    const maxAgeMs = parseDurationToMs(env.adminJwtExpiresIn, 24 * 60 * 60 * 1000);
    setAuthCookies(res, token, maxAgeMs);

    return res.status(200).json({
      success: true,
      message: 'Administrator login successful.',
      user: sanitizeUser(admin),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logoutAdmin(req, res) {
  clearAuthCookies(res);
  return res.status(200).json({
    success: true,
    message: 'Administrator logged out successfully.',
  });
}

export async function getAdminSession(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}
