import multer from 'multer';

const MAX_COVER_BYTES = 25 * 1024 * 1024; // 25 MB for HD covers & portraits
const MAX_PDF_BYTES = 200 * 1024 * 1024; // 200 MB

const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const PDF_SIGNATURE = Buffer.from('%PDF-');

function isLikelyImage(file) {
  const mime = (file.mimetype || '').toLowerCase();
  const name = (file.originalname || '').toLowerCase();
  return mime.startsWith('image/') || IMAGE_EXTENSIONS.test(name);
}

function isLikelyPdf(file) {
  const mime = (file.mimetype || '').toLowerCase();
  const name = (file.originalname || '').toLowerCase();
  return (
    name.endsWith('.pdf') ||
    mime.includes('pdf') ||
    mime === 'application/octet-stream' ||
    mime === ''
  );
}

function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 4) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isGif = buffer.subarray(0, 3).toString('ascii') === 'GIF';
  const isBmp = buffer.subarray(0, 2).toString('ascii') === 'BM';
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isAvif =
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  return isJpeg || isPng || isWebp || isGif || isBmp || isAvif;
}

function isValidPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false;
  // ISO 32000 allows %PDF- anywhere within the first 1024-4096 bytes (handles BOM/leading headers)
  const head = buffer.subarray(0, Math.min(buffer.length, 4096));
  return head.includes(PDF_SIGNATURE);
}

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 4,
  },
  fileFilter(req, file, cb) {
    if (file.fieldname === 'coverImage' || file.fieldname === 'chiefGuestPhoto') {
      if (!isLikelyImage(file)) {
        const err = new Error('Uploaded photo must be a JPG, PNG, WebP, GIF, or AVIF image.');
        err.statusCode = 400;
        return cb(err);
      }
      return cb(null, true);
    }

    if (
      file.fieldname === 'englishPdf' ||
      file.fieldname === 'tamilPdf' ||
      file.fieldname === 'pdf'
    ) {
      if (!isLikelyPdf(file)) {
        const err = new Error('Book edition file must be a PDF document (.pdf).');
        err.statusCode = 400;
        return cb(err);
      }
      return cb(null, true);
    }

    const err = new Error(`Unexpected upload field: ${file.fieldname}`);
    err.statusCode = 400;
    return cb(err);
  },
});

export function validateUploadedFiles(req, res, next) {
  const filesMap = req.files || (req.file ? { [req.file.fieldname]: [req.file] } : {});

  for (const imageField of ['coverImage', 'chiefGuestPhoto']) {
    const imageFiles = filesMap[imageField] || [];
    for (const file of imageFiles) {
      if (file.size > MAX_COVER_BYTES) {
        return res.status(400).json({
          success: false,
          message: 'Image file must not exceed 25 MB.',
        });
      }
      if (!isValidImageBuffer(file.buffer)) {
        return res.status(400).json({
          success: false,
          message: 'Uploaded file is not a valid image.',
        });
      }
    }
  }

  for (const field of ['englishPdf', 'tamilPdf', 'pdf']) {
    const pdfFiles = filesMap[field] || [];
    for (const file of pdfFiles) {
      if (file.size > MAX_PDF_BYTES) {
        return res.status(400).json({
          success: false,
          message: 'PDF edition file must not exceed 200 MB.',
        });
      }
      if (!isValidPdfBuffer(file.buffer)) {
        return res.status(400).json({
          success: false,
          message: 'Uploaded file is not a valid PDF document (missing %PDF- header).',
        });
      }
    }
  }

  return next();
}

export const uploadBookAssets = memoryUpload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'englishPdf', maxCount: 1 },
  { name: 'tamilPdf', maxCount: 1 },
]);

export const uploadSingleEdition = memoryUpload.single('pdf');
export const uploadCeremonyPhoto = memoryUpload.single('chiefGuestPhoto');

export function handleUploadError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Uploaded file exceeds maximum allowed size (200 MB for PDF, 15 MB for cover).',
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  return next(err);
}
