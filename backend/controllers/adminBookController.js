import slugify from 'slugify';
import { isValidUuid, query } from '../config/db.js';
import {
  attachEditionsToBooks,
  getBookWithEditionsById,
} from '../services/bookQueryService.js';
import {
  deleteStoredAsset,
  uploadCoverImage,
  uploadEditionPdf,
} from '../services/storageService.js';

async function generateUniqueSlug(title, excludeId = null) {
  const base = slugify(title, { lower: true, strict: true }) || 'book';
  let candidate = base;
  let suffix = 1;
  while (true) {
    const { rows } = excludeId
      ? await query('SELECT id FROM books WHERE slug = $1 AND id <> $2 LIMIT 1', [
          candidate,
          excludeId,
        ])
      : await query('SELECT id FROM books WHERE slug = $1 LIMIT 1', [candidate]);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

function parseBoolean(val, defaultValue = false) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return defaultValue;
}

export async function listAdminBooks(req, res, next) {
  try {
    const {
      search = '',
      status = '',
      category = '',
      language = '',
      page = '1',
      limit = '20',
    } = req.query;

    const conditions = [];
    const params = [];

    if (status && ['draft', 'published', 'unpublished'].includes(status)) {
      params.push(status);
      conditions.push(`b.status = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`b.category = $${params.length}`);
    }
    if (language && ['English', 'Tamil'].includes(language)) {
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

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM books b ${whereClause}`,
      params
    );
    const total = Number(countRes.rows[0]?.total || 0);

    const listParams = [...params, limitNum, offset];
    const { rows } = await query(
      `SELECT b.* FROM books b ${whereClause}
       ORDER BY b.created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    const books = await attachEditionsToBooks(rows, true);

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

export async function createBook(req, res, next) {
  const uploadedCleanup = [];
  try {
    const {
      title,
      author,
      description,
      category,
      publicationDate,
      status = 'draft',
      featured = false,
    } = req.body;

    const files = req.files || {};
    let coverImage = { url: '', publicId: '' };
    const editionsToInsert = [];

    if (files.coverImage?.[0]) {
      coverImage = await uploadCoverImage(files.coverImage[0]);
      uploadedCleanup.push({ publicId: coverImage.publicId, resourceType: 'image' });
    }

    if (files.englishPdf?.[0]) {
      const engEdition = await uploadEditionPdf(files.englishPdf[0], 'English');
      editionsToInsert.push(engEdition);
      uploadedCleanup.push({ publicId: engEdition.publicId, resourceType: 'raw' });
    }

    if (files.tamilPdf?.[0]) {
      const tamEdition = await uploadEditionPdf(files.tamilPdf[0], 'Tamil');
      editionsToInsert.push(tamEdition);
      uploadedCleanup.push({ publicId: tamEdition.publicId, resourceType: 'raw' });
    }

    const slug = await generateUniqueSlug(title);
    const pubDate = publicationDate ? new Date(publicationDate) : new Date();

    const { rows } = await query(
      `INSERT INTO books
        (title, slug, author, description, category, cover_image_url, cover_image_public_id, publication_date, status, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        title.trim(),
        slug,
        author.trim(),
        description.trim(),
        category.trim(),
        coverImage.url,
        coverImage.publicId,
        pubDate,
        status,
        parseBoolean(featured, false),
      ]
    );

    const createdBookRow = rows[0];

    for (const ed of editionsToInsert) {
      await query(
        `INSERT INTO book_editions
          (book_id, language, file_url, public_id, file_size, file_format, original_name, uploaded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          createdBookRow.id,
          ed.language,
          ed.fileUrl,
          ed.publicId,
          ed.fileSize,
          ed.fileFormat,
          ed.originalName,
          ed.uploadedAt,
        ]
      );
    }

    const book = await getBookWithEditionsById(createdBookRow.id, true);

    return res.status(201).json({
      success: true,
      message: 'Book created successfully.',
      book,
    });
  } catch (error) {
    for (const asset of uploadedCleanup) {
      await deleteStoredAsset(asset.publicId, asset.resourceType);
    }
    return next(error);
  }
}

export async function updateBook(req, res, next) {
  let newCover = null;
  const uploadedEditions = [];
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const found = await query('SELECT * FROM books WHERE id = $1 LIMIT 1', [
      req.params.id,
    ]);
    const current = found.rows[0];
    if (!current) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const { title, author, description, category, publicationDate, status, featured } =
      req.body;

    const nextTitle = title !== undefined ? title.trim() : current.title;
    const nextSlug =
      title !== undefined && nextTitle !== current.title
        ? await generateUniqueSlug(nextTitle, current.id)
        : current.slug;
    const nextAuthor = author !== undefined ? author.trim() : current.author;
    const nextDesc =
      description !== undefined ? description.trim() : current.description;
    const nextCategory = category !== undefined ? category.trim() : current.category;
    const nextPubDate =
      publicationDate !== undefined && publicationDate !== ''
        ? new Date(publicationDate)
        : current.publication_date;
    const nextStatus = status !== undefined ? status : current.status;
    const nextFeatured =
      featured !== undefined
        ? parseBoolean(featured, current.featured)
        : current.featured;

    let nextCoverUrl = current.cover_image_url;
    let nextCoverPublicId = current.cover_image_public_id;
    const oldCoverPublicId = current.cover_image_public_id;

    const files = req.files || {};
    if (files.coverImage?.[0]) {
      newCover = await uploadCoverImage(files.coverImage[0]);
      nextCoverUrl = newCover.url;
      nextCoverPublicId = newCover.publicId;
    }

    await query(
      `UPDATE books
       SET title = $2, slug = $3, author = $4, description = $5, category = $6,
           cover_image_url = $7, cover_image_public_id = $8,
           publication_date = $9, status = $10, featured = $11, updated_at = NOW()
       WHERE id = $1`,
      [
        current.id,
        nextTitle,
        nextSlug,
        nextAuthor,
        nextDesc,
        nextCategory,
        nextCoverUrl,
        nextCoverPublicId,
        nextPubDate,
        nextStatus,
        nextFeatured,
      ]
    );

    const replacedOldEditions = [];
    for (const [field, lang] of [
      ['englishPdf', 'English'],
      ['tamilPdf', 'Tamil'],
    ]) {
      if (files[field]?.[0]) {
        const uploaded = await uploadEditionPdf(files[field][0], lang);
        uploadedEditions.push(uploaded.publicId);

        const existingEd = await query(
          'SELECT public_id FROM book_editions WHERE book_id = $1 AND language = $2 LIMIT 1',
          [current.id, lang]
        );
        if (existingEd.rows[0]?.public_id) {
          replacedOldEditions.push(existingEd.rows[0].public_id);
        }

        await query(
          `INSERT INTO book_editions
            (book_id, language, file_url, public_id, file_size, file_format, original_name, uploaded_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (book_id, language)
           DO UPDATE SET
             file_url = EXCLUDED.file_url,
             public_id = EXCLUDED.public_id,
             file_size = EXCLUDED.file_size,
             file_format = EXCLUDED.file_format,
             original_name = EXCLUDED.original_name,
             uploaded_at = EXCLUDED.uploaded_at`,
          [
            current.id,
            lang,
            uploaded.fileUrl,
            uploaded.publicId,
            uploaded.fileSize,
            uploaded.fileFormat,
            uploaded.originalName,
            uploaded.uploadedAt,
          ]
        );
      }
    }

    if (newCover && oldCoverPublicId) {
      await deleteStoredAsset(oldCoverPublicId, 'image');
    }
    for (const oldPubId of replacedOldEditions) {
      await deleteStoredAsset(oldPubId, 'raw');
    }

    const book = await getBookWithEditionsById(current.id, true);

    return res.json({
      success: true,
      message: 'Book updated successfully.',
      book,
    });
  } catch (error) {
    if (newCover?.publicId) {
      await deleteStoredAsset(newCover.publicId, 'image');
    }
    for (const pubId of uploadedEditions) {
      await deleteStoredAsset(pubId, 'raw');
    }
    return next(error);
  }
}

export async function updateBookStatus(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    const { status } = req.body;
    if (!['draft', 'published', 'unpublished'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be draft, published, or unpublished.',
      });
    }

    const { rows } = await query(
      `UPDATE books SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING id`,
      [req.params.id, status]
    );
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const book = await getBookWithEditionsById(req.params.id, true);
    return res.json({
      success: true,
      message: `Book status changed to ${status}.`,
      book,
    });
  } catch (error) {
    return next(error);
  }
}

export async function upsertBookEdition(req, res, next) {
  let uploadedEdition = null;
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    const language = req.body.language?.trim();
    if (!['English', 'Tamil'].includes(language)) {
      return res.status(400).json({
        success: false,
        message: 'Language must be either English or Tamil.',
      });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a PDF file to upload.',
      });
    }

    const bookCheck = await query('SELECT id FROM books WHERE id = $1 LIMIT 1', [
      req.params.id,
    ]);
    if (!bookCheck.rows[0]) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    uploadedEdition = await uploadEditionPdf(req.file, language);

    const existingEd = await query(
      'SELECT public_id FROM book_editions WHERE book_id = $1 AND language = $2 LIMIT 1',
      [req.params.id, language]
    );
    const oldPublicId = existingEd.rows[0]?.public_id || '';

    await query(
      `INSERT INTO book_editions
        (book_id, language, file_url, public_id, file_size, file_format, original_name, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (book_id, language)
       DO UPDATE SET
         file_url = EXCLUDED.file_url,
         public_id = EXCLUDED.public_id,
         file_size = EXCLUDED.file_size,
         file_format = EXCLUDED.file_format,
         original_name = EXCLUDED.original_name,
         uploaded_at = EXCLUDED.uploaded_at`,
      [
        req.params.id,
        language,
        uploadedEdition.fileUrl,
        uploadedEdition.publicId,
        uploadedEdition.fileSize,
        uploadedEdition.fileFormat,
        uploadedEdition.originalName,
        uploadedEdition.uploadedAt,
      ]
    );

    if (oldPublicId) {
      await deleteStoredAsset(oldPublicId, 'raw');
    }

    const book = await getBookWithEditionsById(req.params.id, true);

    return res.json({
      success: true,
      message: `${language} PDF edition ${oldPublicId ? 'replaced' : 'uploaded'} successfully.`,
      book,
    });
  } catch (error) {
    if (uploadedEdition?.publicId) {
      await deleteStoredAsset(uploadedEdition.publicId, 'raw');
    }
    return next(error);
  }
}

export async function removeBookEdition(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    const rawLang = (req.params.language || '').trim().toLowerCase();
    const language =
      rawLang === 'english' ? 'English' : rawLang === 'tamil' ? 'Tamil' : '';

    if (!language) {
      return res.status(400).json({
        success: false,
        message: 'Invalid edition language. Use English or Tamil.',
      });
    }

    const bookCheck = await query('SELECT id FROM books WHERE id = $1 LIMIT 1', [
      req.params.id,
    ]);
    if (!bookCheck.rows[0]) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const deleted = await query(
      'DELETE FROM book_editions WHERE book_id = $1 AND language = $2 RETURNING public_id',
      [req.params.id, language]
    );

    if (!deleted.rows[0]) {
      return res.status(404).json({
        success: false,
        message: `${language} edition does not exist for this book.`,
      });
    }

    if (deleted.rows[0].public_id) {
      await deleteStoredAsset(deleted.rows[0].public_id, 'raw');
    }

    const book = await getBookWithEditionsById(req.params.id, true);

    return res.json({
      success: true,
      message: `${language} PDF edition removed without affecting other editions.`,
      book,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteBook(req, res, next) {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const bookRes = await query(
      'SELECT id, cover_image_public_id FROM books WHERE id = $1 LIMIT 1',
      [req.params.id]
    );
    const bookRow = bookRes.rows[0];
    if (!bookRow) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const edRes = await query(
      'SELECT public_id FROM book_editions WHERE book_id = $1',
      [bookRow.id]
    );
    const editionPublicIds = edRes.rows.map((r) => r.public_id).filter(Boolean);

    // CASCADE foreign keys cleanly remove book_editions, reviews, likes, downloads
    await query('DELETE FROM books WHERE id = $1', [bookRow.id]);

    if (bookRow.cover_image_public_id) {
      await deleteStoredAsset(bookRow.cover_image_public_id, 'image');
    }
    for (const pubId of editionPublicIds) {
      await deleteStoredAsset(pubId, 'raw');
    }

    return res.json({
      success: true,
      message: 'Book and all associated files deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}
