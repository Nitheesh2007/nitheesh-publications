import { useId } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Royal geometric Octagram-Diamond "N" crest emblem inspired by the
 * Nitheesh Publications Grand Inauguration Poster & Promo Video.
 */
export function NitheeshCrestSvg({ className = 'h-9 w-9', withGlow = false }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `npGoldGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`${className} ${withGlow ? 'drop-shadow-[0_0_16px_rgba(217,182,78,0.55)]' : ''}`}
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#e5c158" />
          <stop offset="100%" stopColor="#a67c1e" />
        </linearGradient>
      </defs>

      {/* Concentric Rotated Diamond-Square Octagram Frame */}
      <rect
        x="21"
        y="21"
        width="58"
        height="58"
        stroke={`url(#${gradId})`}
        strokeWidth="3.2"
        transform="rotate(45 50 50)"
      />
      <rect
        x="26.5"
        y="26.5"
        width="47"
        height="47"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
        strokeOpacity="0.82"
        transform="rotate(45 50 50)"
      />
      <rect
        x="21"
        y="21"
        width="58"
        height="58"
        stroke={`url(#${gradId})`}
        strokeWidth="3.2"
      />
      <rect
        x="26.5"
        y="26.5"
        width="47"
        height="47"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
        strokeOpacity="0.82"
      />

      {/* Inner Dark Royal Medallion Fill so "N" pops cleanly */}
      <polygon
        points="50,23 77,50 50,77 23,50"
        fill="#061021"
        fillOpacity="0.92"
        stroke={`url(#${gradId})`}
        strokeWidth="1.8"
      />

      {/* Serif "N" Monogram */}
      <text
        x="50"
        y="61.5"
        textAnchor="middle"
        fill={`url(#${gradId})`}
        fontFamily='"Playfair Display", Georgia, serif'
        fontSize="37"
        fontWeight="700"
      >
        N
      </text>
    </svg>
  );
}

export default function BrandLogo({
  variant = 'dark',
  showTagline = true,
  compact = false,
  className = '',
}) {
  const isLight = variant === 'light';
  const { t } = useLanguage();

  return (
    <div
      className={`flex max-w-full items-center gap-2.5 sm:gap-3 select-none min-w-0 ${className}`}
    >
      <div
        className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg border ${
          isLight
            ? 'border-gold-400/50 bg-navy-900/90'
            : 'border-gold-500/45 bg-navy-950'
        } shadow-sm`}
      >
        <NitheeshCrestSvg className="h-8 w-8 sm:h-9 sm:w-9" />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div
          className={`font-serif font-bold uppercase ${
            compact
              ? 'text-[13px] sm:text-sm tracking-[0.05em] leading-snug whitespace-normal break-words'
              : 'text-sm sm:text-lg tracking-[0.08em] sm:tracking-[0.11em] truncate'
          } ${isLight ? 'text-white' : 'text-navy-900'}`}
        >
          {t('brand.name')}
        </div>
        {showTagline && (
          <div
            className={`hidden sm:block text-[11px] font-medium tracking-wide truncate ${
              isLight ? 'text-gold-400/90' : 'text-gold-600'
            }`}
          >
            {t('brand.tagline')}
          </div>
        )}
      </div>
    </div>
  );
}
