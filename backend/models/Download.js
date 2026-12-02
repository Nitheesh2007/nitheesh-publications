import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const downloadSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    bookId: { type: String, required: true, ref: 'Book' },
    readerId: { type: String, required: true, ref: 'User' },
    language: { type: String, required: true, enum: ['English', 'Tamil'] },
    downloadedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

downloadSchema.index({ bookId: 1, downloadedAt: -1 });
downloadSchema.index({ readerId: 1, downloadedAt: -1 });
downloadSchema.index({ downloadedAt: -1 });

const Download = createHybridModel('Download', downloadSchema, {
  defaults: () => ({
    downloadedAt: new Date(),
  }),
});

export default Download;
