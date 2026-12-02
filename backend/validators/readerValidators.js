import { body } from 'express-validator';

export const downloadValidator = [
  body('language')
    .trim()
    .isIn(['English', 'Tamil'])
    .withMessage('Edition language must be English or Tamil'),
];

export const reviewValidator = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5')
    .toInt(),
  body('reviewText')
    .trim()
    .notEmpty()
    .withMessage('Review text is required')
    .isLength({ min: 3, max: 2000 })
    .withMessage('Review must be between 3 and 2000 characters'),
];

export const updateProfileValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('district')
    .trim()
    .notEmpty()
    .withMessage('District is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('District must be between 2 and 80 characters'),
  body('state')
    .trim()
    .notEmpty()
    .withMessage('State is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('State must be between 2 and 80 characters'),
];
