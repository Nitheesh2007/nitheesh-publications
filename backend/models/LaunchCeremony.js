import mongoose from 'mongoose';
import createHybridModel from './createHybridModel.js';

const launchCeremonySchema = new mongoose.Schema(
  {
    _id: { type: Number, default: 1 },
    eventTitle: {
      type: String,
      default: 'Grand First Book Launching Inauguration',
      maxlength: 200,
    },
    ceremonyNote: {
      type: String,
      default:
        'We are happy to announce that Mrs. Kirthika Shivkumar is going to launch our first book.',
    },
    chiefGuestName: {
      type: String,
      default: 'Mrs. Kirthika Shivkumar',
      maxlength: 120,
    },
    chiefGuestTitle: {
      type: String,
      default: 'Managing Director, Arram charity Trust',
      maxlength: 160,
    },
    chiefGuestPhotoUrl: {
      type: String,
      default: '/uploads/ceremony/default-guest.jpeg',
    },
    chiefGuestPhotoPublicId: { type: String, default: '' },
    launchDateTime: {
      type: Date,
      default: () => new Date('2026-12-25T09:00:00+05:30'),
    },
    bookId: { type: String, default: null, ref: 'Book' },
    ribbonCut: { type: Boolean, default: false },
    ribbonCutAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false }
);

const LaunchCeremony = createHybridModel('LaunchCeremony', launchCeremonySchema, {
  timestamps: true,
  defaultId: () => 1,
  defaults: () => ({
    _id: 1,
    eventTitle: 'Grand First Book Launching Inauguration',
    ceremonyNote:
      'We are happy to announce that Mrs. Kirthika Shivkumar is going to launch our first book.',
    chiefGuestName: 'Mrs. Kirthika Shivkumar',
    chiefGuestTitle: 'Managing Director, Arram charity Trust',
    chiefGuestPhotoUrl: '/uploads/ceremony/default-guest.jpeg',
    chiefGuestPhotoPublicId: '',
    launchDateTime: new Date('2026-12-25T09:00:00+05:30'),
    bookId: null,
    ribbonCut: false,
    ribbonCutAt: null,
  }),
});

export default LaunchCeremony;
