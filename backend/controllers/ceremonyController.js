import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isValidUuid } from '../config/db.js';
import { Book, LaunchCeremony } from '../models/index.js';
import { getBookWithEditionsById } from '../services/bookQueryService.js';
import { generatePromoAssetsForCeremony } from '../services/promoGeneratorService.js';
import {
  deleteStoredAsset,
  LOCAL_UPLOADS_ROOT,
  uploadChiefGuestPhoto,
} from '../services/storageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PROMO_DIR = path.resolve(__dirname, '../uploads/promo');
const PROMO_POSTER_FILE = 'inauguration-poster.png';
const PROMO_VIDEO_FILE = 'inauguration-promo.mp4';

function resolvePromoAssetPath(filename) {
  const configuredPath = path.join(LOCAL_UPLOADS_ROOT, 'promo', filename);
  if (fs.existsSync(configuredPath)) return configuredPath;
  const fallbackPath = path.join(DEFAULT_PROMO_DIR, filename);
  if (fs.existsSync(fallbackPath)) return fallbackPath;
  return null;
}

function getPromoMediaSummary() {
  const posterPath = resolvePromoAssetPath(PROMO_POSTER_FILE);
  const videoPath = resolvePromoAssetPath(PROMO_VIDEO_FILE);
  const posterVer = posterPath ? Math.floor(fs.statSync(posterPath).mtimeMs) : '';
  const videoVer = videoPath ? Math.floor(fs.statSync(videoPath).mtimeMs) : '';
  return {
    posterUrl: posterPath ? `/uploads/promo/${PROMO_POSTER_FILE}?v=${posterVer}` : '',
    videoUrl: videoPath ? `/uploads/promo/${PROMO_VIDEO_FILE}?v=${videoVer}` : '',
    posterDownloadUrl: '/api/admin/ceremony/promo/poster/download',
    videoDownloadUrl: '/api/admin/ceremony/promo/video/download',
  };
}

export async function isCeremonyPendingLaunch() {
  try {
    const doc = await LaunchCeremony.findById(1).select('ribbonCut').lean();
    if (!doc) return false;
    return !Boolean(doc.ribbonCut);
  } catch {
    return false;
  }
}

const UPDATED_CEREMONY_NOTE =
  'We are happy to announce that Mrs. Kirthika Shivkumar is going to launch our first book.';

export async function getOrCreateCeremonyRow() {
  let doc = await LaunchCeremony.findOneAndUpdate(
    { _id: 1 },
    { $setOnInsert: { _id: 1 } },
    { upsert: true, new: true }
  );

  const updates = {};
  const note = doc.ceremonyNote || '';
  if (
    note.startsWith('We are happy to invite you to the ceremonial silk-ribbon') ||
    note.startsWith('Join us for the ceremonial silk ribbon') ||
    note === 'We are happy to announce that Kirthika Shivkumar is going to launch our first book.'
  ) {
    updates.ceremonyNote = UPDATED_CEREMONY_NOTE;
  }

  const trimmedGuest = String(doc.chiefGuestName || '').trim();
  if (trimmedGuest === 'Kirthika Shivkumar' || trimmedGuest === 'Mrs.Kirthika Shivkumar') {
    updates.chiefGuestName = 'Mrs. Kirthika Shivkumar';
  }

  if (Object.keys(updates).length > 0) {
    doc = await LaunchCeremony.findByIdAndUpdate(
      1,
      { $set: updates },
      { new: true }
    );
  }

  return typeof doc.toObject === 'function' ? doc.toObject() : doc;
}

async function resolveCeremonyBook(bookId, includePrivate = false) {
  if (bookId) {
    const selected = await getBookWithEditionsById(bookId, includePrivate);
    if (selected) return selected;
  }

  const publishedFirst = await Book.findOne({ status: 'published' })
    .sort({ publicationDate: 1, createdAt: 1 })
    .select('_id')
    .lean();
  const fallbackDoc =
    publishedFirst ||
    (await Book.findOne({})
      .sort({ publicationDate: 1, createdAt: 1 })
      .select('_id')
      .lean());

  if (!fallbackDoc) return null;
  return getBookWithEditionsById(fallbackDoc._id, includePrivate);
}

