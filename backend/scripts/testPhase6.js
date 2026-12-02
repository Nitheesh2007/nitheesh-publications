import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { Book, Download, Enquiry, Review, User } from '../models/index.js';
import { setupTestMongo } from './testDbHelper.js';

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
  console.log('--- Phase 6 Admin Management & Analytics Verification (MongoDB Atlas) ---');
  const db = await setupTestMongo();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const adminPass = 'Admin@Phase6!';
    await User.create({
      name: 'Nitheesh Yuvaraj',
      username: 'admin',
      email: 'nitheeshyuvaraj07@gmail.com',
      passwordHash: await bcrypt.hash(adminPass, 10),
      role: 'admin',
    });

    const readerDoc = await User.create({
      name: 'Divya Subramanian',
      mobile: '9876543219',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      passwordHash: await bcrypt.hash('Reader@123!', 10),
      role: 'reader',
    });
    const readerId = readerDoc._id;

    const bookDoc = await Book.create({
      title: 'Tamil Classics',
      slug: 'tamil-classics',
      author: 'Nitheesh Yuvaraj',
      description: 'Literature guide.',
      category: 'Tamil Literature',
      status: 'published',
      downloadCount: 12,
      averageRating: 5,
      reviewCount: 1,
    });
    const bookId = bookDoc._id;

    await Download.create({
      bookId,
      readerId,
      language: 'Tamil',
    });

    const revDoc = await Review.create({
      bookId,
      readerId,
      rating: 5,
      reviewText: 'Wonderful Tamil literary collection!',
      status: 'visible',
    });
    const reviewId = revDoc._id;

    const enqDoc = await Enquiry.create({
      name: 'Karthik',
      mobile: '9840123456',
      email: 'karthik@example.com',
      subject: 'Publishing enquiry',
      message: 'Would like to discuss a new manuscript.',
      status: 'pending',
    });
    const enquiryId = enqDoc._id;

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
    const bookCheck = await Book.findById(bookId).select('reviewCount averageRating').lean();
    assert.equal(Number(bookCheck.reviewCount), 0);
    assert.equal(Number(bookCheck.averageRating), 0);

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
