import crypto from 'crypto';
import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const enquirySchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    mobile: { type: String, required: true, trim: true, maxlength: 10 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'resolved'], default: 'pending' },
  },
  { timestamps: true, versionKey: false }
);

enquirySchema.index({ status: 1, createdAt: -1 });

const Enquiry = createHybridModel('Enquiry', enquirySchema, {
  timestamps: true,
  defaults: () => ({
    status: 'pending',
  }),
});

export default Enquiry;
