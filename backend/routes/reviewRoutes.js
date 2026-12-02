import { Router } from 'express';
import {
  deleteReview,
  updateReview,
} from '../controllers/readerInteractionController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import { reviewValidator } from '../validators/readerValidators.js';

const router = Router();

router.put(
  '/:id',
  authenticate,
  requireRole('reader'),
  reviewValidator,
  handleValidationErrors,
  updateReview
);

router.delete('/:id', authenticate, requireRole('reader'), deleteReview);

export default router;
