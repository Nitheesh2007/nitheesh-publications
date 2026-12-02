import { isValidUuid, query } from '../config/db.js';
import { attachEditionsToBooks } from '../services/bookQueryService.js';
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

    const conditions = [`b.status = 'published'`];
    const params = [];

    if (category.trim()) {
      params.push(category.trim());
      conditions.push(`b.category = $${params.length}`);
    }
    if (['English', 'Tamil'].includes(language)) {
      params.push(language);
      conditions.push(
        `b.id IN (SELECT book_id FROM book_editions WHERE language = $${params.length})`
      );
    }
    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      const p = `$${params.length}`;
      conditions.push(`(b.title ILIKE ${p} OR b.author ILIKE ${p})`);
    }

    let orderClause = 'b.publication_date DESC, b.created_at DESC';
    if (sort === 'most_downloaded') {
      orderClause = 'b.download_count DESC, b.created_at DESC';
    } else if (sort === 'highest_rated') {
      orderClause = 'b.average_rating DESC, b.review_count DESC, b.created_at DESC';
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const offset = (pageNum - 1) * limitNum;

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM books b ${whereClause}`,
      params
    );
    const total = Number(countRes.rows[0]?.total || 0);

    const listParams = [...params, limitNum, offset];
    const { rows } = await query(
      `SELECT b.* FROM books b ${whereClause}
       ORDER BY ${orderClause}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    const books = await attachEditionsToBooks(rows, false);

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

    const [featuredRes, recentRes] = await Promise.all([
      query(
        `SELECT * FROM books
         WHERE status = 'published' AND featured = TRUE
         ORDER BY publication_date DESC, created_at DESC
         LIMIT 6`
      ),
      query(
        `SELECT * FROM books
         WHERE status = 'published'
         ORDER BY publication_date DESC, created_at DESC
         LIMIT 6`
      ),
    ]);

    const [featuredBooks, recentBooks] = await Promise.all([
      attachEditionsToBooks(featuredRes.rows, false),
      attachEditionsToBooks(recentRes.rows, false),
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
    const { rows } = await query(
      `SELECT * FROM books WHERE id = $1 AND status = 'published' LIMIT 1`,
      [idOrSlug]
    );
    return rows[0] || null;
  }
  const { rows } = await query(
    `SELECT * FROM books WHERE slug = $1 AND status = 'published' LIMIT 1`,
    [idOrSlug]
  );
  return rows[0] || null;
}

export async function getPublishedBookDetails(req, res, next) {
  try {
    const row = await findPublishedBookRow(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not currently published.',
      });
    }

    const [book] = await attachEditionsToBooks([row], false);

    let likedByMe = false;
    if (req.user?.role === 'reader') {
      const likeCheck = await query(
        'SELECT 1 FROM likes WHERE book_id = $1 AND reader_id = $2 LIMIT 1',
        [book._id, req.user._id]
      );
      likedByMe = likeCheck.rows.length > 0;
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
    const row = await findPublishedBookRow(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Book not found or not currently published.',
      });
    }

    const [book] = await attachEditionsToBooks([row], false);
    return res.json({
      success: true,
      title: book.title,
      editions: book.editions,
    });
  } catch (error) {
    return next(error);
  }
}
