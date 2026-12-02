import { Book, Download, Like, Review, User } from '../models/index.js';
import { attachEditionsToBooks } from '../services/bookQueryService.js';
import { mapUserRow } from '../utils/mappers.js';
import { sanitizeUser } from '../utils/sanitizeUser.js';

export async function getReaderProfile(req, res) {
  return res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

export async function updateReaderProfile(req, res, next) {
  try {
    const { name, district, state } = req.body;

    const updatedDoc = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          name: name.trim(),
          district: district.trim(),
          state: state.trim(),
        },
      },
      { new: true }
    );

    const updated = mapUserRow(updatedDoc);
    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(updated),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReaderDownloads(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const [dlDocs, total] = await Promise.all([
      Download.find({ readerId: req.user._id })
        .sort({ downloadedAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Download.countDocuments({ readerId: req.user._id }),
    ]);

    const bookIds = [...new Set(dlDocs.map((d) => d.bookId).filter(Boolean))];
    const bookDocs = bookIds.length
      ? await Book.find({ _id: { $in: bookIds } }).lean()
      : [];
    const bookMap = new Map(bookDocs.map((b) => [b._id, b]));

    const downloads = dlDocs.map((d) => {
      const b = bookMap.get(d.bookId);
      return {
        _id: d._id,
        id: d._id,
        language: d.language,
        downloadedAt: d.downloadedAt,
        bookId: b
          ? {
              _id: b._id,
              id: b._id,
              title: b.title,
              slug: b.slug,
              author: b.author,
              category: b.category,
              coverImage: { url: b.coverImage?.url || '' },
              status: b.status,
            }
          : null,
      };
    });

    return res.json({
      success: true,
      downloads,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReaderReviews(req, res, next) {
  try {
    const reviewDocs = await Review.find({ readerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const bookIds = [...new Set(reviewDocs.map((r) => r.bookId).filter(Boolean))];
    const bookDocs = bookIds.length
      ? await Book.find({ _id: { $in: bookIds } }).lean()
      : [];
    const bookMap = new Map(bookDocs.map((b) => [b._id, b]));

    const reviews = reviewDocs.map((r) => {
      const b = bookMap.get(r.bookId);
      return {
        _id: r._id,
        id: r._id,
        rating: Number(r.rating),
        reviewText: r.reviewText,
        status: r.status,
        createdAt: r.createdAt,
        bookId: b
          ? {
              _id: b._id,
              id: b._id,
              title: b.title,
              slug: b.slug,
              author: b.author,
              coverImage: { url: b.coverImage?.url || '' },
              status: b.status,
            }
          : null,
      };
    });

    return res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReaderLikes(req, res, next) {
  try {
    const likeDocs = await Like.find({ readerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const bookIds = [...new Set(likeDocs.map((l) => l.bookId).filter(Boolean))];
    const publishedDocs = bookIds.length
      ? await Book.find({ _id: { $in: bookIds }, status: 'published' }).lean()
      : [];

    const books = await attachEditionsToBooks(publishedDocs, false);
    const bookMap = new Map(books.map((b) => [b._id, b]));

    const likes = [];
    for (const l of likeDocs) {
      const book = bookMap.get(l.bookId);
      if (book) {
        likes.push({ likedAt: l.createdAt, book });
      }
    }

    return res.json({
      success: true,
      likes,
    });
  } catch (error) {
    return next(error);
  }
}
