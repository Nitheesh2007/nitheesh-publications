import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { setupTestPostgres } from './testDbHelper.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'phase6_test_jwt_secret';

const { default: app } = await import('../server.js');

function extractCookies(setCookieHeaders = []) {
  const map = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      map[pair.slice(0, eqIndex).trim()] = pair.slice(eqIndex + 1).trim();
    }
  }
  return map;
}

function cookieHeader(map) {
  return Object.entries(map)
    .filter(([, val]) => val !== '')
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function runPhase6Tests() {
  console.log('--- Phase 6 Admin Management & Analytics Verification (PostgreSQL) ---');
  const db = await setupTestPostgres();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const adminPass = 'Admin@Phase6!';
    await query(
      `INSERT INTO users (name, username, email, password_hash, role)
       VALUES ($1, 'admin', 'nitheeshyuvaraj07@gmail.com', $2, 'admin')`,
      ['Nitheesh Yuvaraj', await bcrypt.hash(adminPass, 10)]
    );

    const readerRes = await query(
      `INSERT INTO users (name, mobile, district, state, password_hash, role)
       VALUES ('Divya Subramanian', '9876543219', 'Coimbatore', 'Tamil Nadu', $1, 'reader')
       RETURNING id`,
      [await bcrypt.hash('Reader@123!', 10)]
    );
    const readerId = readerRes.rows[0].id;

    const bookRes = await query(
      `INSERT INTO books (title, slug, author, description, category, status, download_count, average_rating, review_count)
       VALUES ('Tamil Classics', 'tamil-classics', 'Nitheesh Yuvaraj', 'Literature guide.', 'Tamil Literature', 'published', 12, 5, 1)
       RETURNING id`
    );
    const bookId = bookRes.rows[0].id;

    await query(
      `INSERT INTO downloads (book_id, reader_id, language) VALUES ($1, $2, 'Tamil')`,
      [bookId, readerId]
    );

    const revRes = await query(
      `INSERT INTO reviews (book_id, reader_id, rating, review_text, status)
       VALUES ($1, $2, 5, 'Wonderful Tamil literary collection!', 'visible') RETURNING id`,
      [bookId, readerId]
    );
    const reviewId = revRes.rows[0].id;

    const enqInsert = await query(
      `INSERT INTO enquiries (name, mobile, email, subject, message, status)
       VALUES ('Karthik', '9840123456', 'karthik@example.com', 'Publishing enquiry', 'Would like to discuss a new manuscript.', 'pending')
       RETURNING id`
    );
    const enquiryId = enqInsert.rows[0].id;

    const loginRes = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin', password: adminPass }),
    });
    assert.equal(loginRes.status, 200);
    const cookies = extractCookies(loginRes.headers.getSetCookie());
    const authHeaders = {
      Cookie: cookieHeader(cookies),
      'X-CSRF-Token': cookies.np_csrf,
    };

    const dashRes = await fetch(`${baseUrl}/admin/dashboard`, { headers: authHeaders });
    assert.equal(dashRes.status, 200);
    const dashBody = await dashRes.json();
    assert.equal(dashBody.overview.totalBooks, 1);
    assert.equal(dashBody.overview.registeredReaders, 1);
    assert.equal(dashBody.overview.totalDownloads, 1);
    assert.equal(dashBody.overview.totalEnquiries, 1);
    assert.equal(dashBody.charts.monthlyDownloads.length, 6);
    console.log('✓ Admin dashboard & statistics aggregations verified.');

    const readersRes = await fetch(
      `${baseUrl}/admin/readers?district=Coimbatore&search=Divya`,
      { headers: authHeaders }
    );
    assert.equal(readersRes.status, 200);
    const readersBody = await readersRes.json();
    assert.equal(readersBody.readers.length, 1);
    assert.equal(readersBody.readers[0].passwordHash, undefined);

    const detailRes = await fetch(`${baseUrl}/admin/readers/${readerId}`, {
      headers: authHeaders,
    });
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.downloads.length, 1);
    assert.equal(detailBody.reviews.length, 1);

    const suspendRes = await fetch(`${baseUrl}/admin/readers/${readerId}/status`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'suspended' }),
    });
    assert.equal((await suspendRes.json()).reader.status, 'suspended');
    console.log('✓ Admin reader search, details, privacy, and suspension verified.');

    const hideRevRes = await fetch(`${baseUrl}/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'hidden' }),
    });
    assert.equal(hideRevRes.status, 200);
    const bookCheck = await query('SELECT review_count, average_rating FROM books WHERE id = $1', [bookId]);
    assert.equal(Number(bookCheck.rows[0].review_count), 0);
    assert.equal(Number(bookCheck.rows[0].average_rating), 0);

    const delRevRes = await fetch(`${baseUrl}/admin/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delRevRes.status, 200);
    console.log('✓ Admin review hide/delete and rating recalculation verified.');

    const enqRes = await fetch(`${baseUrl}/admin/enquiries?status=pending`, {
      headers: authHeaders,
    });
    assert.equal((await enqRes.json()).enquiries.length, 1);

    const resolveRes = await fetch(`${baseUrl}/admin/enquiries/${enquiryId}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.equal((await resolveRes.json()).enquiry.status, 'resolved');

    const delEnqRes = await fetch(`${baseUrl}/admin/enquiries/${enquiryId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delEnqRes.status, 200);
    console.log('✓ Admin enquiry management verified.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.cleanup();
  }
}

runPhase6Tests().catch((err) => {
  console.error('Phase 6 test failed:', err);
  process.exit(1);
});
