import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LogOut,
  MessageSquare,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { changePasswordApi } from '../services/authService';
import {
  deleteReviewApi,
  getReaderDownloadsApi,
  getReaderLikesApi,
  getReaderReviewsApi,
  unlikeBookApi,
  updateReaderProfileApi,
} from '../services/readerService';
import { INDIAN_STATES, isStrongPassword } from '../utils/validation';

export default function ReaderDashboardPage() {
  const { user, setUser, logout } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('profile');
  const [alert, setAlert] = useState({ type: '', message: '' });

  const TABS = [
    { id: 'profile', label: t('readerDash.tabProfile'), icon: User },
    { id: 'downloads', label: t('readerDash.tabDownloads'), icon: Download },
    { id: 'likes', label: t('readerDash.tabLikes'), icon: Heart },
    { id: 'reviews', label: t('readerDash.tabReviews'), icon: MessageSquare },
    { id: 'password', label: t('readerDash.tabPassword'), icon: KeyRound },
  ];

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    district: user?.district || '',
    state: user?.state || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const [downloads, setDownloads] = useState([]);
  const [likes, setLikes] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingTab, setLoadingTab] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      district: user?.district || '',
      state: user?.state || '',
    });
  }, [user]);

  useEffect(() => {
    setAlert({ type: '', message: '' });
    if (activeTab === 'downloads') {
      setLoadingTab(true);
      getReaderDownloadsApi()
        .then((res) => setDownloads(res.downloads || []))
        .finally(() => setLoadingTab(false));
    } else if (activeTab === 'likes') {
      setLoadingTab(true);
      getReaderLikesApi()
        .then((res) => setLikes(res.likes || []))
        .finally(() => setLoadingTab(false));
    } else if (activeTab === 'reviews') {
      setLoadingTab(true);
      getReaderReviewsApi()
        .then((res) => setReviews(res.reviews || []))
        .finally(() => setLoadingTab(false));
    }
  }, [activeTab]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setAlert({ type: '', message: '' });
    if (profileForm.name.trim().length < 2 || profileForm.district.trim().length < 2 || !profileForm.state) {
      setAlert({ type: 'error', message: 'Name, district, and state are required.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateReaderProfileApi({
        name: profileForm.name.trim(),
        district: profileForm.district.trim(),
        state: profileForm.state,
      });
      setUser(res.user);
      setAlert({ type: 'success', message: res.message || 'Profile updated.' });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    if (!isStrongPassword(pwdForm.newPassword)) {
      setAlert({
        type: 'error',
        message: 'New password must be 8+ characters with uppercase, lowercase, number, and special character.',
      });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setAlert({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setSavingPwd(true);
    try {
      const res = await changePasswordApi(pwdForm);
      setAlert({ type: 'success', message: res.message || 'Password updated.' });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to change password.',
      });
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleUnlike(bookId) {
    try {
      await unlikeBookApi(bookId);
      setLikes((prev) => prev.filter((item) => item.book._id !== bookId));
    } catch {
      // ignore
    }
  }

  async function handleDeleteReview(reviewId) {
    if (!window.confirm(t('bookDetail.confirmDeleteReview'))) return;
    try {
      await deleteReviewApi(reviewId);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6 animate-fade-in">
      <div className="relative overflow-hidden rounded-2xl bg-navy-950 text-white shadow-sm">
        <div className="editorial-grid-bg absolute inset-0 opacity-45" />
        <div className="gold-shimmer-bar relative h-0.5 w-full opacity-85" />
        <div className="relative flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
            {t('readerDash.title')}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            {t('readerDash.welcome')}, {user?.name}
          </h1>
          <p className="mt-1 text-xs text-white/75">
            +91 {user?.mobile} · {user?.district}, {user?.state}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/books"
            className="inline-flex items-center gap-1.5 rounded-md bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-gold-400"
          >
            <BookOpen className="h-4 w-4" />
            {t('readerDash.browseBooks')}
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            {t('nav.logout')}
          </button>
        </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-navy-900/10 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition cursor-pointer ${
                active
                  ? 'bg-navy-900 text-white'
                  : 'bg-white text-navy-800 border border-navy-900/10 hover:border-gold-500'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-gold-400' : 'text-gold-600'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {alert.message && (
        <div
          className={`flex items-start gap-2.5 rounded-md border p-3.5 text-sm ${
            alert.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {alert.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span>{alert.message}</span>
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="font-serif text-xl font-bold text-navy-900">
            {t('readerDash.profileTitle')}
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase text-navy-800">
              {t('auth.fullName')} *
            </label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-navy-800">
                {t('readerDash.mobileReadonly')}
              </label>
              <input
                type="text"
                disabled
                value={`+91 ${user?.mobile || ''}`}
                className="mt-1 w-full rounded-md border border-navy-900/10 bg-gray-100 px-3.5 py-2.5 text-sm text-navy-800/70"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-navy-800">
                {t('readerDash.roleReadonly')}
              </label>
              <input
                type="text"
                disabled
                value={user?.role || 'reader'}
                className="mt-1 w-full rounded-md border border-navy-900/10 bg-gray-100 px-3.5 py-2.5 text-sm capitalize text-navy-800/70"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-navy-800">
                {t('auth.district')} *
              </label>
              <input
                type="text"
                value={profileForm.district}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, district: e.target.value }))
                }
                className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-navy-800">
                {t('auth.state')} *
              </label>
              <select
                value={profileForm.state}
                onChange={(e) => setProfileForm((p) => ({ ...p, state: e.target.value }))}
                className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            {savingProfile ? t('readerDash.saving') : t('readerDash.saveProfile')}
          </button>
        </form>
      )}

      {activeTab === 'downloads' && (
        <div className="rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-navy-900">
            {t('readerDash.downloadsTitle')}
          </h2>
          {loadingTab ? (
            <p className="mt-4 text-sm text-navy-800/65">...</p>
          ) : downloads.length === 0 ? (
            <p className="mt-4 text-sm text-navy-800/65">{t('readerDash.noDownloads')}</p>
          ) : (
            <div className="mt-4 divide-y divide-navy-900/10">
              {downloads.map((dl) => (
                <div
                  key={dl._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <Link
                      to={`/books/${dl.bookId?.slug || dl.bookId?._id}`}
                      className="font-semibold text-navy-900 hover:text-gold-600"
                    >
                      {dl.bookId?.title || 'Book'}
                    </Link>
                    <p className="text-xs text-navy-800/70">
                      {dl.bookId?.author} · {new Date(dl.downloadedAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-navy-900/10 px-3 py-1 text-xs font-semibold text-navy-900">
                    {dl.language === 'Tamil' ? t('books.tamilPdf') : t('books.englishPdf')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'likes' && (
        <div className="rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-navy-900">
            {t('readerDash.likesTitle')}
          </h2>
          {loadingTab ? (
            <p className="mt-4 text-sm text-navy-800/65">...</p>
          ) : likes.length === 0 ? (
            <p className="mt-4 text-sm text-navy-800/65">{t('readerDash.noLikes')}</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {likes.map(({ book }) => (
                <div
                  key={book._id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-navy-900/10 bg-ivory/60 p-4"
                >
                  <div>
                    <Link
                      to={`/books/${book.slug || book._id}`}
                      className="font-serif font-bold text-navy-900 hover:text-gold-600"
                    >
                      {book.title}
                    </Link>
                    <p className="text-xs text-navy-800/70">
                      {t('books.by')} {book.author}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnlike(book._id)}
                    className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Heart className="h-3.5 w-3.5 fill-red-600 text-red-600" />
                    {t('readerDash.unlike')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-navy-900">
            {t('readerDash.reviewsTitle')}
          </h2>
          {loadingTab ? (
            <p className="mt-4 text-sm text-navy-800/65">...</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-sm text-navy-800/65">{t('readerDash.noReviews')}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="rounded-lg border border-navy-900/10 bg-ivory/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/books/${rev.bookId?.slug || rev.bookId?._id}`}
                      className="font-serif font-bold text-navy-900 hover:text-gold-600"
                    >
                      {rev.bookId?.title || 'Book'}
                    </Link>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold">
                        <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                        {rev.rating}/5
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev._id)}
                        className="text-red-600 hover:text-red-800 cursor-pointer"
                        title={t('bookDetail.delete')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-navy-800/85">{rev.reviewText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'password' && (
        <form
          onSubmit={handleChangePassword}
          className="max-w-md rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-navy-900">
              {t('readerDash.pwdTitle')}
            </h2>
            <button
              type="button"
              onClick={() => setShowPwd((s) => !s)}
              className="inline-flex items-center gap-1 text-xs font-medium text-navy-800 cursor-pointer"
            >
              {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPwd ? t('readerDash.hide') : t('readerDash.show')}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-navy-800">
              {t('readerDash.currentPwd')}
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={pwdForm.currentPassword}
              onChange={(e) =>
                setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-navy-800">
              {t('readerDash.newPwd')}
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={pwdForm.newPassword}
              onChange={(e) =>
                setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-navy-800">
              {t('readerDash.confirmNewPwd')}
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={pwdForm.confirmPassword}
              onChange={(e) =>
                setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            {savingPwd ? t('readerDash.updating') : t('readerDash.updatePwd')}
          </button>
        </form>
      )}
    </div>
  );
}
