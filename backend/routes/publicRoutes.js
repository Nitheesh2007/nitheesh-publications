import { Router } from 'express';
import {
  getPublicStats,
  recordHeartbeat,
  submitEnquiry,
} from '../controllers/publicSiteController.js';
import { getPublicCeremony } from '../controllers/ceremonyController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { enquiryRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import { enquiryValidator } from '../validators/enquiryValidator.js';

export const publicRouter = Router();
publicRouter.get('/stats', getPublicStats);
publicRouter.get('/ceremony', getPublicCeremony);
publicRouter.post('/heartbeat', optionalAuth, recordHeartbeat);

export const enquiryRouter = Router();
enquiryRouter.post(
  '/',
  enquiryRateLimiter,
  enquiryValidator,
  handleValidationErrors,
  submitEnquiry
);
