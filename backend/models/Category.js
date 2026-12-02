import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const categorySchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false }
);

const Category = createHybridModel('Category', categorySchema, {
  timestamps: true,
  uniqueIndexes: [{ fields: ['name'] }, { fields: ['slug'] }],
  defaults: () => ({
    description: '',
    isActive: true,
  }),
});

export default Category;
