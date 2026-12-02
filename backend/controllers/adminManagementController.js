import { isValidUuid } from '../config/db.js';
import {
  ActiveSession,
  Book,
  Download,
  Enquiry,
  Like,
  Review,
  User,
} from '../models/index.js';
import { recalculateBookRating } from '../services/bookStatsService.js';
import { mapEnquiryRow, mapUserRow } from '../utils/mappers.js';
import {
  caseInsensitiveContainsRegex,
  caseInsensitiveExactRegex,
} from '../utils/regex.js';
import { sanitizeUser } from '../utils/sanitizeUser.js';

function getLastNMonthsLabels(n = 6) {
  const months = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    months.push({ key, label });
  }
  return months;
}

export async function getAdminDashboardStats(req, res, next) {
  try {
    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const startOfMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );
    const sixMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );
    const activeSince = new Date(Date.now() - 180 * 1000);

    const [
      totalBooks,
      publishedBooks,
      draftBooks,
      unpublishedBooks,
      registeredReaders,
      dailyRegistrations,
      monthlyRegistrationsCount,
      totalDownloads,
      dailyDownloads,
      totalLikes,
      totalReviews,
      totalEnquiries,
      pendingEnquiries,
      activeVisitors,
      mostDownloaded,
      highestRated,
      mostLiked,
      monthlyDlDocs,
      monthlyRegDocs,
      visibleReviews,
    ] = await Promise.all([
      Book.countDocuments(),
      Book.countDocuments({ status: 'published' }),
      Book.countDocuments({ status: 'draft' }),
      Book.countDocuments({ status: 'unpublished' }),
      User.countDocuments({ role: 'reader' }),
      User.countDocuments({ role: 'reader', createdAt: { $gte: startOfToday } }),
      User.countDocuments({ role: 'reader', createdAt: { $gte: startOfMonth } }),
      Download.countDocuments(),
      Download.countDocuments({ downloadedAt: { $gte: startOfToday } }),
      Like.countDocuments(),
      Review.countDocuments(),
      Enquiry.countDocuments(),
      Enquiry.countDocuments({ status: 'pending' }),
      ActiveSession.countDocuments({ lastActiveAt: { $gte: activeSince } }),
      Book.find({ status: 'published' })
        .sort({ downloadCount: -1 })
        .limit(5)
        .select('title author category downloadCount likeCount averageRating reviewCount')
        .lean(),
      Book.find({ status: 'published', reviewCount: { $gt: 0 } })
        .sort({ averageRating: -1, reviewCount: -1 })
        .limit(5)
        .select('title author category averageRating reviewCount downloadCount')
        .lean(),
      Book.find({ status: 'published' })
        .sort({ likeCount: -1 })
        .limit(5)
        .select('title author category likeCount downloadCount')
        .lean(),
      Download.find({ downloadedAt: { $gte: sixMonthsAgo } })
        .select('downloadedAt')
        .lean(),
      User.find({ role: 'reader', createdAt: { $gte: sixMonthsAgo } })
        .select('createdAt')
        .lean(),
      Review.find({ status: 'visible' }).select('rating').lean(),
    ]);

    const dlMap = {};
    for (const row of monthlyDlDocs) {
      const d = new Date(row.downloadedAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      dlMap[key] = (dlMap[key] || 0) + 1;
    }

    const regMap = {};
    for (const row of monthlyRegDocs) {
      const d = new Date(row.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      regMap[key] = (regMap[key] || 0) + 1;
    }

    const months = getLastNMonthsLabels(6);
    const monthlyDownloads = months.map((m) => ({
      month: m.label,
      count: dlMap[m.key] || 0,
    }));
    const monthlyRegistrations = months.map((m) => ({
      month: m.label,
      count: regMap[m.key] || 0,
    }));

    const overallAvg =
      visibleReviews.length > 0
        ? visibleReviews.reduce((s, r) => s + Number(r.rating || 0), 0) /
          visibleReviews.length
        : 0;

    const mapCompactBook = (b) => ({
      _id: b._id,
      id: b._id,
      title: b.title,
      author: b.author,
      category: b.category,
      downloadCount: Number(b.downloadCount || 0),
      likeCount: Number(b.likeCount || 0),
      averageRating: Number(b.averageRating || 0),
      reviewCount: Number(b.reviewCount || 0),
    });

    return res.json({
      success: true,
      overview: {
        totalBooks,
        publishedBooks,
        draftBooks,
        unpublishedBooks,
        registeredReaders,
        dailyRegistrations,
        monthlyRegistrations: monthlyRegistrationsCount,
        totalDownloads,
        dailyDownloads,
        totalLikes,
        totalReviews,
        totalEnquiries,
        pendingEnquiries,
        activeVisitors,
        overallAverageRating: Math.round(overallAvg * 10) / 10,
      },
      charts: {
        monthlyDownloads,
        monthlyRegistrations,
        mostDownloadedBooks: mostDownloaded.map(mapCompactBook),
        highestRatedBooks: highestRated.map(mapCompactBook),
        mostLikedBooks: mostLiked.map(mapCompactBook),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function listReaders(req, res, next) {
  try {
    const {
      search = '',
      district = '',
      state = '',
      status = '',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = { role: 'reader' };
    if (district.trim()) {
      filter.district = caseInsensitiveExactRegex(district);
    }
    if (state.trim()) {
      filter.state = caseInsensitiveExactRegex(state);
    }
    if (status && ['active', 'suspended'].includes(status)) {
      filter.status = status;
    }
    if (search.trim()) {
      const rx = caseInsensitiveContainsRegex(search);
      filter.$or = [{ name: rx }, { mobile: rx }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const [readersDocs, total, allDistricts, allStates] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
      User.distinct('district', { role: 'reader', district: { $ne: '' } }),
      User.distinct('state', { role: 'reader', state: { $ne: '' } }),
    ]);

    const districts = [...allDistricts].filter(Boolean).sort((a, b) => a.localeCompare(b));
    const states = [...allStates].filter(Boolean).sort((a, b) => a.localeCompare(b));

    return res.json({
      success: true,
      readers: readersDocs.map((r) => sanitizeUser(mapUserRow(r))),
      filters: { districts, states },
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReaderDetailsAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Reader not found.' });
    }

    const readerDoc = await User.findOne({
      _id: req.params.id,
      role: 'reader',
    }).lean();
    if (!readerDoc) {
      return res.status(404).json({ success: false, message: 'Reader not found.' });
    }

    const [dlDocs, revDocs] = await Promise.all([
      Download.find({ readerId: readerDoc._id })
        .sort({ downloadedAt: -1 })
        .limit(50)
        .lean(),
      Review.find({ readerId: readerDoc._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const bookIds = [
      ...new Set([
        ...dlDocs.map((d) => d.bookId),
        ...revDocs.map((r) => r.bookId),
      ].filter(Boolean)),
    ];
    const books = bookIds.length
      ? await Book.find({ _id: { $in: bookIds } }).select('title author').lean()
      : [];
    const bookMap = new Map(books.map((b) => [b._id, b]));

    return res.json({
      success: true,
      reader: sanitizeUser(mapUserRow(readerDoc)),
      downloads: dlDocs.map((d) => {
        const b = bookMap.get(d.bookId);
        return {
          _id: d._id,
          id: d._id,
          language: d.language,
          downloadedAt: d.downloadedAt,
          bookId: {
            _id: d.bookId,
            title: b?.title || '',
            author: b?.author || '',
          },
        };
      }),
      reviews: revDocs.map((r) => {
        const b = bookMap.get(r.bookId);
        return {
          _id: r._id,
          id: r._id,
          rating: Number(r.rating),
          reviewText: r.reviewText,
          status: r.status,
          createdAt: r.createdAt,
          bookId: {
            _id: r.bookId,
            title: b?.title || '',
            author: b?.author || '',
          },
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateReaderStatusAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Reader not found.' });
    }
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be active or suspended.',
      });
    }

    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'reader' },
      { $set: { status } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Reader not found.' });
    }

    return res.json({
      success: true,
      message: `Reader account marked as ${status}.`,
      reader: sanitizeUser(mapUserRow(updated)),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminReviews(req, res, next) {
  try {
    const {
      search = '',
      bookId = '',
      status = '',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = {};
    if (bookId && isValidUuid(bookId)) {
      filter.bookId = bookId;
    }
    if (status && ['visible', 'hidden'].includes(status)) {
      filter.status = status;
    }
    if (search.trim()) {
      filter.reviewText = caseInsensitiveContainsRegex(search);
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const [revDocs, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limitNum)
        .lean(),
      Review.countDocuments(filter),
    ]);

    const bookIds = [...new Set(revDocs.map((r) => r.bookId).filter(Boolean))];
    const readerIds = [...new Set(revDocs.map((r) => r.readerId).filter(Boolean))];

    const [books, readers] = await Promise.all([
      bookIds.length
        ? Book.find({ _id: { $in: bookIds } }).select('title author').lean()
        : Promise.resolve([]),
      readerIds.length
        ? User.find({ _id: { $in: readerIds } }).select('name mobile').lean()
        : Promise.resolve([]),
    ]);

    const bookMap = new Map(books.map((b) => [b._id, b]));
    const readerMap = new Map(readers.map((u) => [u._id, u]));

    const reviews = revDocs.map((r) => {
      const b = bookMap.get(r.bookId);
      const u = readerMap.get(r.readerId);
      return {
        _id: r._id,
        id: r._id,
        rating: Number(r.rating),
        reviewText: r.reviewText,
        status: r.status,
        createdAt: r.createdAt,
        bookId: { _id: r.bookId, title: b?.title || '', author: b?.author || '' },
        readerId: { _id: r.readerId, name: u?.name || '', mobile: u?.mobile || '' },
      };
    });

    return res.json({
      success: true,
      reviews,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateReviewVisibilityAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    const { status } = req.body;
    if (!['visible', 'hidden'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Review status must be visible or hidden.',
      });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    await recalculateBookRating(review.bookId);

    return res.json({
      success: true,
      message: `Review marked as ${status}.`,
      review: {
        _id: review._id,
        id: review._id,
        status: review.status,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteReviewAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    await recalculateBookRating(deleted.bookId);

    return res.json({
      success: true,
      message: 'Review deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function listEnquiriesAdmin(req, res, next) {
  try {
    const { status = '', search = '', page = '1', limit = '20' } = req.query;
    const filter = {};

    if (status && ['pending', 'resolved'].includes(status)) {
      filter.status = status;
    }
    if (search.trim()) {
      const rx = caseInsensitiveContainsRegex(search);
      filter.$or = [{ name: rx }, { email: rx }, { subject: rx }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const [enqDocs, total] = await Promise.all([
      Enquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limitNum)
        .lean(),
      Enquiry.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      enquiries: enqDocs.map(mapEnquiryRow),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateEnquiryStatusAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }
    const { status } = req.body;
    if (!['pending', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Enquiry status must be pending or resolved.',
      });
    }

    const updated = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }

    return res.json({
      success: true,
      message: `Enquiry marked as ${status}.`,
      enquiry: mapEnquiryRow(updated),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteEnquiryAdmin(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }
    return res.json({
      success: true,
      message: 'Enquiry deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}
