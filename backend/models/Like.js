import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const likeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    bookId: { type: String, required: true, ref: 'Book' },
    readerId: { type: String, required: true, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

likeSchema.index({ bookId: 1, readerId: 1 }, { unique: true });
likeSchema.index({ readerId: 1, createdAt: -1 });

const Like = createHybridModel('Like', likeSchema, {
  uniqueIndexes: [{ fields: ['bookId', 'readerId'] }],
  defaults: () => ({
    createdAt: new Date(),
  }),
});

export default Like;
