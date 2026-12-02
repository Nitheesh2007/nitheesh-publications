import crypto from 'crypto';
import { query } from '../config/db.js';
import { mapEnquiryRow } from '../utils/mappers.js';
import { isCeremonyPendingLaunch } from './ceremonyController.js';

const ACTIVE_WINDOW_MS = 180 * 1000;

export async function getPublicStats(req, res, next) {
  try {
    const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);

    const [pendingLaunch, booksRes, readersRes, downloadsRes, reviewsRes, activeRes] =
      await Promise.all([
        isCeremonyPendingLaunch(),
        query(`SELECT COUNT(*)::int AS cnt FROM books WHERE status = 'published'`),
        query(
          `SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'reader' AND status = 'active'`
        ),
        query(`SELECT COUNT(*)::int AS cnt FROM downloads`),
        query(`SELECT COUNT(*)::int AS cnt FROM reviews WHERE status = 'visible'`),
        query(
          `SELECT COUNT(*)::int AS cnt FROM active_sessions WHERE last_active_at >= $1`,
          [activeSince]
        ),
      ]);

    return res.json({
      success: true,
      stats: {
        totalPublishedBooks: pendingLaunch ? 0 : Number(booksRes.rows[0]?.cnt || 0),
        totalRegisteredReaders: Number(readersRes.rows[0]?.cnt || 0),
        totalDownloads: Number(downloadsRes.rows[0]?.cnt || 0),
        totalReviews: Number(reviewsRes.rows[0]?.cnt || 0),
        activeVisitors: Number(activeRes.rows[0]?.cnt || 0),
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

    await query(
      `INSERT INTO active_sessions (session_id, user_id, last_active_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (session_id)
       DO UPDATE SET user_id = EXCLUDED.user_id, last_active_at = EXCLUDED.last_active_at`,
      [rawSessionId, req.user?._id || null, now]
    );

    await query('DELETE FROM active_sessions WHERE last_active_at < $1', [
      staleCutoff,
    ]);

    const { rows } = await query(
      'SELECT COUNT(*)::int AS cnt FROM active_sessions WHERE last_active_at >= $1',
      [activeSince]
    );

    return res.json({
      success: true,
      sessionId: rawSessionId,
      activeVisitors: Number(rows[0]?.cnt || 0),
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitEnquiry(req, res, next) {
  try {
    const { name, mobile, email, subject, message } = req.body;

    const { rows } = await query(
      `INSERT INTO enquiries (name, mobile, email, subject, message, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [
        name.trim(),
        mobile.trim(),
        email.trim().toLowerCase(),
        subject.trim(),
        message.trim(),
      ]
    );

    const enquiry = mapEnquiryRow(rows[0]);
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
