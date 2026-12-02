import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const editionSchema = new mongoose.Schema(
  {
    language: { type: String, required: true, enum: ['English', 'Tamil'] },
    fileUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 1 },
    fileFormat: { type: String, default: 'pdf' },
    originalName: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, trim: true, maxlength: 220 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    editions: { type: [editionSchema], default: [] },
    publicationDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['draft', 'published', 'unpublished'],
      default: 'draft',
    },
    featured: { type: Boolean, default: false },
    downloadCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false }
);

bookSchema.index({ status: 1, featured: 1, createdAt: -1 });
bookSchema.index({ status: 1, category: 1 });
bookSchema.index({ status: 1, downloadCount: -1 });
bookSchema.index({ status: 1, averageRating: -1 });
bookSchema.index({ 'editions.language': 1 });

const Book = createHybridModel('Book', bookSchema, {
  timestamps: true,
  uniqueIndexes: [{ fields: ['slug'] }],
  defaults: () => ({
    coverImage: { url: '', publicId: '' },
    editions: [],
    publicationDate: new Date(),
    status: 'draft',
    featured: false,
    downloadCount: 0,
    likeCount: 0,
    averageRating: 0,
    reviewCount: 0,
  }),
});

export default Book;
