import jwt from 'jsonwebtoken';
import { isValidUuid } from '../config/db.js';
import env from '../config/env.js';
import { Book, Download, Like, Review, User } from '../models/index.js';
import {
  recalculateBookLikes,
  recalculateBookRating,
} from '../services/bookStatsService.js';
import { openPdfReadStream } from '../services/storageService.js';

function mapPublicReviewRow(review, readerName = 'Verified Reader') {
  return {
    _id: review._id,
    id: review._id,
    bookId: review.bookId,
    readerId: {
      _id: review.readerId,
      id: review.readerId,
      name: readerName,
    },
    rating: Number(review.rating),
    reviewText: review.reviewText,
    status: review.status,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export async function downloadBookEdition(req, res, next) {
  try {
    const { id } = req.params;
    const { language } = req.body;

    if (!isValidUuid(id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await Book.findOne({ _id: id, status: 'published' }).lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not currently published.',
      });
    }

    const edition = (book.editions || []).find((ed) => ed.language === language);
    if (!edition) {
      return res.status(404).json({
        success: false,
        message: `${language} edition is not available for this book.`,
      });
    }

    await Download.create({
      bookId: book._id,
      readerId: req.user._id,
      language,
      downloadedAt: new Date(),
    });

    const updatedBook = await Book.findByIdAndUpdate(
      book._id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );

    const downloadToken = jwt.sign(
      {
        purpose: 'pdf_download',
        bookId: book._id,
        readerId: req.user._id,
        language,
      },
      env.jwtSecret,
      { expiresIn: '2m' }
    );

    const safeSlug = book.slug || 'book';
    const filename = `${safeSlug}-${language.toLowerCase()}.pdf`;

    return res.status(200).json({
      success: true,
      message: `Prepared ${language} PDF download.`,
      filename,
      downloadCount: Number(updatedBook?.downloadCount || 1),
      downloadPath: `/api/books/${book._id}/download-file?token=${encodeURIComponent(downloadToken)}`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function streamDownloadedPdf(req, res, next) {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(401).json({ success: false, message: 'Missing download token.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      return res.status(401).json({ success: false, message: 'Download link expired.' });
    }

    if (
      decoded.purpose !== 'pdf_download' ||
      decoded.bookId !== req.params.id ||
      decoded.readerId !== req.user._id
    ) {
      return res.status(403).json({ success: false, message: 'Invalid download authorization.' });
    }

    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book unavailable.' });
    }

    const book = await Book.findOne({ _id: req.params.id, status: 'published' }).lean();
    const edition = (book?.editions || []).find((ed) => ed.language === decoded.language);
    if (!edition?.fileUrl) {
      return res.status(404).json({ success: false, message: 'Edition file not found.' });
    }

    const stream = await openPdfReadStream(edition.fileUrl);
    const filename = `${book.slug || 'book'}-${decoded.language.toLowerCase()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    stream.pipe(res);
  } catch (error) {
    return next(error);
  }
}

export async function likeBook(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await Book.findOne({ _id: id, status: 'published' })
      .select('_id')
      .lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not published.',
      });
    }

    await Like.findOneAndUpdate(
      { bookId: id, readerId: req.user._id },
      { $setOnInsert: { bookId: id, readerId: req.user._id, createdAt: new Date() } },
      { upsert: true, new: true }
    );

    const likeCount = await recalculateBookLikes(id);

    return res.status(200).json({
      success: true,
      liked: true,
      likeCount,
    });
  } catch (error) {
    return next(error);
  }
}

export async function unlikeBook(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await Book.findOne({ _id: id, status: 'published' })
      .select('_id')
      .lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not published.',
      });
    }

    await Like.deleteOne({ bookId: id, readerId: req.user._id });
    const likeCount = await recalculateBookLikes(id);

    return res.status(200).json({
      success: true,
      liked: false,
      likeCount,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listBookReviews(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await Book.findOne({ _id: id, status: 'published' })
      .select('_id averageRating reviewCount')
      .lean();
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const [reviewDocs, total, myReviewDoc] = await Promise.all([
      Review.find({ bookId: id, status: 'visible' })
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Review.countDocuments({ bookId: id, status: 'visible' }),
      req.user?.role === 'reader'
        ? Review.findOne({ bookId: id, readerId: req.user._id }).lean()
        : Promise.resolve(null),
    ]);

    const readerIds = [
      ...new Set(
        [...reviewDocs, ...(myReviewDoc ? [myReviewDoc] : [])]
          .map((r) => r.readerId)
          .filter(Boolean)
      ),
    ];
    const readers = readerIds.length
      ? await User.find({ _id: { $in: readerIds } }).select('name').lean()
      : [];
    const readerNameMap = new Map(readers.map((u) => [u._id, u.name]));

    return res.json({
      success: true,
      averageRating: Number(book.averageRating || 0),
      reviewCount: Number(book.reviewCount || 0),
      myReview: myReviewDoc
        ? mapPublicReviewRow(
            myReviewDoc,
            readerNameMap.get(myReviewDoc.readerId) || 'Verified Reader'
          )
        : null,
      reviews: reviewDocs.map((r) =>
        mapPublicReviewRow(r, readerNameMap.get(r.readerId) || 'Verified Reader')
      ),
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

export async function createBookReview(req, res, next) {
  try {
    const { id } = req.params;
    const { rating, reviewText } = req.body;

    if (!isValidUuid(id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await Book.findOne({ _id: id, status: 'published' })
      .select('_id')
      .lean();
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not published.',
      });
    }

    const existing = await Review.findOne({ bookId: id, readerId: req.user._id })
      .select('_id')
      .lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this book. You can edit your existing review.',
      });
    }

    const created = await Review.create({
      bookId: id,
      readerId: req.user._id,
      rating,
      reviewText: reviewText.trim(),
      status: 'visible',
    });

    const stats = await recalculateBookRating(id);

    return res.status(201).json({
      success: true,
      message: 'Thank you for your review!',
      review: mapPublicReviewRow(created, req.user.name),
      ...stats,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this book.',
      });
    }
    return next(error);
  }
}

export async function updateReview(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    const review = await Review.findById(req.params.id).lean();
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (review.readerId !== req.user._id) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own reviews.',
      });
    }

    const { rating, reviewText } = req.body;
    const updated = await Review.findByIdAndUpdate(
      review._id,
      { $set: { rating, reviewText: reviewText.trim() } },
      { new: true }
    );

    const stats = await recalculateBookRating(review.bookId);

    return res.json({
      success: true,
      message: 'Review updated successfully.',
      review: mapPublicReviewRow(updated, req.user.name),
      ...stats,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteReview(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    const review = await Review.findById(req.params.id).lean();
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (review.readerId !== req.user._id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own reviews.',
      });
    }

    await Review.findByIdAndDelete(review._id);
    const stats = await recalculateBookRating(review.bookId);

    return res.json({
      success: true,
      message: 'Review deleted successfully.',
      ...stats,
    });
  } catch (error) {
    return next(error);
  }
}
