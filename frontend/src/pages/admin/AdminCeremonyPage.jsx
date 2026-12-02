import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  RotateCcw,
  Save,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  CeremonyDateTimePlaque,
  MarqueeLightsRow,
  formatCeremonyDateTime,
} from '../../components/LaunchCeremonySection';
import PromoShowcase from '../../components/PromoShowcase';
import { useLanguage } from '../../context/LanguageContext';
import {
  getAdminCeremony,
  resetCeremonyRibbonApi,
  updateAdminCeremony,
} from '../../services/adminService';

function splitIsoToLocalDateAndTime(isoString) {
  const d = new Date(isoString || '2026-12-25T09:00:00+05:30');
  if (Number.isNaN(d.getTime())) {
    return { date: '2026-12-25', time: '09:00' };
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return { date: `${year}-${month}-${day}`, time: `${hours}:${mins}` };
}

export default function AdminCeremonyPage() {
  const { t, lang } = useLanguage();
  const [ceremony, setCeremony] = useState(null);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingRibbon, setTogglingRibbon] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    eventTitle: 'Grand First Book Launching Inauguration',
    ceremonyNote:
      'We are happy to announce that Mrs. Kirthika Shivkumar is going to launch our first book.',
    chiefGuestName: 'Nitheesh Yuvaraj',
    chiefGuestTitle: 'Ribbon-Cutting & First Book Release',
    launchDate: '2026-12-25',
    launchTime: '09:00',
    bookId: '',
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);

  const syncFromResponse = useCallback((res) => {
    const c = res?.ceremony;
    if (!c) return;
    setCeremony(c);
    const { date, time } = splitIsoToLocalDateAndTime(c.launchDateTime);
    setForm({
      eventTitle: c.eventTitle || 'Grand First Book Launching Inauguration',
      ceremonyNote: c.ceremonyNote || '',
      chiefGuestName: c.chiefGuestName || 'Nitheesh Yuvaraj',
      chiefGuestTitle: c.chiefGuestTitle || '',
      launchDate: date,
      launchTime: time,
      bookId: c.bookId || c.book?._id || '',
    });
    setPhotoFile(null);
    setPhotoPreview(c.chiefGuestPhotoUrl || '');
    setRemovePhoto(false);
  }, []);

  const loadCeremony = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminCeremony();
      setBooks(res.books || []);
      syncFromResponse(res);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load ceremony details.',
      });
    } finally {
      setLoading(false);
    }
  }, [syncFromResponse]);

  useEffect(() => {
    loadCeremony();
  }, [loadCeremony]);

  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
    setRemovePhoto(true);
  }

  function applyDefaultChristmasPreset() {
    setForm((prev) => ({
      ...prev,
      launchDate: '2026-12-25',
      launchTime: '09:00',
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    if (!form.eventTitle.trim() || !form.chiefGuestName.trim()) {
      setAlert({
        type: 'error',
        message: 'Ceremony event title and Launched By name are required.',
      });
      return;
    }

    const combinedLocal = new Date(`${form.launchDate}T${form.launchTime || '09:00'}:00`);
    if (Number.isNaN(combinedLocal.getTime())) {
      setAlert({
        type: 'error',
        message: 'Please choose a valid launch date and time.',
      });
      return;
    }

    const fd = new FormData();
    fd.append('eventTitle', form.eventTitle.trim());
    fd.append('ceremonyNote', form.ceremonyNote.trim());
    fd.append('chiefGuestName', form.chiefGuestName.trim());
    fd.append('chiefGuestTitle', form.chiefGuestTitle.trim());
    fd.append('launchDateTime', combinedLocal.toISOString());
    fd.append('bookId', form.bookId || '');
    if (removePhoto && !photoFile) {
      fd.append('removeChiefGuestPhoto', 'true');
    }
    if (photoFile) {
      fd.append('chiefGuestPhoto', photoFile);
    }

    setSaving(true);
    try {
      const res = await updateAdminCeremony(fd);
      syncFromResponse(res);
      setAlert({
        type: 'success',
        message: res.message || 'Ceremony details saved.',
      });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to save ceremony settings.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetRibbon() {
    setAlert({ type: '', message: '' });
    setTogglingRibbon(true);
    try {
      const res = await resetCeremonyRibbonApi();
      syncFromResponse(res);
      setAlert({
        type: 'success',
        message: res.message || 'Ribbon reset for upcoming launch ceremony.',
      });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to reset ribbon.',
      });
    } finally {
      setTogglingRibbon(false);
    }
  }

  const previewIso = (() => {
    const d = new Date(`${form.launchDate}T${form.launchTime || '09:00'}:00`);
    return Number.isNaN(d.getTime()) ? '2026-12-25T09:00:00+05:30' : d.toISOString();
  })();

  const formattedSchedule = formatCeremonyDateTime(previewIso, lang);
  const selectedBook = books.find((b) => b._id === form.bookId) || ceremony?.book || null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Ceremony Configuration & Promo Downloads"
        title={t('admin.ceremonyTitle')}
        subtitle="Configure the launcher portrait, scheduled launch date & time, book selection, and download official inauguration promo assets."
        icon={SlidersHorizontal}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/launching-ceremony"
              className="btn-shine-effect inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 shadow-sm transition hover:bg-gold-400"
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>{t('admin.navLaunchingCeremony')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {ceremony?.ribbonCut && (
              <button
                type="button"
                disabled={togglingRibbon}
                onClick={handleResetRibbon}
                className="inline-flex items-center gap-2 rounded-lg border border-gold-400/50 bg-navy-900 px-4 py-2 text-xs font-semibold text-gold-400 transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Re-stage Ribbon Ceremony
              </button>
            )}
          </div>
        }
      />

      {/* Ceremony Studio Overview Banner */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-gold-500/60 p-5 sm:p-6 text-white shadow-xl animate-fade-up transition-colors duration-700 ${
          ceremony?.ribbonCut
            ? 'bg-gradient-to-r from-[#061c19] via-[#13294b] to-[#3a0c1b]'
            : 'bg-gradient-to-r from-[#060f22] via-[#260b22] to-[#4b0c1c]'
        }`}
      >
        <div className="gold-shimmer-bar absolute top-0 left-0 right-0 h-1" />
        <MarqueeLightsRow count={20} className="absolute top-2.5 left-0 right-0 z-10" />
        <div className="editorial-grid-bg absolute inset-0 opacity-45" />
        <div className="relative z-10 mt-1 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="animate-aura-pulse flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold-400/65 bg-navy-950/80 text-gold-400 shadow-lg">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-400">
                <Sparkles className="h-3.5 w-3.5" />
                {form.eventTitle || 'Grand First Book Launching Inauguration'}
              </p>
              <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-bold text-white">
                {ceremony?.ribbonCut
                  ? 'First Book Officially Launched & Visible Publicly'
                  : 'Go to Lauching Ceremony to Cut the Ribbon Live'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 bg-navy-950/80 px-3.5 py-1.5 text-xs font-semibold text-gold-400 shadow">
              <Calendar className="h-3.5 w-3.5" />
              {formattedSchedule}
            </span>
            <Link
              to="/admin/launching-ceremony"
              className="inline-flex items-center gap-2 rounded-full border border-gold-400/70 bg-gold-500 px-3.5 py-1.5 text-xs font-bold text-navy-950 shadow transition hover:bg-gold-400"
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Open {t('admin.navLaunchingCeremony')}</span>
            </Link>
          </div>
        </div>
      </div>

      {alert.message && (
        <div
          className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-sm ${
            alert.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {alert.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <span>{alert.message}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-navy-900/10 bg-white p-10 text-center text-sm text-navy-800/70">
          Loading ceremony configuration...
        </div>
      ) : (
        <>
        <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
          {/* Left Column: Chief Guest Photo, Schedule & Book Form */}
          <form
            onSubmit={handleSave}
            className="xl:col-span-6 space-y-6 rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm"
          >
            {/* Launched By Photo Section */}
            <div className="border-b border-navy-900/10 pb-6">
              <h2 className="font-serif text-lg font-bold text-navy-900">
                Launched By — Photo & Identity
              </h2>
              <p className="mt-0.5 text-xs text-navy-800/65">
                Upload a high-resolution portrait photo (HD JPG, PNG, WebP up to 25 MB).
              </p>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-32 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-gold-500 bg-ivory flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Launcher Portrait Preview"
                      loading="eager"
                      decoding="async"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-navy-800/45">
                      <UserCheck className="h-9 w-9" />
                      <span className="mt-1 text-[10px] font-semibold">No Photo</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800 cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-gold-400" />
                    {photoPreview ? 'Change Photo' : 'Add Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>

                  {photoPreview && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cg-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                  >
                    Launched By (Name)
                  </label>
                  <input
                    id="cg-name"
                    type="text"
                    required
                    value={form.chiefGuestName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, chiefGuestName: e.target.value }))
                    }
                    placeholder="Enter full name"
                    className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cg-title"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                  >
                    Designation / Role
                  </label>
                  <input
                    id="cg-title"
                    type="text"
                    value={form.chiefGuestTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, chiefGuestTitle: e.target.value }))
                    }
                    placeholder="e.g., Founder & Publisher"
                    className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Date & Time Changeable Action */}
            <div className="border-b border-navy-900/10 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-bold text-navy-900">
                    Launch Date & Time Schedule
                  </h2>
                  <p className="mt-0.5 text-xs text-navy-800/65">
                    Default is December 25, 2026 at 9:00 AM. Change date & time below anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={applyDefaultChristmasPreset}
                  className="rounded-md border border-gold-500/40 bg-gold-100 px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-gold-500 hover:text-navy-950 cursor-pointer"
                >
                  Set Dec 25, 2026 · 9:00 AM
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="launch-date"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900"
                  >
                    <Calendar className="h-3.5 w-3.5 text-gold-600" />
                    Inaugural Date
                  </label>
                  <input
                    id="launch-date"
                    type="date"
                    required
                    value={form.launchDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, launchDate: e.target.value }))
                    }
                    className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="launch-time"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900"
                  >
                    <Clock className="h-3.5 w-3.5 text-gold-600" />
                    Inaugural Time
                  </label>
                  <input
                    id="launch-time"
                    type="time"
                    required
                    value={form.launchTime}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, launchTime: e.target.value }))
                    }
                    className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Event Details & First Book Selection */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="event-title"
                  className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                >
                  Ceremony Event Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  value={form.eventTitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, eventTitle: e.target.value }))
                  }
                  className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="ceremony-book"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-900"
                >
                  <BookOpen className="h-3.5 w-3.5 text-gold-600" />
                  First Book to Publish by Ribbon Cutting
                </label>
                <select
                  id="ceremony-book"
                  value={form.bookId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, bookId: e.target.value }))
                  }
                  className="mt-1.5 h-10 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                >
                  <option value="">Auto-select earliest / first catalog book</option>
                  {books.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.title} — {b.author} ({b.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ceremony-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                >
                  Invitation / Ceremony Message
                </label>
                <textarea
                  id="ceremony-note"
                  rows={3}
                  value={form.ceremonyNote}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ceremonyNote: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 p-3.5 text-sm text-navy-900 outline-none focus:border-navy-900 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-navy-900/10 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-4 w-4 text-gold-400" />
                {saving ? 'Saving & Updating Poster / Video...' : 'Save Ceremony Settings'}
              </button>
            </div>
          </form>

          {/* Right Column: Live Schedule Preview, Launcher Summary & Quick Link to Lauching Ceremony Stage */}
          <div className="xl:col-span-6 space-y-5">
            <CeremonyDateTimePlaque
              iso={previewIso}
              lang={lang}
              label={t('ceremony.scheduledFor')}
            />

            {/* Launched By Royal Spotlight Summary Card */}
            <div className="relative overflow-hidden rounded-2xl border-2 border-gold-500/45 bg-white p-5 shadow-md">
              <div className="gold-shimmer-bar absolute top-0 left-0 right-0 h-1" />
              <div className="flex items-center gap-4 pt-1">
                <div className="animate-aura-pulse h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-gold-500 bg-navy-900 p-0.5 shadow-lg flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt={form.chiefGuestName}
                      loading="eager"
                      decoding="async"
                      className="h-full w-full rounded-lg object-cover object-top"
                    />
                  ) : (
                    <UserCheck className="h-7 w-7 text-gold-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-950 shadow-xs">
                    <Award className="h-3 w-3" />
                    Launched By
                  </span>
                  <p className="mt-1 font-serif text-lg font-bold text-navy-900 truncate">
                    {form.chiefGuestName || 'Nitheesh Yuvaraj'}
                  </p>
                  {form.chiefGuestTitle && (
                    <p className="text-xs font-medium text-gold-600 truncate">
                      {form.chiefGuestTitle}
                    </p>
                  )}
                  <p className="text-xs text-navy-800/70 truncate">
                    {formattedSchedule}
                  </p>
                </div>
              </div>
            </div>

            {/* Dedicated Stage Launch Card */}
            <div className="rounded-2xl border-2 border-gold-500/45 bg-gradient-to-br from-[#060f22] via-[#13294b] to-[#2e0c18] p-6 text-white shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-navy-950/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold-400">
                    <Scissors className="h-3.5 w-3.5" />
                    Dedicated Stage Module
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-white">
                    {t('admin.navLaunchingCeremony')}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/80">
                    {selectedBook
                      ? `Selected Book: ${selectedBook.title} — Open the Lauching Ceremony module to preview launching person details and cut the silk ribbon.`
                      : 'Open the Lauching Ceremony module to view launching person details and perform the ceremonial scissor-drag ribbon cutting.'}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    ceremony?.ribbonCut
                      ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border border-gold-400/50 bg-gold-500/20 text-gold-400'
                  }`}
                >
                  {ceremony?.ribbonCut ? 'Ribbon Cut · Published' : 'Sealed for Ceremony'}
                </span>
                <Link
                  to="/admin/launching-ceremony"
                  className="btn-shine-effect inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 shadow transition hover:bg-gold-400"
                >
                  <Scissors className="h-3.5 w-3.5" />
                  <span>Open {t('admin.navLaunchingCeremony')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <PromoShowcase promo={ceremony?.promo} showAdminDownloads />
      </>
      )}
    </div>
  );
}
