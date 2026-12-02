import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, MessageSquare, Search, Star, Trash2 } from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  deleteAdminReview,
  getAdminBooks,
  getAdminReviews,
  updateAdminReviewStatus,
} from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminReviewsPage() {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [bookId, setBookId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, booksRes] = await Promise.all([
        getAdminReviews({ search: search.trim(), bookId, status, limit: 50 }),
        getAdminBooks({ limit: 100 }),
      ]);
      setReviews(revRes.reviews || []);
      setBooks(booksRes.books || []);
    } finally {
      setLoading(false);
    }
  }, [search, bookId, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function toggleVisibility(rev) {
    const next = rev.status === 'visible' ? 'hidden' : 'visible';
    await updateAdminReviewStatus(rev._id, next);
    await loadData();
  }

  async function handleDelete(rev) {
    if (!window.confirm('Permanently delete this review?')) return;
    await deleteAdminReview(rev._id);
    await loadData();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Content Moderation"
        title={t('admin.reviewsTitle')}
        subtitle="Monitor reader feedback, hide inappropriate reviews, and keep ratings accurate"
        icon={MessageSquare}
      />

      <div className="grid items-center gap-3 rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search review text..."
            className="w-full rounded-md border border-navy-900/15 bg-ivory/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>
        <select
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Books</option>
          {books.map((b) => (
            <option key={b._id} value={b._id}>
              {b.title}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Statuses</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-lg bg-white p-8 text-center text-sm text-navy-800/65">
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center text-sm text-navy-800/65">
            No reviews found.
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev._id}
              className="rounded-lg border border-navy-900/10 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-serif font-bold text-navy-900">
                    {rev.bookId?.title || 'Book'}
                  </p>
                  <p className="text-xs text-navy-800/70">
                    By {rev.readerId?.name || 'Reader'} (+91 {rev.readerId?.mobile || '—'}) ·{' '}
                    {new Date(rev.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                    <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                    {rev.rating}/5
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      rev.status === 'visible'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {rev.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleVisibility(rev)}
                    className="inline-flex items-center gap-1 rounded border border-navy-900/15 px-2.5 py-1 text-xs font-medium text-navy-900 hover:border-gold-500 cursor-pointer"
                  >
                    {rev.status === 'visible' ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Show
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rev)}
                    className="rounded p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete review"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm text-navy-800/85">{rev.reviewText}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
