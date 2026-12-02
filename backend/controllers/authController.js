import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { User } from '../models/index.js';
import {
  clearAuthCookies,
  issueCsrfCookie,
  setAuthCookies,
} from '../utils/cookies.js';
import { parseDurationToMs, signAuthToken } from '../utils/jwt.js';
import { mapUserRow } from '../utils/mappers.js';
import { sanitizeUser } from '../utils/sanitizeUser.js';

export async function getCsrfToken(req, res) {
  const csrfToken = issueCsrfCookie(res);
  res.json({ success: true, csrfToken });
}

export async function registerReader(req, res, next) {
  try {
    const { name, mobile, district, state, password } = req.body;
    const cleanMobile = mobile.trim();

    const existing = await User.findOne({ mobile: cleanMobile }).select('_id').lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this mobile number is already registered.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Role is strictly forced to 'reader'
    const created = await User.create({
      name: name.trim(),
      mobile: cleanMobile,
      district: district.trim(),
      state: state.trim(),
      passwordHash,
      role: 'reader',
      status: 'active',
    });

    const user = mapUserRow(created);
    return res.status(201).json({
      success: true,
      message: 'Registration successful! You can now log in with your mobile number.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this mobile number is already registered.',
      });
    }
    return next(error);
  }
}

export async function loginReader(req, res, next) {
  try {
    const cleanMobile = req.body.mobile.trim();
    const { password } = req.body;

    const userDoc = await User.findOne({
      mobile: cleanMobile,
      role: 'reader',
    }).lean();

    if (!userDoc) {
      return res.status(401).json({
        success: false,
        message: 'Invalid mobile number or password.',
      });
    }

    if (userDoc.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your reader account has been suspended. Please contact support.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, userDoc.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid mobile number or password.',
      });
    }

    const user = mapUserRow(userDoc);
    const token = signAuthToken(
      { sub: user._id, role: user.role },
      env.jwtExpiresIn
    );
    const maxAgeMs = parseDurationToMs(env.jwtExpiresIn);
    setAuthCookies(res, token, maxAgeMs);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res) {
  clearAuthCookies(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req, res) {
  if (!req.user) {
    return res.status(200).json({
      success: true,
      authenticated: false,
      user: null,
    });
  }
  return res.status(200).json({
    success: true,
    authenticated: true,
    user: sanitizeUser(req.user),
  });
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userDoc = await User.findById(req.user._id).lean();

    if (!userDoc) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, userDoc.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const isSame = await bcrypt.compare(newPassword, userDoc.passwordHash);
    if (isSame) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    await User.findByIdAndUpdate(req.user._id, {
      $set: { passwordHash: nextHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    return next(error);
  }
}
