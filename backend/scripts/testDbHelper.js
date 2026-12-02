import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { DataType, newDb } from 'pg-mem';
import { initializeSchema, setTestDatabasePool } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function setupTestPostgres() {
  const mem = newDb({ autoCreateForeignKeyIndices: true });

  mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.uuid,
    implementation: () => crypto.randomUUID(),
    impure: true,
  });

  mem.public.registerFunction({
    name: 'current_database',
    returns: DataType.text,
    implementation: () => 'nitheesh_publications_test',
  });

  const { Pool } = mem.adapters.createPg();
  const pool = new Pool();
  setTestDatabasePool(pool, 'nitheesh_publications_test');

  const schemaSql = await fs.readFile(
    path.resolve(__dirname, '../config/schema.sql'),
    'utf8'
  );
  await pool.query(schemaSql);

  return {
    pool,
    async cleanup() {
      setTestDatabasePool(null);
    },
  };
}
