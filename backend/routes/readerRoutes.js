import { Router } from 'express';
import {
  getReaderDownloads,
  getReaderLikes,
  getReaderProfile,
  getReaderReviews,
  updateReaderProfile,
} from '../controllers/readerDashboardController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import { updateProfileValidator } from '../validators/readerValidators.js';

const router = Router();

router.use(authenticate, requireRole('reader'));

router.get('/profile', getReaderProfile);
router.put(
  '/profile',
  updateProfileValidator,
  handleValidationErrors,
  updateReaderProfile
);
router.get('/downloads', getReaderDownloads);
router.get('/reviews', getReaderReviews);
router.get('/likes', getReaderLikes);

export default router;
