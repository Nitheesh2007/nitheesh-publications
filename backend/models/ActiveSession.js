import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const activeSessionSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, default: null, ref: 'User' },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

activeSessionSchema.index({ lastActiveAt: 1 });

const ActiveSession = createHybridModel('ActiveSession', activeSessionSchema, {
  defaults: () => ({
    userId: null,
    lastActiveAt: new Date(),
  }),
});

export default ActiveSession;