function mapCeremonyPayload(row, book) {
  return {
    eventTitle: row.eventTitle,
    ceremonyNote: row.ceremonyNote,
    chiefGuestName: row.chiefGuestName,
    chiefGuestTitle: row.chiefGuestTitle,
    chiefGuestPhotoUrl: row.chiefGuestPhotoUrl || '',
    launchDateTime: row.launchDateTime,
    bookId: row.bookId || book?._id || null,
    ribbonCut: Boolean(row.ribbonCut),
    ribbonCutAt: row.ribbonCutAt || null,
    updatedAt: row.updatedAt,
    book: book || null,
    promo: getPromoMediaSummary(),
  };
}

export async function getPublicCeremony(req, res, next) {
  try {
    const row = await getOrCreateCeremonyRow();
    // Do not expose the inaugural book on the public site until the ribbon is officially cut
    const book = row.ribbonCut ? await resolveCeremonyBook(row.bookId, false) : null;
    return res.json({
      success: true,
      ceremony: mapCeremonyPayload(row, book),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminCeremony(req, res, next) {
  try {
    const row = await getOrCreateCeremonyRow();
    const [book, allBooks] = await Promise.all([
      resolveCeremonyBook(row.bookId, true),
      Book.find({}).sort({ createdAt: 1 }).lean(),
    ]);

    const books = allBooks.map((b) => ({
      _id: b._id,
      title: b.title,
      slug: b.slug,
      author: b.author,
      category: b.category,
      status: b.status,
      featured: Boolean(b.featured),
      coverImage: { url: b.coverImage?.url || '' },
      publicationDate: b.publicationDate,
    }));

    return res.json({
      success: true,
      ceremony: mapCeremonyPayload(row, book),
      books,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminCeremony(req, res, next) {
  let newlyUploadedPhoto = null;
  try {
    const current = await getOrCreateCeremonyRow();
    const {
      eventTitle,
      ceremonyNote,
      chiefGuestName,
      chiefGuestTitle,
      launchDateTime,
      bookId,
      removeChiefGuestPhoto,
    } = req.body;

    const nextEventTitle =
      eventTitle !== undefined && eventTitle.trim()
        ? eventTitle.trim().slice(0, 200)
        : current.eventTitle;
    const nextCeremonyNote =
      ceremonyNote !== undefined
        ? ceremonyNote.trim().slice(0, 1200)
        : current.ceremonyNote;
    const nextGuestName =
      chiefGuestName !== undefined && chiefGuestName.trim()
        ? chiefGuestName.trim().slice(0, 120)
        : current.chiefGuestName;
    const nextGuestTitle =
      chiefGuestTitle !== undefined
        ? chiefGuestTitle.trim().slice(0, 160)
        : current.chiefGuestTitle;

    let nextLaunchDate = current.launchDateTime;
    if (launchDateTime !== undefined && String(launchDateTime).trim() !== '') {
      const parsed = new Date(launchDateTime);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid launch date and time.',
        });
      }
      nextLaunchDate = parsed;
    }

    let nextBookId = current.bookId;
    if (bookId !== undefined) {
      const trimmedBookId = String(bookId).trim();
      if (!trimmedBookId) {
        nextBookId = null;
      } else {
        if (!isValidUuid(trimmedBookId)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid book selection.',
          });
        }
        const check = await Book.findById(trimmedBookId).select('_id').lean();
        if (!check) {
          return res.status(404).json({
            success: false,
            message: 'Selected inaugural book was not found.',
          });
        }
        nextBookId = trimmedBookId;
      }
    }

    let nextPhotoUrl = current.chiefGuestPhotoUrl;
    let nextPhotoPublicId = current.chiefGuestPhotoPublicId;
    const oldPhotoPublicId = current.chiefGuestPhotoPublicId;
    const shouldRemovePhoto =
      String(removeChiefGuestPhoto || '').toLowerCase() === 'true';

    if (req.file) {
      newlyUploadedPhoto = await uploadChiefGuestPhoto(req.file);
      nextPhotoUrl = newlyUploadedPhoto.url;
      nextPhotoPublicId = newlyUploadedPhoto.publicId;
    } else if (shouldRemovePhoto) {
      nextPhotoUrl = '';
      nextPhotoPublicId = '';
    }

    const updatedDoc = await LaunchCeremony.findByIdAndUpdate(
      1,
      {
        $set: {
          eventTitle: nextEventTitle,
          ceremonyNote: nextCeremonyNote,
          chiefGuestName: nextGuestName,
          chiefGuestTitle: nextGuestTitle,
          chiefGuestPhotoUrl: nextPhotoUrl,
          chiefGuestPhotoPublicId: nextPhotoPublicId,
          launchDateTime: nextLaunchDate,
          bookId: nextBookId,
        },
      },
      { new: true }
    );

    if ((newlyUploadedPhoto || shouldRemovePhoto) && oldPhotoPublicId) {
      await deleteStoredAsset(oldPhotoPublicId, 'image');
    }

    const updatedRow =
      typeof updatedDoc.toObject === 'function' ? updatedDoc.toObject() : updatedDoc;

    const [promoGenResult, book] = await Promise.all([
      generatePromoAssetsForCeremony(updatedRow).catch((err) => ({
        regenerated: false,
        error: err?.message,
      })),
      resolveCeremonyBook(updatedRow.bookId, true),
    ]);

    return res.json({
      success: true,
      message: promoGenResult?.regenerated
        ? 'Ceremony details, HD Promo Poster, and Narrated Promo Video updated successfully.'
        : 'Inaugural ceremony details updated successfully.',
      ceremony: mapCeremonyPayload(updatedRow, book),
    });
  } catch (error) {
    if (newlyUploadedPhoto?.publicId) {
      await deleteStoredAsset(newlyUploadedPhoto.publicId, 'image');
    }
    return next(error);
  }
}

export async function cutCeremonyRibbon(req, res, next) {
  try {
    const current = await getOrCreateCeremonyRow();
    const resolvedBook = await resolveCeremonyBook(current.bookId, true);
    const targetBookId = resolvedBook?._id || current.bookId || null;

    if (targetBookId) {
      await Book.findByIdAndUpdate(targetBookId, {
        $set: {
          status: 'published',
          featured: true,
          publicationDate: current.launchDateTime || new Date(),
        },
      });
    }

    const updatedDoc = await LaunchCeremony.findByIdAndUpdate(
      1,
      {
        $set: {
          ribbonCut: true,
          ribbonCutAt: new Date(),
          bookId: current.bookId || targetBookId,
        },
      },
      { new: true }
    );

    const updatedRow =
      typeof updatedDoc.toObject === 'function' ? updatedDoc.toObject() : updatedDoc;
    const book = await resolveCeremonyBook(updatedRow.bookId, true);

    return res.json({
      success: true,
      message: targetBookId
        ? 'Ceremonial ribbon cut! The inaugural first book is now officially published.'
        : 'Ceremonial ribbon cut! Publish or assign a book to feature it in the ceremony.',
      ceremony: mapCeremonyPayload(updatedRow, book),
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetCeremonyRibbon(req, res, next) {
  try {
    const current = await getOrCreateCeremonyRow();
    if (current.bookId) {
      await Book.findByIdAndUpdate(current.bookId, {
        $set: { status: 'draft' },
      });
    }

    const updatedDoc = await LaunchCeremony.findByIdAndUpdate(
      1,
      { $set: { ribbonCut: false, ribbonCutAt: null } },
      { new: true }
    );

    const updatedRow =
      typeof updatedDoc.toObject === 'function' ? updatedDoc.toObject() : updatedDoc;
    const book = await resolveCeremonyBook(updatedRow.bookId, true);

    return res.json({
      success: true,
      message: 'Ceremony ribbon re-staged and book hidden until official launch.',
      ceremony: mapCeremonyPayload(updatedRow, book),
    });
  } catch (error) {
    return next(error);
  }
}

export async function downloadPromoPoster(req, res, next) {
  try {
    const filePath = resolvePromoAssetPath(PROMO_POSTER_FILE);
    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: 'Inauguration promo poster file is not available yet.',
      });
    }
    return res.download(filePath, 'nitheesh-publications-inauguration-poster.png');
  } catch (error) {
    return next(error);
  }
}

export async function downloadPromoVideo(req, res, next) {
  try {
    const filePath = resolvePromoAssetPath(PROMO_VIDEO_FILE);
    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: 'Inauguration promo video file is not available yet.',
      });
    }
    return res.download(filePath, 'nitheesh-publications-inauguration-promo.mp4');
  } catch (error) {
    return next(error);
  }
}
