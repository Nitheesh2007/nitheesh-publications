import { Router } from 'express';
import {
  changePassword,
  getCsrfToken,
  getMe,
  loginReader,
  logout,
  registerReader,
} from '../controllers/authController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import {
  loginRateLimiter,
  registerRateLimiter,
} from '../middleware/rateLimitMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import {
  changePasswordValidator,
  readerLoginValidator,
  registerValidator,
} from '../validators/authValidators.js';

const router = Router();

router.get('/csrf', getCsrfToken);
router.get('/me', optionalAuth, getMe);
router.post(
  '/register',
  registerRateLimiter,
  registerValidator,
  handleValidationErrors,
  registerReader
);
router.post(
  '/login',
  loginRateLimiter,
  readerLoginValidator,
  handleValidationErrors,
  loginReader
);
router.post('/logout', logout);
router.post(
  '/change-password',
  authenticate,
  changePasswordValidator,
  handleValidationErrors,
  changePassword
);

export default router;
