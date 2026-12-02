import { query } from '../config/db.js';

export async function recalculateBookRating(bookId) {
  const { rows } = await query(
    `SELECT COALESCE(AVG(rating), 0)::float AS avg_rating, COUNT(*)::int AS count
     FROM reviews
     WHERE book_id = $1 AND status = 'visible'`,
    [bookId]
  );

  const count = Number(rows[0]?.count || 0);
  const avgRaw = Number(rows[0]?.avg_rating || 0);
  const averageRating = count > 0 ? Math.round(avgRaw * 10) / 10 : 0;

  await query(
    `UPDATE books
     SET average_rating = $2, review_count = $3, updated_at = NOW()
     WHERE id = $1`,
    [bookId, averageRating, count]
  );

  return { averageRating, reviewCount: count };
}

export async function recalculateBookLikes(bookId) {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS count FROM likes WHERE book_id = $1',
    [bookId]
  );
  const count = Number(rows[0]?.count || 0);

  await query(
    'UPDATE books SET like_count = $2, updated_at = NOW() WHERE id = $1',
    [bookId, count]
  );

  return count;
}
