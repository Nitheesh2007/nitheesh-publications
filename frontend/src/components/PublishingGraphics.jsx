import {
  BookOpen,
  Compass,
  Cpu,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Library,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function OrnamentDivider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-14 sm:w-20 bg-gradient-to-r from-transparent to-gold-500/80" />
      <svg width="32" height="16" viewBox="0 0 32 16" fill="none" className="text-gold-500">
        <path
          d="M16 1L19.5 8L16 15L12.5 8L16 1Z"
          fill="currentColor"
          fillOpacity="0.9"
        />
        <circle cx="5" cy="8" r="1.6" fill="currentColor" fillOpacity="0.65" />
        <circle cx="27" cy="8" r="1.6" fill="currentColor" fillOpacity="0.65" />
        <path d="M9 8H11M21 8H23" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <span className="h-px w-14 sm:w-20 bg-gradient-to-l from-transparent to-gold-500/80" />
    </div>
  );
}

export function PublishingCrestSvg({ className = 'h-12 w-12' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="32" cy="32" r="29" stroke="#d9b64e" strokeOpacity="0.45" strokeDasharray="3 3" />
      <circle cx="32" cy="32" r="23" stroke="#d9b64e" strokeWidth="1.4" strokeOpacity="0.8" />
      {/* Open Book */}
      <path
        d="M15 24C15 22.34 16.34 21 18 21H27C29.76 21 32 23.24 32 26V43C32 41.34 30.66 40 29 40H18C16.34 40 15 38.66 15 37V24Z"
        stroke="#d9b64e"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="#d9b64e"
        fillOpacity="0.12"
      />
      <path
        d="M49 24C49 22.34 47.66 21 46 21H37C34.24 21 32 23.24 32 26V43C32 41.34 33.34 40 35 40H46C47.66 40 49 38.66 49 37V24Z"
        stroke="#d9b64e"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="#d9b64e"
        fillOpacity="0.12"
      />
      {/* Rising Star & Quill */}
      <path d="M32 10L34.2 15.8L32 19L29.8 15.8L32 10Z" fill="#f3d478" />
      <path d="M22 48C26 51 38 51 42 48" stroke="#d9b64e" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function EditorialPageBanner({
  eyebrow,
  title,
  subtitle,
  icon: Icon = BookOpen,
  actions = null,
}) {
  return (
    <div className="animate-fade-up relative overflow-hidden rounded-2xl border border-gold-400/35 bg-gradient-to-br from-[#061021] via-[#0d1f3d] to-[#1e1026] px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
      <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-50" />
      <div
        className="animate-orb-a pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-2xl"
        style={{ background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)' }}
      />
      <div
        className="animate-orb-b pointer-events-none absolute -bottom-16 -left-10 h-52 w-52 rounded-full opacity-30 blur-2xl"
        style={{ background: 'radial-gradient(circle, #3b6fc4 0%, transparent 70%)' }}
      />
      <div className="gold-shimmer-bar absolute inset-x-0 top-0 h-1 opacity-90" />

      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <div className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold-400/45 bg-navy-900/90 text-gold-400 shadow-lg">
            <Icon className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">
              <Sparkles className="h-3.5 w-3.5" />
              {eyebrow}
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-bold text-white sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function getCategoryIcon(name = '') {
  const key = name.toLowerCase();
  if (key.includes('personal')) return Sparkles;
  if (key.includes('education')) return GraduationCap;
  if (key.includes('agriculture')) return Leaf;
  if (key.includes('technology')) return Cpu;
  if (key.includes('social')) return HeartHandshake;
  if (key.includes('women')) return Sun;
  if (key.includes('general')) return Compass;
  if (key.includes('tamil')) return Library;
  return BookOpen;
}

export function HeroBookIllustration() {
  const { t } = useLanguage();
  return (
    <div className="relative mx-auto flex h-[25rem] w-full max-w-[27rem] items-center justify-center select-none">
      {/* Ambient animated radial gold & navy glow */}
      <div
        className="animate-orb-a pointer-events-none absolute inset-0 rounded-full opacity-45 blur-2xl"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(217,182,78,0.5), rgba(30,58,102,0.14) 65%, transparent 75%)',
        }}
      />

      {/* Slowly rotating outer orbital literary compass ring */}
      <svg
        viewBox="0 0 360 360"
        className="animate-spin-ultra-slow pointer-events-none absolute inset-0 h-full w-full text-gold-400/30"
        fill="none"
      >
        <circle cx="180" cy="180" r="160" stroke="currentColor" strokeDasharray="4 6" />
        <circle cx="180" cy="180" r="126" stroke="currentColor" strokeOpacity="0.45" />
        <path d="M180 12 L184 26 L180 30 L176 26 Z" fill="currentColor" fillOpacity="0.85" />
        <path d="M180 348 L184 334 L180 330 L176 334 Z" fill="currentColor" fillOpacity="0.85" />
        <path d="M12 180 L26 176 L30 180 L26 184 Z" fill="currentColor" fillOpacity="0.65" />
        <path d="M348 180 L334 176 L330 180 L334 184 Z" fill="currentColor" fillOpacity="0.65" />
      </svg>

      {/* Twinkling orbital sparkles */}
      <Sparkles
        style={{ animationDelay: '0ms' }}
        className="animate-sparkle-twinkle pointer-events-none absolute left-4 top-8 h-4 w-4 text-gold-400"
      />
      <Sparkles
        style={{ animationDelay: '1200ms' }}
        className="animate-sparkle-twinkle pointer-events-none absolute right-2 bottom-12 h-4 w-4 text-gold-400"
      />

      {/* Back Tamil Edition Hardcover */}
      <div className="animate-float-reverse book-spine-shadow absolute right-3 top-10 h-72 w-48 rotate-[5deg] rounded-r-xl border border-gold-400/55 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-4 flex flex-col justify-between">
        <div className="absolute -right-1.5 top-2 bottom-2 w-1.5 rounded-r bg-gradient-to-b from-gold-100 via-gold-400 to-gold-600 opacity-85" />
        <div className="flex items-center justify-end gap-2">
          <span className="h-2 w-2 rounded-full bg-gold-400/85" />
          <span className="rounded border border-gold-400/55 bg-navy-950/75 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-gold-400">
            {t('home.cardTamilBadge')}
          </span>
        </div>
        <div className="flex flex-col items-end text-right pl-16 pr-1">
          <Library className="mb-2 h-5 w-5 text-gold-400/90" />
          <p className="font-serif text-sm font-bold leading-snug text-white">
            {t('home.cardTamilTitle')}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-white/75">
            {t('home.cardTamilSub')}
          </p>
        </div>
        <div className="border-t border-white/15 pt-2 text-right text-[9px] font-semibold uppercase tracking-[0.14em] text-gold-400/85 truncate">
          ★ EDITION
        </div>
      </div>

      {/* Front Featured English/Bilingual Hardcover */}
      <div className="animate-float-slow book-spine-shadow relative z-10 -translate-x-10 -translate-y-1 -rotate-[1.5deg] h-80 w-58 rounded-r-xl border border-gold-400/80 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 p-6 flex flex-col justify-between transition-transform duration-500 hover:scale-[1.03] hover:rotate-0">
        <div
          className="absolute right-5 -bottom-3 h-7 w-3.5 bg-gold-500 shadow-md"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
        />
        <div className="absolute -right-2 top-2 bottom-2 w-2 rounded-r bg-gradient-to-b from-gold-100 via-gold-400 to-gold-600 shadow-inner" />

        <div className="flex items-center justify-between">
          <span className="rounded bg-gold-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-950">
            {t('home.cardEnBadge')}
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-gold-400">
            <path
              d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M16 8L2 22" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M17.5 15H9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </div>

        <div className="rounded-md border border-gold-400/40 bg-navy-950/40 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">
            {t('home.cardEnEyebrow')}
          </p>
          <h2 className="mt-1.5 font-serif text-xl font-bold leading-snug text-white">
            {t('home.cardEnTitle')}
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-white/80">
            {t('home.cardEnSub')}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-3 text-[11px] font-medium text-gold-400">
          <span>{t('home.cardPdfReady')}</span>
          <BookOpen className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}
