import assert from 'node:assert/strict';
import app from '../server.js';
import { query } from '../config/db.js';
import { setupTestPostgres } from './testDbHelper.js';

async function runPhase1Tests() {
  console.log('--- Phase 1 Verification (PostgreSQL) ---');
  const db = await setupTestPostgres();

  const tablesRes = await query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`
  );
  const tableNames = tablesRes.rows.map((r) => r.table_name);
  const expectedTables = [
    'users',
    'categories',
    'books',
    'book_editions',
    'reviews',
    'likes',
    'downloads',
    'enquiries',
    'active_sessions',
  ];
  for (const name of expectedTables) {
    assert(tableNames.includes(name), `Missing PostgreSQL table: ${name}`);
  }
  console.log('✓ All 9 PostgreSQL tables verified.');

  const server = app.listen(0);
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200, 'Health endpoint should return HTTP 200');
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.service, 'NITHEESH PUBLICATIONS API');
    assert.equal(body.database.engine, 'PostgreSQL');
    assert.equal(body.database.connected, true);
    console.log('✓ GET /api/health verified:', JSON.stringify(body));

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404, 'Unknown route should return HTTP 404');
    console.log('✓ 404 error middleware verified.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.cleanup();
  }
}

runPhase1Tests().catch((err) => {
  console.error('Phase 1 test failed:', err);
  process.exit(1);
});
