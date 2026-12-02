import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    mobile: { type: String, trim: true },
    username: { type: String, trim: true, lowercase: true },
    email: { type: String, trim: true, lowercase: true },
    district: { type: String, default: '', trim: true, maxlength: 80 },
    state: { type: String, default: '', trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['reader', 'admin'], default: 'reader' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  },
  { timestamps: true, versionKey: false }
);

userSchema.index(
  { mobile: 1 },
  { unique: true, partialFilterExpression: { mobile: { $type: 'string' } } }
);
userSchema.index(
  { username: 1 },
  { unique: true, partialFilterExpression: { username: { $type: 'string' } } }
);
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
);
userSchema.index({ role: 1, status: 1 });
userSchema.index({ district: 1, state: 1 });
userSchema.index({ createdAt: -1 });

const User = createHybridModel('User', userSchema, {
  timestamps: true,
  uniqueIndexes: [
    { fields: ['mobile'], sparse: true },
    { fields: ['username'], sparse: true },
    { fields: ['email'], sparse: true },
  ],
  defaults: () => ({
    district: '',
    state: '',
    role: 'reader',
    status: 'active',
  }),
});

export default User;
