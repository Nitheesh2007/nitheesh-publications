import { body } from 'express-validator';

export const createBookValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Book title is required')
    .isLength({ max: 200 })
    .withMessage('Book title cannot exceed 200 characters'),
  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author name is required')
    .isLength({ max: 120 })
    .withMessage('Author name cannot exceed 120 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Book description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('publicationDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Invalid publication date'),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'unpublished'])
    .withMessage('Status must be draft, published, or unpublished'),
];

export const updateBookValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Book title cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Book title cannot exceed 200 characters'),
  body('author')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Author name cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Author name cannot exceed 120 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
  body('publicationDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Invalid publication date'),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'unpublished'])
    .withMessage('Status must be draft, published, or unpublished'),
];

export const editionUploadValidator = [
  body('language')
    .trim()
    .isIn(['English', 'Tamil'])
    .withMessage('Language must be either English or Tamil'),
];

export const categoryValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ min: 2, max: 60 })
    .withMessage('Category name must be between 2 and 60 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),
];
