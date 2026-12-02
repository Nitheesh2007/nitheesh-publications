import { Router } from 'express';
import {
  getBookEditions,
  getFeaturedBooks,
  getPublishedBookDetails,
  listPublishedBooks,
} from '../controllers/publicBookController.js';
import {
  createBookReview,
  downloadBookEdition,
  likeBook,
  listBookReviews,
  streamDownloadedPdf,
  unlikeBook,
} from '../controllers/readerInteractionController.js';
import {
  authenticate,
  optionalAuth,
  requireRole,
} from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import {
  downloadValidator,
  reviewValidator,
} from '../validators/readerValidators.js';

const router = Router();

router.get('/', listPublishedBooks);
router.get('/featured', getFeaturedBooks);
router.get('/:id', optionalAuth, getPublishedBookDetails);
router.get('/:id/editions', getBookEditions);

// Downloads
router.post(
  '/:id/download',
  authenticate,
  requireRole('reader'),
  downloadValidator,
  handleValidationErrors,
  downloadBookEdition
);
router.get(
  '/:id/download-file',
  authenticate,
  requireRole('reader'),
  streamDownloadedPdf
);

// Likes & Unlikes
router.post('/:id/like', authenticate, requireRole('reader'), likeBook);
router.delete('/:id/like', authenticate, requireRole('reader'), unlikeBook);

// Reviews
router.get('/:id/reviews', optionalAuth, listBookReviews);
router.post(
  '/:id/reviews',
  authenticate,
  requireRole('reader'),
  reviewValidator,
  handleValidationErrors,
  createBookReview
);

export default router;
