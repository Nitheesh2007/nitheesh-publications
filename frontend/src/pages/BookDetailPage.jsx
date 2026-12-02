import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  FileText,
  Heart,
  Lock,
  Star,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { getBookDetail } from '../services/publicService';
import {
  createBookReviewApi,
  deleteReviewApi,
  getBookReviews,
  likeBookApi,
  requestBookDownload,
  resolveBackendDownloadUrl,
  unlikeBookApi,
  updateReviewApi,
} from '../services/readerService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

function formatBytes(bytes = 0) {
  if (!bytes) return 'PDF';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function StarRatingInput({ value, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          className="p-0.5 cursor-pointer"
        >
          <Star
            className={`h-6 w-6 transition ${
              star <= value
                ? 'fill-gold-500 text-gold-500'
                : 'text-navy-900/20 hover:text-gold-400'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function BookDetailPage() {
  const { id } = useParams();
  const { isReader } = useAuth();
  const { t, translateCategory } = useLanguage();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [downloadingLang, setDownloadingLang] = useState('');
  const [liking, setLiking] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPagination, setReviewPagination] = useState({ page: 1, totalPages: 1 });
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [editingReview, setEditingReview] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [zoomCover, setZoomCover] = useState(false);

  const loadBook = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getBookDetail(id);
      setBook(res.book);
    } catch (err) {
      setError(err.response?.data?.message || t('bookDetail.unavailable'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  const loadReviews = useCallback(async (bookId, page = 1) => {
    if (!bookId) return;
    try {
      const res = await getBookReviews(bookId, page);
      setReviews(res.reviews || []);
      setMyReview(res.myReview || null);
      setReviewPagination(res.pagination || { page: 1, totalPages: 1 });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  useEffect(() => {
    if (book?._id) {
      loadReviews(book._id, reviewPage);
    }
  }, [book?._id, reviewPage, loadReviews]);

  async function handleDownload(language) {
    if (!book) return;
    setFeedback({ type: '', message: '' });
    setDownloadingLang(language);
    try {
      const res = await requestBookDownload(book._id, language);
      setBook((prev) =>
        prev ? { ...prev, downloadCount: res.downloadCount } : prev
      );
      setFeedback({
        type: 'success',
        message: `${language === 'Tamil' ? t('books.tamilPdf') : t('books.englishPdf')} — ${t('bookDetail.downloadStarted')}`,
      });
      const url = resolveBackendDownloadUrl(res.downloadPath);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', res.filename || `${book.slug || 'book'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || `Failed to download ${language} edition.`,
      });
    } finally {
      setDownloadingLang('');
    }
  }

  async function handleToggleLike() {
    if (!book || !isReader || liking) return;
    setLiking(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = book.likedByMe
        ? await unlikeBookApi(book._id)
        : await likeBookApi(book._id);
      setBook((prev) =>
        prev
          ? { ...prev, likedByMe: res.liked, likeCount: res.likeCount }
          : prev
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to update like.',
      });
    } finally {
      setLiking(false);
    }
  }

  function startEditMyReview() {
    if (!myReview) return;
    setRating(myReview.rating);
    setReviewText(myReview.reviewText);
    setEditingReview(true);
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!book) return;
    setFeedback({ type: '', message: '' });

    if (reviewText.trim().length < 3) {
      setFeedback({
        type: 'error',
        message: 'Please write at least 3 characters for your review.',
      });
      return;
    }

    setSubmittingReview(true);
    try {
      const res =
        myReview && editingReview
          ? await updateReviewApi(myReview._id, {
              rating,
              reviewText: reviewText.trim(),
            })
          : await createBookReviewApi(book._id, {
              rating,
              reviewText: reviewText.trim(),
            });

      setBook((prev) =>
        prev
          ? {
              ...prev,
              averageRating: res.averageRating,
              reviewCount: res.reviewCount,
            }
          : prev
      );
      setEditingReview(false);
      setReviewText('');
      setRating(5);
      setFeedback({ type: 'success', message: res.message || 'Review saved.' });
      await loadReviews(book._id, 1);
      setReviewPage(1);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to save review.',
      });
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleDeleteMyReview() {
    if (!myReview || !book) return;
    if (!window.confirm(t('bookDetail.confirmDeleteReview'))) return;
    setFeedback({ type: '', message: '' });
    try {
      const res = await deleteReviewApi(myReview._id);
      setBook((prev) =>
        prev
          ? {
              ...prev,
              averageRating: res.averageRating,
              reviewCount: res.reviewCount,
            }
          : prev
      );
      setMyReview(null);
      setEditingReview(false);
      setReviewText('');
      setFeedback({ type: 'success', message: t('bookDetail.reviewDeleted') });
      await loadReviews(book._id, 1);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to delete review.',
      });
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-navy-800/65">
        {t('bookDetail.loading')}
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy-900">
          {t('bookDetail.unavailable')}
        </h1>
        <p className="mt-2 text-sm text-navy-800/75">{error}</p>
        <Link
          to="/books"
          className="mt-5 inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('bookDetail.backToBooks')}
        </Link>
      </div>
    );
  }

  const englishEdition = book.editions?.find((e) => e.language === 'English');
  const tamilEdition = book.editions?.find((e) => e.language === 'Tamil');

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8 animate-fade-in">
      <Link
        to="/books"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-800/75 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('bookDetail.backToBooks')}
      </Link>

      {feedback.message && (
        <div
          className={`flex items-start gap-2.5 rounded-md border p-3.5 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid gap-8 rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm lg:grid-cols-3 lg:p-8">
        <div className="lg:col-span-1">
          <div className="book-spine-shadow relative aspect-[3/4] overflow-hidden rounded-xl border border-navy-900/15 bg-navy-950">
            {book.coverImage?.url ? (
              <button
                type="button"
                onClick={() => setZoomCover(true)}
                aria-label={`View full HD cover of ${book.title}`}
                className="group relative flex h-full w-full items-center justify-center cursor-zoom-in"
              >
                <img
                  src={book.coverImage.url}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                />
                <img
                  src={book.coverImage.url}
                  alt={book.title}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  className="relative z-0 h-full w-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-navy-950/85 px-2.5 py-1 text-[11px] font-semibold text-gold-400 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5" />
                  HD
                </span>
              </button>
            ) : (
              <div className="book-spine-shadow flex h-full w-full flex-col justify-between bg-gradient-to-br from-navy-950 to-navy-800 p-6 text-white">
                <span className="w-fit border border-gold-400/50 px-2.5 py-0.5 text-xs uppercase tracking-widest text-gold-400">
                  {translateCategory(book.category)}
                </span>
                <div>
                  <BookOpen className="mb-3 h-8 w-8 text-gold-400" />
                  <h2 className="font-serif text-2xl font-bold">{book.title}</h2>
                  <p className="mt-2 text-sm text-white/75">
                    {t('books.by')} {book.author}
                  </p>
                </div>
                <span className="text-xs tracking-widest text-gold-400/80">
                  {t('brand.name')}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-navy-900">
                {translateCategory(book.category)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-navy-800/70">
                <Calendar className="h-3.5 w-3.5 text-gold-600" />
                {t('bookDetail.publishedOn')}{' '}
                {new Date(book.publicationDate).toLocaleDateString()}
              </span>
            </div>

            {isReader ? (
              <button
                type="button"
                disabled={liking}
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  book.likedByMe
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-navy-900/20 bg-ivory text-navy-900 hover:border-gold-500'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${book.likedByMe ? 'fill-red-600 text-red-600' : ''}`}
                />
                {book.likedByMe ? t('bookDetail.liked') : t('bookDetail.likeBook')} (
                {book.likeCount || 0})
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-navy-900/20 bg-ivory px-4 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
              >
                <Heart className="h-4 w-4 text-navy-700" />
                {book.likeCount || 0} {t('bookDetail.likesCountLabel')}
              </Link>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-navy-900 sm:text-4xl">
            {book.title}
          </h1>
          <p className="mt-1.5 text-base font-medium text-navy-800/80">
            {t('books.by')} {book.author}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-5 border-y border-navy-900/10 py-3 text-sm text-navy-800/80">
            <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
              <Star className="h-4 w-4 fill-gold-500 text-gold-500" />
              {(book.averageRating || 0).toFixed(1)} ({book.reviewCount || 0}{' '}
              {t('books.reviews')})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-navy-700" />
              {book.likeCount || 0} {t('books.likes')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Download className="h-4 w-4 text-navy-700" />
              {book.downloadCount || 0} {t('books.downloads')}
            </span>
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-navy-800/85 sm:text-base">
            {book.description}
          </p>

          {/* Independent Language Editions */}
          <div className="mt-8 border-t border-navy-900/10 pt-6">
            <h2 className="font-serif text-lg font-bold text-navy-900">
              {t('bookDetail.availableEditions')}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                { lang: 'English', label: t('books.englishPdf'), edition: englishEdition },
                { lang: 'Tamil', label: t('books.tamilPdf'), edition: tamilEdition },
              ].map(({ lang, label, edition }) => (
                <div
                  key={lang}
                  className={`rounded-lg border p-4 ${
                    edition
                      ? 'border-navy-900/20 bg-ivory'
                      : 'border-dashed border-navy-900/15 bg-gray-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-semibold text-navy-900">
                      <FileText className="h-4 w-4 text-gold-600" />
                      {label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        edition
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {edition ? formatBytes(edition.fileSize) : t('bookDetail.notAvailable')}
                    </span>
                  </div>

                  {edition &&
                    (isReader ? (
                      <button
                        type="button"
                        disabled={Boolean(downloadingLang)}
                        onClick={() => handleDownload(lang)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-gold-400" />
                        {downloadingLang === lang
                          ? `${t('bookDetail.preparingDownload')} ${label}...`
                          : `${t('bookDetail.downloadBtn')} ${label}`}
                      </button>
                    ) : (
                      <Link
                        to="/login"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 underline decoration-gold-500"
                      >
                        <Lock className="h-3.5 w-3.5 text-gold-600" />
                        {t('bookDetail.loginToDownload')}
                      </Link>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Ratings & Reviews Section */}
      <section className="rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-900/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              {t('bookDetail.feedbackEyebrow')}
            </p>
            <h2 className="font-serif text-2xl font-bold text-navy-900">
              {t('bookDetail.ratingsReviews')}
            </h2>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-ivory px-4 py-2 border border-navy-900/10">
            <Star className="h-5 w-5 fill-gold-500 text-gold-500" />
            <span className="font-serif text-xl font-bold text-navy-900">
              {(book.averageRating || 0).toFixed(1)}
            </span>
            <span className="text-xs text-navy-800/70">
              / 5 ({book.reviewCount || 0} {t('books.reviews')})
            </span>
          </div>
        </div>

        {isReader ? (
          myReview && !editingReview ? (
            <div className="mt-6 rounded-lg border border-gold-500/40 bg-gold-100/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                  {t('bookDetail.yourReview')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={startEditMyReview}
                    className="inline-flex items-center gap-1 rounded border border-navy-900/20 bg-white px-2.5 py-1 text-xs font-medium text-navy-900 hover:border-gold-500 cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    {t('bookDetail.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteMyReview}
                    className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('bookDetail.delete')}
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= myReview.rating
                        ? 'fill-gold-500 text-gold-500'
                        : 'text-navy-900/20'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm text-navy-900">{myReview.reviewText}</p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitReview}
              className="mt-6 rounded-lg border border-navy-900/10 bg-ivory/70 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold text-navy-900">
                  {editingReview ? t('bookDetail.editYourReview') : t('bookDetail.writeReview')}
                </label>
                <StarRatingInput value={rating} onChange={setRating} />
              </div>
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder={t('bookDetail.reviewPlaceholder')}
                className="w-full rounded-md border border-navy-900/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
                >
                  {submittingReview
                    ? t('bookDetail.saving')
                    : editingReview
                    ? t('bookDetail.updateReview')
                    : t('bookDetail.submitReview')}
                </button>
                {editingReview && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReview(false);
                      setReviewText('');
                    }}
                    className="rounded-md border border-navy-900/20 bg-white px-4 py-2 text-sm font-medium text-navy-800 cursor-pointer"
                  >
                    {t('bookDetail.cancel')}
                  </button>
                )}
              </div>
            </form>
          )
        ) : (
          <div className="mt-6 rounded-lg border border-navy-900/10 bg-ivory p-4 text-sm text-navy-800/80">
            <Link to="/login" className="font-semibold text-navy-900 underline decoration-gold-500">
              {t('bookDetail.loginPromptPrefix')}
            </Link>{' '}
            {t('bookDetail.loginPromptSuffix')}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {reviews.length === 0 ? (
            <p className="text-sm text-navy-800/65">{t('bookDetail.noReviews')}</p>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev._id}
                className="rounded-lg border border-navy-900/10 bg-ivory/40 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-900">
                      {rev.readerId?.name || t('bookDetail.verifiedReader')}
                    </p>
                    <p className="text-xs text-navy-800/60">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= rev.rating
                            ? 'fill-gold-500 text-gold-500'
                            : 'text-navy-900/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-navy-800/85">
                  {rev.reviewText}
                </p>
              </article>
            ))
          )}

          {reviewPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-3">
              <button
                type="button"
                disabled={reviewPage <= 1}
                onClick={() => setReviewPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded border border-navy-900/20 px-3 py-1.5 text-xs font-medium disabled:opacity-45 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t('books.prev')}
              </button>
              <span className="text-xs font-medium">
                {t('books.page')} {reviewPagination.page} {t('books.of')}{' '}
                {reviewPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={reviewPage >= reviewPagination.totalPages}
                onClick={() => setReviewPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded border border-navy-900/20 px-3 py-1.5 text-xs font-medium disabled:opacity-45 cursor-pointer"
              >
                {t('books.next')}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {zoomCover && book.coverImage?.url && (
        <div
          onClick={() => setZoomCover(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in"
        >
          <button
            type="button"
            onClick={() => setZoomCover(false)}
            aria-label="Close HD cover preview"
            className="fixed right-5 top-5 rounded-full border border-white/20 bg-navy-950/90 p-2.5 text-white transition hover:border-gold-400 hover:text-gold-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={book.coverImage.url}
            alt={book.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-xl border border-gold-400/40 bg-navy-950 object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
