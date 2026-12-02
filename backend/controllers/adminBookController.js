import slugify from 'slugify';
import { isValidUuid } from '../config/db.js';
import {
  Book,
  Download,
  LaunchCeremony,
  Like,
  Review,
} from '../models/index.js';
import {
  attachEditionsToBooks,
  getBookWithEditionsById,
} from '../services/bookQueryService.js';
import {
  deleteStoredAsset,
  uploadCoverImage,
  uploadEditionPdf,
} from '../services/storageService.js';
import { caseInsensitiveContainsRegex } from '../utils/regex.js';

async function generateUniqueSlug(title, excludeId = null) {
  const base = slugify(title, { lower: true, strict: true }) || 'book';
  let candidate = base;
  let suffix = 1;
  while (true) {
    const filter = excludeId
      ? { slug: candidate, _id: { $ne: excludeId } }
      : { slug: candidate };
    const existing = await Book.findOne(filter).select('_id').lean();
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

function parseBoolean(val, defaultValue = false) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return defaultValue;
}

function mergeEdition(editions = [], newEdition) {
  const filtered = (editions || []).filter((e) => e.language !== newEdition.language);
  filtered.push(newEdition);
  return filtered;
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

    const filter = {};
    if (status && ['draft', 'published', 'unpublished'].includes(status)) {
      filter.status = status;
    }
    if (category) {
      filter.category = category;
    }
    if (language && ['English', 'Tamil'].includes(language)) {
      filter['editions.language'] = language;
    }
    if (search.trim()) {
      const rx = caseInsensitiveContainsRegex(search);
      filter.$or = [{ title: rx }, { author: rx }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const [total, docs] = await Promise.all([
      Book.countDocuments(filter),
      Book.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limitNum)
        .lean(),
    ]);

    const books = await attachEditionsToBooks(docs, true);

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

    const created = await Book.create({
      title: title.trim(),
      slug,
      author: author.trim(),
      description: description.trim(),
      category: category.trim(),
      coverImage,
      editions: editionsToInsert,
      publicationDate: pubDate,
      status,
      featured: parseBoolean(featured, false),
    });

    const book = await getBookWithEditionsById(created._id, true);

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

    const current = await Book.findById(req.params.id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const { title, author, description, category, publicationDate, status, featured } =
      req.body;

    const nextTitle = title !== undefined ? title.trim() : current.title;
    const nextSlug =
      title !== undefined && nextTitle !== current.title
        ? await generateUniqueSlug(nextTitle, current._id)
        : current.slug;
    const nextAuthor = author !== undefined ? author.trim() : current.author;
    const nextDesc =
      description !== undefined ? description.trim() : current.description;
    const nextCategory = category !== undefined ? category.trim() : current.category;
    const nextPubDate =
      publicationDate !== undefined && publicationDate !== ''
        ? new Date(publicationDate)
        : current.publicationDate;
    const nextStatus = status !== undefined ? status : current.status;
    const nextFeatured =
      featured !== undefined
        ? parseBoolean(featured, current.featured)
        : current.featured;

    let nextCover = {
      url: current.coverImage?.url || '',
      publicId: current.coverImage?.publicId || '',
    };
    const oldCoverPublicId = nextCover.publicId;

    const files = req.files || {};
    if (files.coverImage?.[0]) {
      newCover = await uploadCoverImage(files.coverImage[0]);
      nextCover = { url: newCover.url, publicId: newCover.publicId };
    }

    let nextEditions = [...(current.editions || [])];
    const replacedOldEditions = [];

    for (const [field, lang] of [
      ['englishPdf', 'English'],
      ['tamilPdf', 'Tamil'],
    ]) {
      if (files[field]?.[0]) {
        const uploaded = await uploadEditionPdf(files[field][0], lang);
        uploadedEditions.push(uploaded.publicId);

        const existingEd = nextEditions.find((e) => e.language === lang);
        if (existingEd?.publicId) {
          replacedOldEditions.push(existingEd.publicId);
        }
        nextEditions = mergeEdition(nextEditions, uploaded);
      }
    }

    await Book.findByIdAndUpdate(current._id, {
      $set: {
        title: nextTitle,
        slug: nextSlug,
        author: nextAuthor,
        description: nextDesc,
        category: nextCategory,
        coverImage: nextCover,
        editions: nextEditions,
        publicationDate: nextPubDate,
        status: nextStatus,
        featured: nextFeatured,
      },
    });

    if (newCover && oldCoverPublicId) {
      await deleteStoredAsset(oldCoverPublicId, 'image');
    }
    for (const oldPubId of replacedOldEditions) {
      await deleteStoredAsset(oldPubId, 'raw');
    }

    const book = await getBookWithEditionsById(current._id, true);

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

    const updated = await Book.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!updated) {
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

    const current = await Book.findById(req.params.id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    uploadedEdition = await uploadEditionPdf(req.file, language);

    const existingEd = (current.editions || []).find((e) => e.language === language);
    const oldPublicId = existingEd?.publicId || '';
    const nextEditions = mergeEdition(current.editions, uploadedEdition);

    await Book.findByIdAndUpdate(current._id, {
      $set: { editions: nextEditions },
    });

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

    const current = await Book.findById(req.params.id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const existingEd = (current.editions || []).find((e) => e.language === language);
    if (!existingEd) {
      return res.status(404).json({
        success: false,
        message: `${language} edition does not exist for this book.`,
      });
    }

    const nextEditions = (current.editions || []).filter((e) => e.language !== language);
    await Book.findByIdAndUpdate(current._id, {
      $set: { editions: nextEditions },
    });

    if (existingEd.publicId) {
      await deleteStoredAsset(existingEd.publicId, 'raw');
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

    const bookDoc = await Book.findById(req.params.id).lean();
    if (!bookDoc) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const editionPublicIds = (bookDoc.editions || [])
      .map((e) => e.publicId)
      .filter(Boolean);

    await Promise.all([
      Book.findByIdAndDelete(bookDoc._id),
      Review.deleteMany({ bookId: bookDoc._id }),
      Like.deleteMany({ bookId: bookDoc._id }),
      Download.deleteMany({ bookId: bookDoc._id }),
      LaunchCeremony.updateMany({ bookId: bookDoc._id }, { $set: { bookId: null } }),
    ]);

    if (bookDoc.coverImage?.publicId) {
      await deleteStoredAsset(bookDoc.coverImage.publicId, 'image');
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
