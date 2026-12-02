import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import env from './env.js';
import { ensureDefaultCategories } from '../services/categorySeedService.js';
import { getOrCreateCeremonyRow } from '../controllers/ceremonyController.js';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let dbConnected = false;
let dbName = null;
let lastError = null;

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function setTestDatabasePool(customPool, name = 'pg_mem_test') {
  pool = customPool;
  dbConnected = Boolean(customPool);
  dbName = customPool ? name : null;
  lastError = null;
}

export function getPool() {
  if (!pool) {
    const err = new Error('PostgreSQL database is not connected.');
    err.statusCode = 503;
    throw err;
  }
  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export function getDatabaseStatus() {
  return {
    engine: 'PostgreSQL',
    connected: dbConnected,
    state: dbConnected ? 'connected' : 'disconnected',
    name: dbName,
    ...(lastError ? { detail: lastError } : {}),
  };
}

export async function initializeSchema(targetPool = getPool()) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  if (typeof targetPool.exec === 'function') {
    await targetPool.exec(sql);
  } else {
    await targetPool.query(sql);
  }
}

function shouldUseSsl(connectionString) {
  if (env.databaseSsl === 'false') return false;
  if (env.databaseSsl === 'true') return { rejectUnauthorized: false };
  if (connectionString.includes('sslmode=disable')) return false;
  if (
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1')
  ) {
    return false;
  }
  return { rejectUnauthorized: false };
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
    password.includes('replace_with_')
  ) {
    return;
  }

  const existing = await query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
  if (existing.rows.length > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await query(
    `INSERT INTO users (name, username, email, password_hash, role, status)
     VALUES ($1, $2, $3, $4, 'admin', 'active')`,
    [name, username, email, passwordHash]
  );
  console.log(`[DB] Bootstrapped initial admin user (${username}) from environment variables.`);
}

export async function connectDatabase() {
  const hasRemoteUri =
    env.databaseUrl &&
    !env.databaseUrl.includes('<user>') &&
    !env.databaseUrl.includes('<password>');

  if (!hasRemoteUri) {
    if (env.nodeEnv === 'production') {
      console.error(
        '[DB] DATABASE_URL (or POSTGRES_URL) is required in production. Set your Neon PostgreSQL URI in environment variables.'
      );
      dbConnected = false;
      return { connected: false, reason: 'DATABASE_URL not configured' };
    }

    try {
      const { PGlite } = await import('@electric-sql/pglite');
      const dataDir = path.resolve(__dirname, '../.pgdata');
      await fs.mkdir(dataDir, { recursive: true });
      const localPg = new PGlite(dataDir);
      await localPg.waitReady;

      pool = localPg;
      dbName = 'nitheesh_publications_local';
      await initializeSchema(pool);
      await ensureDefaultCategories();
      await getOrCreateCeremonyRow();
      await ensureInitialAdminFromEnv();

      dbConnected = true;
      lastError = null;
      console.log(`[DB] Connected to embedded local PostgreSQL (${dataDir})`);
      return { connected: true, dbName };
    } catch (error) {
      dbConnected = false;
      lastError = error.message;
      console.error('[DB] Embedded PostgreSQL startup error:', error.message);
      return { connected: false, reason: error.message };
    }
  }

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      pool = new Pool({
        connectionString: env.databaseUrl,
        ssl: shouldUseSsl(env.databaseUrl),
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });

      const ping = await pool.query('SELECT current_database() AS db');
      dbName = ping.rows[0]?.db || 'postgresql';
      await initializeSchema(pool);
      await ensureDefaultCategories();
      await getOrCreateCeremonyRow();
      await ensureInitialAdminFromEnv();

      dbConnected = true;
      lastError = null;
      console.log(`[DB] Connected to PostgreSQL (${dbName})`);
      return { connected: true, dbName };
    } catch (error) {
      if (pool && typeof pool.end === 'function') {
        await pool.end().catch(() => {});
        pool = null;
      }
      if (attempt === 1) {
        console.warn('[DB] Initial PostgreSQL connection attempt failed (waking serverless DB), retrying...');
        continue;
      }
      dbConnected = false;
      lastError = error.message;
      console.error('[DB] PostgreSQL connection error:', error.message);
      return { connected: false, reason: error.message };
    }
  }
}

export async function disconnectDatabase() {
  if (pool && typeof pool.close === 'function') {
    await pool.close();
  } else if (pool && typeof pool.end === 'function') {
    await pool.end();
  }
  pool = null;
  dbConnected = false;
  dbName = null;
}
