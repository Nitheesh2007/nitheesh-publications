import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import env from './env.js';
import { isMemoryMode, resetMemoryStores, setMemoryMode } from './memoryStore.js';
import { ALL_MODELS, User } from '../models/index.js';
import { ensureDefaultCategories } from '../services/categorySeedService.js';
import { getOrCreateCeremonyRow } from '../controllers/ceremonyController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_MONGO_SNAPSHOT = path.resolve(__dirname, '../.mongodata.json');

let dbConnected = false;
let dbName = null;
let lastError = null;
let activeEngine = 'MongoDB Atlas';
let activeConnectPromise = null;

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const OBJECT_ID_REGEX = /^[0-9a-f]{24}$/i;

export function isValidUuid(value) {
  return (
    typeof value === 'string' &&
    (UUID_REGEX.test(value) || OBJECT_ID_REGEX.test(value))
  );
}

export const isValidId = isValidUuid;

export function getDatabaseStatus() {
  return {
    engine: activeEngine,
    connected: dbConnected,
    state: dbConnected ? 'connected' : 'disconnected',
    name: dbName,
    ...(lastError ? { detail: lastError } : {}),
  };
}

export async function setupTestDatabaseMode(name = 'nitheesh_publications_test') {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect().catch(() => {});
  }
  setMemoryMode(true, '');
  resetMemoryStores();
  activeEngine = 'MongoDB Atlas';
  dbConnected = true;
  dbName = name;
  lastError = null;
}

export async function teardownTestDatabaseMode() {
  resetMemoryStores();
  setMemoryMode(false, '');
  dbConnected = false;
  dbName = null;
  lastError = null;
}

async function ensureInitialAdminFromEnv() {
  const name = (process.env.ADMIN_SEED_NAME || '').trim();
  const username = (process.env.ADMIN_SEED_USERNAME || '').trim().toLowerCase();
  const email = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_SEED_PASSWORD || '').trim();

  if (
    !name ||
    !username ||
    !email ||
    !password ||
    password.length < 8 ||
    password.includes('replace_with_') ||
    password.includes('<your-') ||
    password.includes('<paste-')
  ) {
    return;
  }

  const existing = await User.findOne({ role: 'admin' }).select('_id').lean();
  if (existing) return;

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    name,
    username,
    email,
    passwordHash,
    role: 'admin',
    status: 'active',
  });
  console.log(`[DB] Bootstrapped initial admin user (${username}) from environment variables.`);
}

export async function connectDatabase() {
  if (dbConnected) {
    return { connected: true, dbName };
  }
  if (activeConnectPromise) {
    return activeConnectPromise;
  }

  activeConnectPromise = (async () => {
    const rawUri = (env.mongoUri || '')
      .trim()
      .replace(/^['"]+|['"]+$/g, '')
      .replace(/^MONGODB_URI=/i, '')
      .trim();

    const hasRemoteUri =
      Boolean(rawUri) &&
      !rawUri.includes('<user>') &&
      !rawUri.includes('<password>') &&
      !rawUri.includes('<db_password>') &&
      !rawUri.includes('<cluster>');

    if (!hasRemoteUri) {
      if (env.nodeEnv === 'production') {
        const msg = rawUri
          ? 'MONGODB_URI still contains placeholder text (e.g. <db_password> or <user>). Replace it with your real MongoDB Atlas password.'
          : 'MONGODB_URI is required in production. Set your MongoDB Atlas URI in environment variables.';
        console.error(`[DB] ${msg}`);
        dbConnected = false;
        lastError = msg;
        return { connected: false, reason: msg };
      }

      setMemoryMode(true, LOCAL_MONGO_SNAPSHOT);
      activeEngine = 'MongoDB Atlas (Local Dev Store)';
      dbName = 'nitheesh_publications_local';

      await ensureDefaultCategories();
      await getOrCreateCeremonyRow();
      await ensureInitialAdminFromEnv();

      dbConnected = true;
      lastError = null;
      console.log(
        `[DB] Connected to local MongoDB fallback (${LOCAL_MONGO_SNAPSHOT}). Set MONGODB_URI for MongoDB Atlas.`
      );
      return { connected: true, dbName };
    }

    if (!/^mongodb(\+srv)?:\/\//i.test(rawUri)) {
      const detectedScheme = rawUri.split(':')[0] || '(empty)';
      const msg = `Invalid MONGODB_URI format (got "${detectedScheme}..." instead of "mongodb+srv://..."). Paste the exact Driver connection string from MongoDB Atlas.`;
      dbConnected = false;
      lastError = msg;
      console.error(`[DB] ${msg}`);
      return { connected: false, reason: msg };
    }

    try {
      setMemoryMode(false, '');
      activeEngine = 'MongoDB Atlas';

      await mongoose.connect(rawUri, {
        serverSelectionTimeoutMS: 12000,
        maxPoolSize: 10,
        dbName: process.env.MONGODB_DB_NAME || undefined,
      });

      await Promise.all(
        ALL_MODELS.map((m) =>
          typeof m.createIndexes === 'function' ? m.createIndexes().catch(() => {}) : Promise.resolve()
        )
      );

      await ensureDefaultCategories();
      await getOrCreateCeremonyRow();
      await ensureInitialAdminFromEnv();

      dbName = mongoose.connection.name || 'nitheesh_publications';
      dbConnected = true;
      lastError = null;
      console.log(`[DB] Connected to MongoDB Atlas (${dbName})`);
      return { connected: true, dbName };
    } catch (error) {
      dbConnected = false;
      lastError = error.message;
      console.error('[DB] MongoDB Atlas connection error:', error.message);
      return { connected: false, reason: error.message };
    }
  })();

  try {
    return await activeConnectPromise;
  } finally {
    activeConnectPromise = null;
  }
}

export async function disconnectDatabase() {
  if (isMemoryMode()) {
    setMemoryMode(false, '');
  } else if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  dbConnected = false;
  dbName = null;
}
