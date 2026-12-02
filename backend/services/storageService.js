import crypto from 'crypto';
import fs from 'fs';
import fsPromises from 'fs/promises';
import os from 'os';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const LOCAL_UPLOADS_ROOT = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : process.env.VERCEL === '1'
    ? path.join(os.tmpdir(), 'np-uploads')
    : path.resolve(__dirname, '../uploads');

let configured = false;
let customClient = null;

export function setStorageClientForTests(mockClient) {
  customClient = mockClient;
}

function isPlaceholderValue(value = '') {
  const trimmed = String(value || '').trim().toLowerCase();
  return (
    !trimmed ||
    trimmed.includes('your_cloud_name') ||
    trimmed.includes('your_api_key') ||
    trimmed.includes('your_api_secret')
  );
}

export function isCloudinaryConfigured() {
  return (
    !isPlaceholderValue(env.cloudinary.cloudName) &&
    !isPlaceholderValue(env.cloudinary.apiKey) &&
    !isPlaceholderValue(env.cloudinary.apiSecret)
  );
}

function getClient() {
  if (customClient) return customClient;

  if (!isCloudinaryConfigured()) {
    return null;
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName.trim(),
      api_key: env.cloudinary.apiKey.trim(),
      api_secret: env.cloudinary.apiSecret.trim(),
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
}

function assertStorageAvailable() {
  // Always allow local persistent disk fallback when Cloudinary is unset,
  // regardless of NODE_ENV, so book uploads never fail due to missing Cloudinary keys.
  return getClient();
}

function uploadBufferToCloudinary(client, buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      return resolve(result);
    });
    stream.end(buffer);
  });
}

function getSafeImageExt(originalname = '') {
  const ext = path.extname(originalname).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'].includes(ext)) {
    return ext;
  }
  return '.png';
}

async function uploadImageAsset(file, folderName = 'covers') {
  const client = assertStorageAvailable();
  if (client) {
    const result = await uploadBufferToCloudinary(client, file.buffer, {
      folder: `nitheesh_publications/${folderName}`,
      resource_type: 'image',
      transformation: [{ quality: 'auto:best', fetch_format: 'auto' }],
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  const targetDir = path.join(LOCAL_UPLOADS_ROOT, folderName);
  await fsPromises.mkdir(targetDir, { recursive: true });
  const ext = getSafeImageExt(file.originalname);
  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(targetDir, filename);
  await fsPromises.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${folderName}/${filename}`,
    publicId: `local:${folderName}/${filename}`,
  };
}

export async function uploadCoverImage(file) {
  return uploadImageAsset(file, 'covers');
}

export async function uploadChiefGuestPhoto(file) {
  return uploadImageAsset(file, 'ceremony');
}

export async function uploadEditionPdf(file, language) {
  const safeLang = language === 'Tamil' ? 'tamil' : 'english';
  const client = assertStorageAvailable();

  if (client) {
    const result = await uploadBufferToCloudinary(client, file.buffer, {
      folder: `nitheesh_publications/editions/${safeLang}`,
      resource_type: 'raw',
      format: 'pdf',
      use_filename: false,
      unique_filename: true,
    });
    return {
      language,
      fileUrl: result.secure_url,
      publicId: result.public_id,
      fileSize: file.size || file.buffer.length,
      fileFormat: 'pdf',
      originalName: file.originalname || `${safeLang}-edition.pdf`,
      uploadedAt: new Date(),
    };
  }

  const editionsDir = path.join(LOCAL_UPLOADS_ROOT, 'editions', safeLang);
  await fsPromises.mkdir(editionsDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.pdf`;
  const fullPath = path.join(editionsDir, filename);
  await fsPromises.writeFile(fullPath, file.buffer);

  const relativePath = `editions/${safeLang}/${filename}`;
  return {
    language,
    fileUrl: `local://${relativePath}`,
    publicId: `local:${relativePath}`,
    fileSize: file.size || file.buffer.length,
    fileFormat: 'pdf',
    originalName: file.originalname || `${safeLang}-edition.pdf`,
    uploadedAt: new Date(),
  };
}

export async function deleteStoredAsset(publicId, resourceType = 'image') {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const rel = publicId.slice('local:'.length);
    const target = path.resolve(LOCAL_UPLOADS_ROOT, rel);
    if (target.startsWith(LOCAL_UPLOADS_ROOT)) {
      await fsPromises.unlink(target).catch(() => {});
    }
    return;
  }

  const client = getClient();
  if (!client) return;
  try {
    await client.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (error) {
    console.error(`[Storage] Failed to delete ${resourceType} (${publicId}):`, error.message);
  }
}

export async function openPdfReadStream(fileUrl) {
  if (!fileUrl) {
    const err = new Error('Edition file URL is missing.');
    err.statusCode = 404;
    throw err;
  }

  if (fileUrl.startsWith('local://')) {
    const rel = fileUrl.slice('local://'.length);
    const target = path.resolve(LOCAL_UPLOADS_ROOT, rel);
    if (!target.startsWith(LOCAL_UPLOADS_ROOT) || !fs.existsSync(target)) {
      const err = new Error('Stored PDF file could not be found on disk.');
      err.statusCode = 404;
      throw err;
    }
    return fs.createReadStream(target);
  }

  const upstream = await fetch(fileUrl);
  if (!upstream.ok || !upstream.body) {
    const err = new Error('Unable to retrieve PDF file from cloud storage.');
    err.statusCode = 502;
    throw err;
  }
  return Readable.fromWeb(upstream.body);
}
