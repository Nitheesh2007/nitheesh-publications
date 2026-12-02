import assert from 'node:assert/strict';
import app from '../server.js';
import { getRegisteredCollectionNames } from '../config/memoryStore.js';
import { setupTestMongo } from './testDbHelper.js';

async function runPhase1Tests() {
  console.log('--- Phase 1 Verification (MongoDB Atlas / Mongoose) ---');
  const db = await setupTestMongo();

  const collectionNames = getRegisteredCollectionNames();
  const expectedModels = [
    'User',
    'Category',
    'Book',
    'Review',
    'Like',
    'Download',
    'Enquiry',
    'ActiveSession',
    'LaunchCeremony',
  ];
  for (const name of expectedModels) {
    assert(collectionNames.includes(name), `Missing MongoDB model: ${name}`);
  }
  console.log('✓ All 9 MongoDB models verified.');

  const server = app.listen(0);
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200, 'Health endpoint should return HTTP 200');
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.service, 'NITHEESH PUBLICATIONS API');
    assert.equal(body.database.engine, 'MongoDB Atlas');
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
