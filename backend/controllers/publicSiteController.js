import crypto from 'crypto';
import {
  ActiveSession,
  Book,
  Download,
  Enquiry,
  Review,
  User,
} from '../models/index.js';
import { mapEnquiryRow } from '../utils/mappers.js';
import { isCeremonyPendingLaunch } from './ceremonyController.js';

const ACTIVE_WINDOW_MS = 180 * 1000;

export async function getPublicStats(req, res, next) {
  try {
    const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);

    const [
      pendingLaunch,
      totalPublishedBooks,
      totalRegisteredReaders,
      totalDownloads,
      totalReviews,
      activeVisitors,
    ] = await Promise.all([
      isCeremonyPendingLaunch(),
      Book.countDocuments({ status: 'published' }),
      User.countDocuments({ role: 'reader', status: 'active' }),
      Download.countDocuments(),
      Review.countDocuments({ status: 'visible' }),
      ActiveSession.countDocuments({ lastActiveAt: { $gte: activeSince } }),
    ]);

    return res.json({
      success: true,
      stats: {
        totalPublishedBooks: pendingLaunch ? 0 : totalPublishedBooks,
        totalRegisteredReaders,
        totalDownloads,
        totalReviews,
        activeVisitors,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function recordHeartbeat(req, res, next) {
  try {
    const rawSessionId =
      typeof req.body?.sessionId === 'string' && req.body.sessionId.trim().length >= 8
        ? req.body.sessionId.trim().slice(0, 64)
        : crypto.randomUUID();

    const now = new Date();
    const staleCutoff = new Date(Date.now() - 10 * 60 * 1000);
    const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);

    await ActiveSession.findOneAndUpdate(
      { _id: rawSessionId },
      { $set: { userId: req.user?._id || null, lastActiveAt: now } },
      { upsert: true, new: true }
    );

    await ActiveSession.deleteMany({ lastActiveAt: { $lt: staleCutoff } });

    const activeVisitors = await ActiveSession.countDocuments({
      lastActiveAt: { $gte: activeSince },
    });

    return res.json({
      success: true,
      sessionId: rawSessionId,
      activeVisitors,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitEnquiry(req, res, next) {
  try {
    const { name, mobile, email, subject, message } = req.body;

    const created = await Enquiry.create({
      name: name.trim(),
      mobile: mobile.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      status: 'pending',
    });

    const enquiry = mapEnquiryRow(created);
    return res.status(201).json({
      success: true,
      message:
        'Thank you for contacting NITHEESH PUBLICATIONS. Your enquiry has been received.',
      enquiryId: enquiry._id,
    });
  } catch (error) {
    return next(error);
  }
}
