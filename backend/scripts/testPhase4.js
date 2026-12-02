import assert from 'node:assert/strict';
import { Book, Enquiry, User } from '../models/index.js';
import { ensureDefaultCategories } from '../services/categorySeedService.js';
import { setupTestMongo } from './testDbHelper.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'phase4_test_jwt_secret';

const { default: app } = await import('../server.js');

async function runPhase4Tests() {
  console.log('--- Phase 4 Public Reader Website API Verification (MongoDB Atlas) ---');
  const db = await setupTestMongo();
  await ensureDefaultCategories();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const pubBook = await Book.create({
      title: 'SHE IS HER OWN REVOLUTION',
      slug: 'she-is-her-own-revolution',
      author: 'Nitheesh Yuvaraj',
      description: 'Empowering stories and ideas.',
      category: 'Women Empowerment',
      status: 'published',
      featured: true,
      downloadCount: 25,
      averageRating: 4.8,
      reviewCount: 5,
      editions: [
        {
          language: 'English',
          fileUrl: 'https://private.cloudinary.test/secret-english.pdf',
          publicId: 'secret/english',
          fileSize: 102400,
          fileFormat: 'pdf',
        },
      ],
    });

    const draftBook = await Book.create({
      title: 'Hidden Draft Work',
      slug: 'hidden-draft-work',
      author: 'Author Two',
      description: 'Should not appear publicly.',
      category: 'Education',
      status: 'draft',
      featured: true,
    });
    const draftBookId = draftBook._id;

    await User.create({
      name: 'Reader One',
      mobile: '9876501234',
      district: 'Chennai',
      state: 'Tamil Nadu',
      passwordHash: 'hash',
      role: 'reader',
    });

    const listRes = await fetch(`${baseUrl}/books?language=English&sort=most_downloaded`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.books.length, 1);
    assert.equal(listBody.books[0].title, 'SHE IS HER OWN REVOLUTION');
    assert.equal(listBody.books[0].editions[0].fileUrl, undefined);
    assert.equal(listBody.books[0].editions[0].publicId, undefined);
    console.log('✓ Public book listing filters unpublished books and protects storage URLs.');

    const draftRes = await fetch(`${baseUrl}/books/${draftBookId}`);
    assert.equal(draftRes.status, 404);
    const pubDetailRes = await fetch(`${baseUrl}/books/${pubBook.slug}`);
    assert.equal(pubDetailRes.status, 200);
    console.log('✓ Draft book blocked (404) & published book detail resolved by slug (200).');

    const hbRes = await fetch(`${baseUrl}/public/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: 'visitor-session-12345' }),
    });
    assert.equal(hbRes.status, 200);
    assert.equal((await hbRes.json()).activeVisitors, 1);

    const statsRes = await fetch(`${baseUrl}/public/stats`);
    assert.equal(statsRes.status, 200);
    const statsBody = await statsRes.json();
    assert.equal(statsBody.stats.totalPublishedBooks, 1);
    assert.equal(statsBody.stats.totalRegisteredReaders, 1);
    assert.equal(statsBody.stats.activeVisitors, 1);
    console.log('✓ Active visitor heartbeat and real MongoDB stats verified.');

    const badEnq = await fetch(`${baseUrl}/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', mobile: '123', email: 'bad', subject: 'Hi', message: 'short' }),
    });
    assert.equal(badEnq.status, 400);

    const goodEnq = await fetch(`${baseUrl}/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Arjun Kumar',
        mobile: '9876543211',
        email: 'arjun@example.com',
        subject: 'Bulk college order',
        message: 'We would like to request 50 copies in Tamil and English.',
      }),
    });
    assert.equal(goodEnq.status, 201);
    const enqCount = await Enquiry.countDocuments();
    assert.equal(enqCount, 1);
    console.log('✓ Contact enquiry validation and persistence verified.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.cleanup();
  }
}

runPhase4Tests().catch((err) => {
  console.error('Phase 4 test failed:', err);
  process.exit(1);
});
