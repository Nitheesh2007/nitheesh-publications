import { isValidUuid } from '../config/db.js';
import { Book, Like } from '../models/index.js';
import { attachEditionsToBooks } from '../services/bookQueryService.js';
import { caseInsensitiveContainsRegex } from '../utils/regex.js';
import { isCeremonyPendingLaunch } from './ceremonyController.js';

export async function listPublishedBooks(req, res, next) {
  try {
    const pageNum = Math.max(1, Number(req.query.page) || 1);
    const limitNum = Math.min(48, Math.max(1, Number(req.query.limit) || 12));

    if (await isCeremonyPendingLaunch()) {
      return res.json({
        success: true,
        books: [],
        pagination: {
          total: 0,
          page: pageNum,
          limit: limitNum,
          totalPages: 1,
        },
      });
    }

    const {
      search = '',
      category = '',
      language = '',
      sort = 'newest',
    } = req.query;

    const filter = { status: 'published' };
    if (category.trim()) {
      filter.category = category.trim();
    }
    if (['English', 'Tamil'].includes(language)) {
      filter['editions.language'] = language;
    }
    if (search.trim()) {
      const rx = caseInsensitiveContainsRegex(search);
      filter.$or = [{ title: rx }, { author: rx }];
    }

    let sortObj = { publicationDate: -1, createdAt: -1 };
    if (sort === 'most_downloaded') {
      sortObj = { downloadCount: -1, createdAt: -1 };
    } else if (sort === 'highest_rated') {
      sortObj = { averageRating: -1, reviewCount: -1, createdAt: -1 };
    }

    const offset = (pageNum - 1) * limitNum;
    const [total, docs] = await Promise.all([
      Book.countDocuments(filter),
      Book.find(filter).sort(sortObj).skip(offset).limit(limitNum).lean(),
    ]);

    const books = await attachEditionsToBooks(docs, false);

    return res.json({
      success: true,
      books,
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

export async function getFeaturedBooks(req, res, next) {
  try {
    if (await isCeremonyPendingLaunch()) {
      return res.json({
        success: true,
        featuredBooks: [],
        recentBooks: [],
      });
    }

    const [featuredDocs, recentDocs] = await Promise.all([
      Book.find({ status: 'published', featured: true })
        .sort({ publicationDate: -1, createdAt: -1 })
        .limit(6)
        .lean(),
      Book.find({ status: 'published' })
        .sort({ publicationDate: -1, createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const [featuredBooks, recentBooks] = await Promise.all([
      attachEditionsToBooks(featuredDocs, false),
      attachEditionsToBooks(recentDocs, false),
    ]);

    return res.json({
      success: true,
      featuredBooks,
      recentBooks,
    });
  } catch (error) {
    return next(error);
  }
}

export async function findPublishedBookRow(idOrSlug) {
  if (await isCeremonyPendingLaunch()) {
    return null;
  }
  if (isValidUuid(idOrSlug)) {
    return Book.findOne({ _id: idOrSlug, status: 'published' }).lean();
  }
  return Book.findOne({ slug: idOrSlug, status: 'published' }).lean();
}

export async function getPublishedBookDetails(req, res, next) {
  try {
    const doc = await findPublishedBookRow(req.params.id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not currently published.',
      });
    }

    const [book] = await attachEditionsToBooks([doc], false);

    let likedByMe = false;
    if (req.user?.role === 'reader') {
      const likeCheck = await Like.findOne({
        bookId: book._id,
        readerId: req.user._id,
      })
        .select('_id')
        .lean();
      likedByMe = Boolean(likeCheck);
    }

    return res.json({
      success: true,
      book: {
        ...book,
        likedByMe,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getBookEditions(req, res, next) {
  try {
    const doc = await findPublishedBookRow(req.params.id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not currently published.',
      });
    }

    const [book] = await attachEditionsToBooks([doc], false);
    return res.json({
      success: true,
      title: book.title,
      editions: book.editions,
    });
  } catch (error) {
    return next(error);
  }
}
