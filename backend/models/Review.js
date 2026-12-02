import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const reviewSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    bookId: { type: String, required: true, ref: 'Book' },
    readerId: { type: String, required: true, ref: 'User' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    reviewText: { type: String, required: true, trim: true },
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible' },
  },
  { timestamps: true, versionKey: false }
);

reviewSchema.index({ bookId: 1, readerId: 1 }, { unique: true });
reviewSchema.index({ bookId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ readerId: 1, createdAt: -1 });

const Review = createHybridModel('Review', reviewSchema, {
  timestamps: true,
  uniqueIndexes: [{ fields: ['bookId', 'readerId'] }],
  defaults: () => ({
    status: 'visible',
  }),
});

export default Review;
