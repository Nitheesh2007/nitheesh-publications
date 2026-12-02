import { Book, Like, Review } from '../models/index.js';

export async function recalculateBookRating(bookId) {
  const visibleReviews = await Review.find({ bookId, status: 'visible' })
    .select('rating')
    .lean();

  const count = visibleReviews.length;
  const avgRaw =
    count > 0
      ? visibleReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count
      : 0;
  const averageRating = count > 0 ? Math.round(avgRaw * 10) / 10 : 0;

  await Book.findByIdAndUpdate(bookId, {
    $set: { averageRating, reviewCount: count },
  });

  return { averageRating, reviewCount: count };
}

export async function recalculateBookLikes(bookId) {
  const count = await Like.countDocuments({ bookId });
  await Book.findByIdAndUpdate(bookId, { $set: { likeCount: count } });
  return count;
}
