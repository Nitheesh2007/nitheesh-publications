import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  Maximize2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const DEFAULT_POSTER_URL = '/uploads/promo/inauguration-poster.png?v=2';
const DEFAULT_VIDEO_URL = '/uploads/promo/inauguration-promo.mp4?v=2';
const DEFAULT_POSTER_DOWNLOAD_URL = '/api/admin/ceremony/promo/poster/download';
const DEFAULT_VIDEO_DOWNLOAD_URL = '/api/admin/ceremony/promo/video/download';

/**
 * Displays the AI-crafted Grand First Book Launching Inauguration Promo Poster
 * and Voice-Narrated Promo Video across Public Ceremony, Admin Login, and Admin Ceremony pages.
 */
export default function PromoShowcase({
  promo = {},
  showAdminDownloads = false,
  compact = false,
  darkSurface = false,
  className = '',
}) {
  const { t } = useLanguage();
  const [zoomPoster, setZoomPoster] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState('');
  const [downloadStatus, setDownloadStatus] = useState(null);

  const posterUrl = promo?.posterUrl || DEFAULT_POSTER_URL;
  const videoUrl = promo?.videoUrl || DEFAULT_VIDEO_URL;
  const posterDownloadUrl = promo?.posterDownloadUrl || DEFAULT_POSTER_DOWNLOAD_URL;
  const videoDownloadUrl = promo?.videoDownloadUrl || DEFAULT_VIDEO_DOWNLOAD_URL;

  const triggerAdminDownload = async (url, filename, key) => {
    try {
      setDownloadingKey(key);
      setDownloadStatus(null);
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Download failed (${response.status})`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setDownloadStatus({
        type: 'success',
        text: key === 'poster' ? 'Inauguration poster downloaded.' : 'Inauguration promo video downloaded.',
      });
    } catch (err) {
      setDownloadStatus({
        type: 'error',
        text: err?.message || 'Unable to download promo file.',
      });
    } finally {
      setDownloadingKey('');
    }
  };

  const containerCls = darkSurface
    ? 'rounded-2xl border border-gold-400/35 bg-navy-900/75 p-4 sm:p-6 text-white shadow-xl backdrop-blur-sm'
    : 'rounded-2xl border border-navy-900/12 bg-white p-4 sm:p-6 text-navy-900 shadow-lg dark:border-gold-400/25';

  const mediaCardCls = darkSurface
    ? 'rounded-xl border border-gold-400/30 bg-navy-950/90 p-3'
    : 'rounded-xl border border-navy-900/10 bg-ivory p-3 dark:border-gold-400/20';

  const headingCls = darkSurface ? 'text-white' : 'text-navy-900';
  const mutedCls = darkSurface ? 'text-white/80' : 'text-navy-800/75';
  const eyebrowCls = darkSurface ? 'text-gold-400' : 'text-gold-600';

  return (
    <div className={`${containerCls} ${className}`}>
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gold-500/25 pb-3.5">
        <div>
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] ${eyebrowCls}`}>
            <Sparkles className="h-3.5 w-3.5" />
            {t('ceremony.promoBadge')}
          </span>
          <h3 className={`mt-1 font-serif font-bold ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'} ${headingCls}`}>
            {t('ceremony.promoTitle')}
          </h3>
          <p className={`mt-1 text-xs sm:text-sm leading-relaxed ${mutedCls}`}>
            {t('ceremony.promoSubtitle')}
          </p>
        </div>

        {showAdminDownloads && (
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={downloadingKey === 'poster'}
                onClick={() =>
                  triggerAdminDownload(
                    posterDownloadUrl,
                    'nitheesh-publications-inauguration-poster.png',
                    'poster'
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-gold-500 bg-ivory px-3.5 py-2 text-xs font-bold text-navy-900 shadow-xs transition hover:-translate-y-0.5 hover:bg-gold-100 disabled:opacity-60 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-gold-600" />
                {downloadingKey === 'poster'
                  ? t('ceremony.downloadingMedia')
                  : t('ceremony.downloadPoster')}
              </button>
              <button
                type="button"
                disabled={downloadingKey === 'video'}
                onClick={() =>
                  triggerAdminDownload(
                    videoDownloadUrl,
                    'nitheesh-publications-inauguration-promo.mp4',
                    'video'
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-gold-400 disabled:opacity-60 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingKey === 'video'
                  ? t('ceremony.downloadingMedia')
                  : t('ceremony.downloadVideo')}
              </button>
            </div>
            {downloadStatus && (
              <p
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  downloadStatus.type === 'error' ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {downloadStatus.text}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Responsive Grid: AI Poster + Voice-Narrated Promo Video */}
      <div className={`mt-4 grid gap-4 ${compact ? 'grid-cols-1 sm:grid-cols-12 items-start' : 'grid-cols-1 lg:grid-cols-12 items-stretch'}`}>
        {/* AI Inauguration Poster */}
        <div className={`${compact ? 'sm:col-span-5' : 'lg:col-span-4'} flex flex-col ${mediaCardCls}`}>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${eyebrowCls}`}>
              <ImageIcon className="h-3.5 w-3.5" />
              {t('ceremony.posterLabel')}
            </span>
            <button
              type="button"
              onClick={() => setZoomPoster(true)}
              aria-label="Zoom AI Inauguration Poster"
              className={`inline-flex items-center gap-1 rounded-md border border-gold-500/40 px-2 py-0.5 text-[10px] font-semibold transition hover:bg-gold-500 hover:text-navy-950 cursor-pointer ${headingCls}`}
            >
              <Maximize2 className="h-3 w-3" />
              HD
            </button>
          </div>

          <button
            type="button"
            onClick={() => setZoomPoster(true)}
            className="group relative mx-auto w-full overflow-hidden rounded-lg border border-gold-400/40 bg-navy-950 shadow-md cursor-zoom-in"
          >
            <img
              src={posterUrl}
              alt="Nitheesh Publications Grand First Book Launching Inauguration Promo Poster"
              loading="eager"
              decoding="async"
              className={`mx-auto w-full object-contain transition duration-500 group-hover:scale-[1.02] ${
                compact ? 'max-h-72' : 'max-h-[420px]'
              }`}
            />
          </button>

          <p className={`mt-2 text-center text-[11px] ${mutedCls}`}>
            {t('ceremony.posterHint')}
          </p>
        </div>

        {/* Voice-Narrated Promo Video */}
        <div className={`${compact ? 'sm:col-span-7' : 'lg:col-span-8'} flex flex-col justify-between ${mediaCardCls}`}>
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${eyebrowCls}`}>
                <Film className="h-3.5 w-3.5" />
                {t('ceremony.videoLabel')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500 dark:text-emerald-300">
                <Volume2 className="h-3 w-3" />
                Voiceover Included
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-gold-400/40 bg-navy-950 shadow-lg aspect-video">
              <video
                src={videoUrl}
                poster={posterUrl}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold-500/20 bg-gold-500/5 px-3 py-2 text-xs">
            <span className={`font-semibold ${headingCls}`}>
              Grand First Book Launching Inauguration · Dec 25, 2026
            </span>
          </div>
        </div>
      </div>

      {/* HD Lightbox Modal for Promo Poster */}
      {zoomPoster && (
        <div
          onClick={() => setZoomPoster(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm animate-fade-in"
        >
          <button
            type="button"
            onClick={() => setZoomPoster(false)}
            aria-label="Close HD Poster"
            className="fixed right-5 top-5 rounded-full border border-white/25 bg-navy-950/90 p-2.5 text-white transition hover:border-gold-400 hover:text-gold-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={posterUrl}
            alt="Nitheesh Publications Grand First Book Launching Inauguration HD Poster"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl border-2 border-gold-400/70 bg-navy-950 object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
