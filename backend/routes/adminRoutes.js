import { Router } from 'express';
import {
  getAdminSession,
  loginAdmin,
  logoutAdmin,
} from '../controllers/adminAuthController.js';
import {
  createBook,
  deleteBook,
  listAdminBooks,
  removeBookEdition,
  updateBook,
  updateBookStatus,
  upsertBookEdition,
} from '../controllers/adminBookController.js';
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import {
  deleteEnquiryAdmin,
  deleteReviewAdmin,
  getAdminDashboardStats,
  getReaderDetailsAdmin,
  listAdminReviews,
  listEnquiriesAdmin,
  listReaders,
  updateEnquiryStatusAdmin,
  updateReaderStatusAdmin,
  updateReviewVisibilityAdmin,
} from '../controllers/adminManagementController.js';
import {
  cutCeremonyRibbon,
  downloadPromoPoster,
  downloadPromoVideo,
  getAdminCeremony,
  resetCeremonyRibbon,
  updateAdminCeremony,
} from '../controllers/ceremonyController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { loginRateLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  handleUploadError,
  uploadBookAssets,
  uploadCeremonyPhoto,
  uploadSingleEdition,
  validateUploadedFiles,
} from '../middleware/uploadMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import { adminLoginValidator } from '../validators/authValidators.js';
import {
  categoryValidator,
  createBookValidator,
  editionUploadValidator,
  updateBookValidator,
} from '../validators/bookValidators.js';

const router = Router();

// Admin Authentication
router.post(
  '/login',
  loginRateLimiter,
  adminLoginValidator,
  handleValidationErrors,
  loginAdmin
);
router.post('/logout', authenticate, requireRole('admin'), logoutAdmin);
router.get('/me', authenticate, requireRole('admin'), getAdminSession);

// Dashboard & Statistics
router.get('/dashboard', authenticate, requireRole('admin'), getAdminDashboardStats);
router.get('/statistics', authenticate, requireRole('admin'), getAdminDashboardStats);

// Category Management
router.get('/categories', authenticate, requireRole('admin'), getAdminCategories);
router.post(
  '/categories',
  authenticate,
  requireRole('admin'),
  categoryValidator,
  handleValidationErrors,
  createCategory
);
router.put(
  '/categories/:id',
  authenticate,
  requireRole('admin'),
  categoryValidator,
  handleValidationErrors,
  updateCategory
);
router.delete('/categories/:id', authenticate, requireRole('admin'), deleteCategory);

// Book Management
router.get('/books', authenticate, requireRole('admin'), listAdminBooks);
router.post(
  '/books',
  authenticate,
  requireRole('admin'),
  uploadBookAssets,
  handleUploadError,
  validateUploadedFiles,
  createBookValidator,
  handleValidationErrors,
  createBook
);
router.put(
  '/books/:id',
  authenticate,
  requireRole('admin'),
  uploadBookAssets,
  handleUploadError,
  validateUploadedFiles,
  updateBookValidator,
  handleValidationErrors,
  updateBook
);
router.patch('/books/:id/status', authenticate, requireRole('admin'), updateBookStatus);
router.delete('/books/:id', authenticate, requireRole('admin'), deleteBook);

// Independent Language Edition Management
router.post(
  '/books/:id/editions',
  authenticate,
  requireRole('admin'),
  uploadSingleEdition,
  handleUploadError,
  validateUploadedFiles,
  editionUploadValidator,
  handleValidationErrors,
  upsertBookEdition
);
router.delete(
  '/books/:id/editions/:language',
  authenticate,
  requireRole('admin'),
  removeBookEdition
);

// Reader Management
router.get('/readers', authenticate, requireRole('admin'), listReaders);
router.get('/readers/:id', authenticate, requireRole('admin'), getReaderDetailsAdmin);
router.patch(
  '/readers/:id/status',
  authenticate,
  requireRole('admin'),
  updateReaderStatusAdmin
);

// Review Moderation
router.get('/reviews', authenticate, requireRole('admin'), listAdminReviews);
router.patch(
  '/reviews/:id',
  authenticate,
  requireRole('admin'),
  updateReviewVisibilityAdmin
);
router.delete('/reviews/:id', authenticate, requireRole('admin'), deleteReviewAdmin);

// Enquiry Management
router.get('/enquiries', authenticate, requireRole('admin'), listEnquiriesAdmin);
router.patch(
  '/enquiries/:id',
  authenticate,
  requireRole('admin'),
  updateEnquiryStatusAdmin
);
router.delete('/enquiries/:id', authenticate, requireRole('admin'), deleteEnquiryAdmin);

// Inaugural Book Launch & Chief Guest Ribbon Ceremony
router.get('/ceremony', authenticate, requireRole('admin'), getAdminCeremony);
router.put(
  '/ceremony',
  authenticate,
  requireRole('admin'),
  uploadCeremonyPhoto,
  handleUploadError,
  validateUploadedFiles,
  updateAdminCeremony
);
router.post('/ceremony/cut-ribbon', authenticate, requireRole('admin'), cutCeremonyRibbon);
router.post('/ceremony/reset-ribbon', authenticate, requireRole('admin'), resetCeremonyRibbon);
router.get('/ceremony/promo/poster/download', authenticate, requireRole('admin'), downloadPromoPoster);
router.get('/ceremony/promo/video/download', authenticate, requireRole('admin'), downloadPromoVideo);

export default router;
