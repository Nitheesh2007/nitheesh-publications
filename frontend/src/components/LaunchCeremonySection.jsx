import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  GripHorizontal,
  Scissors,
  Sparkles,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLaunchArrivalAlert } from '../hooks/useLaunchArrivalAlert';
import {
  formatArrivalIntimationText,
  formatThankYouTributeText,
  playScissorCutSound,
  primeCeremonyAudio,
} from '../utils/ceremonySounds';
import PromoShowcase from './PromoShowcase';

const DEFAULT_LAUNCH_ISO = '2026-12-25T09:00:00+05:30';

function computeCountdown(targetIso) {
  const target = new Date(targetIso || DEFAULT_LAUNCH_ISO).getTime();
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, reached: false };
}

export function formatCeremonyDateTime(iso, lang = 'en') {
  const date = new Date(iso || DEFAULT_LAUNCH_ISO);
  if (Number.isNaN(date.getTime())) return 'December 25, 2026 · 9:00 AM';
  try {
    const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
    const datePart = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
    const timePart = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
    return `${datePart} · ${timePart}`;
  } catch {
    return date.toLocaleString();
  }
}

export function extractCeremonyScheduleParts(iso, lang = 'en') {
  const date = new Date(iso || DEFAULT_LAUNCH_ISO);
  const valid = Number.isNaN(date.getTime()) ? new Date(DEFAULT_LAUNCH_ISO) : date;
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  try {
    return {
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(valid),
      dayNum: new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(valid),
      monthYear: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(valid),
      timeStr: new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(valid),
    };
  } catch {
    return {
      weekday: 'Friday',
      dayNum: '25',
      monthYear: 'December 2026',
      timeStr: '9:00 AM',
    };
  }
}

export function CeremonyDateTimePlaque({ iso, lang = 'en', label = '' }) {
  const parts = extractCeremonyScheduleParts(iso, lang);
  return (
    <div className="animate-tribute-glow relative overflow-hidden rounded-2xl border-2 border-gold-400/70 bg-gradient-to-br from-[#060f22] via-[#14274b] to-[#340a1a] p-4 sm:p-5 text-white shadow-xl">
      <div className="gold-shimmer-bar absolute top-0 left-0 right-0 h-1" />
      <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-45" />
      <div className="animate-ribbon-sheen pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-amber-100/15 to-transparent" />
      <CornerFiligree position="tl" />
      <CornerFiligree position="br" />

      {label && (
        <div className="relative z-10 mb-3 flex items-center justify-between gap-2 border-b border-gold-400/25 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-400">
            <Calendar className="h-3.5 w-3.5" />
            {label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/45 bg-navy-950/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            <Sparkles className="h-3 w-3 text-gold-400" />
            {parts.weekday}
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Big Date Tile */}
        <div className="flex items-center gap-3.5">
          <div className="animate-aura-pulse flex h-16 w-16 sm:h-18 sm:w-18 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-gold-400/80 bg-gradient-to-b from-[#1e3562] to-[#081226] shadow-lg">
            <span className="font-serif text-3xl sm:text-4xl font-extrabold leading-none text-amber-200 tabular-nums drop-shadow">
              {parts.dayNum}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
              {parts.weekday}
            </p>
            <p className="mt-0.5 font-serif text-xl sm:text-2xl font-bold leading-tight text-white drop-shadow">
              {parts.monthYear}
            </p>
          </div>
        </div>

        {/* Golden Vertical Separator */}
        <div
          aria-hidden="true"
          className="hidden sm:block h-12 w-px bg-gradient-to-b from-transparent via-gold-400/75 to-transparent"
        />

        {/* Big Time Showcase */}
        <div className="flex items-center gap-2.5 rounded-xl border border-gold-400/45 bg-navy-950/75 px-4 py-2.5 shadow-inner">
          <Clock className="h-6 w-6 shrink-0 text-gold-400 animate-pulse" />
          <div>
            <p className="font-serif text-2xl sm:text-3xl font-extrabold leading-none tracking-tight text-amber-200 tabular-nums">
              {parts.timeStr}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CornerFiligree({ position = 'tl' }) {
  const rotateClass = {
    tl: '',
    tr: 'scale-x-[-1]',
    bl: 'scale-y-[-1]',
    br: 'scale-x-[-1] scale-y-[-1]',
  }[position];

  const posClass = {
    tl: 'top-2.5 left-2.5',
    tr: 'top-2.5 right-2.5',
    bl: 'bottom-2.5 left-2.5',
    br: 'bottom-2.5 right-2.5',
  }[position];

  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 text-gold-400/80 ${posClass} ${rotateClass}`}
    >
      <path d="M2 18V4C2 2.9 2.9 2 4 2H18" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 12V6H12" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
      <circle cx="4" cy="4" r="1.5" fill="currentColor" />
    </svg>
  );
}

function HangingLampSvg({ delay = '0ms', sideClass = 'left-5' }) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`animate-lamp-sway pointer-events-none absolute top-3 z-10 hidden sm:block ${sideClass}`}
    >
      <svg width="28" height="62" viewBox="0 0 28 62" fill="none" aria-hidden="true">
        <line x1="14" y1="0" x2="14" y2="26" stroke="#d9b64e" strokeWidth="1.3" strokeDasharray="2 2" />
        <circle cx="14" cy="27" r="2.2" fill="#f3d478" />
        <path
          d="M14 29C17 29 19 32 19 34H9C9 32 11 29 14 29Z"
          fill="#d9b64e"
        />
        <ellipse cx="14" cy="39" rx="6" ry="5" fill="#fde68a" fillOpacity="0.35" />
        <path
          d="M14 33C15.8 36 16.5 38.5 14 41C11.5 38.5 12.2 36 14 33Z"
          fill="#fef08a"
        />
        <path d="M7 42C7 42 9.5 47 14 47C18.5 47 21 42 21 42H7Z" fill="#b45309" stroke="#f3d478" strokeWidth="1" />
        <path d="M12 47V54M14 47V56M16 47V54" stroke="#f3d478" strokeWidth="1" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function MandalaHaloSvg() {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className="animate-spin-ultra-slow pointer-events-none absolute left-1/2 top-1/2 -z-0 h-72 w-72 -translate-x-1/2 -translate-y-1/2 text-gold-400/15"
    >
      <circle cx="120" cy="120" r="108" stroke="currentColor" strokeDasharray="5 5" />
      <circle cx="120" cy="120" r="88" stroke="currentColor" strokeOpacity="0.7" />
      <circle cx="120" cy="120" r="64" stroke="currentColor" strokeDasharray="2 4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path
          key={deg}
          d="M120 14L124 26L120 32L116 26Z"
          fill="currentColor"
          transform={`rotate(${deg} 120 120)`}
        />
      ))}
    </svg>
  );
}

function GoldenRosetteSvg() {
  return (
    <svg width="52" height="52" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <path d="M22 34L14 52L23 47L26 54L28 36" fill="#991b1b" stroke="#d9b64e" strokeWidth="1.2" />
      <path d="M34 34L42 52L33 47L30 54L28 36" fill="#7f1d1d" stroke="#d9b64e" strokeWidth="1.2" />
      <circle cx="28" cy="24" r="16" fill="#991b1b" stroke="#f3d478" strokeWidth="1.6" />
      <circle cx="28" cy="24" r="11" fill="#dc2626" stroke="#f3d478" strokeWidth="1.2" strokeDasharray="3 2" />
      <circle cx="28" cy="24" r="6" fill="#d9b64e" />
      <circle cx="28" cy="24" r="2.5" fill="#fff7d6" />
    </svg>
  );
}

function CeremonialScissorSvg({ openAngle = 15, className = '' }) {
  return (
    <svg
      viewBox="0 0 216 104"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="scissorSteelTop" x1="86" y1="36" x2="206" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="88%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="scissorSteelBottom" x1="86" y1="50" x2="206" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="55%" stopColor="#94a3b8" />
          <stop offset="90%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="scissorGold" x1="6" y1="14" x2="96" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#d9b64e" />
          <stop offset="100%" stopColor="#936a14" />
        </linearGradient>
      </defs>

      {/* Bottom Blade & Gold Finger Ring (hinged around pivot 88, 52) */}
      <g
        style={{
          transformOrigin: '88px 52px',
          transform: `rotate(${openAngle}deg)`,
          transition: 'transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <path
          d="M84 48L198 50C204 50 208 53 204 57C196 63 176 66 144 65L82 59Z"
          fill="url(#scissorSteelBottom)"
          stroke="#e2e8f0"
          strokeWidth="0.9"
        />
        <path d="M52 57L88 53" stroke="url(#scissorGold)" strokeWidth="6.5" strokeLinecap="round" />
        <ellipse
          cx="34"
          cy="68"
          rx="22"
          ry="13"
          fill="none"
          stroke="url(#scissorGold)"
          strokeWidth="6.5"
        />
        <ellipse
          cx="34"
          cy="68"
          rx="22"
          ry="13"
          fill="none"
          stroke="#fef3c7"
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
      </g>

      {/* Top Blade & Gold Finger Ring (hinged around pivot 88, 52) */}
      <g
        style={{
          transformOrigin: '88px 52px',
          transform: `rotate(${-openAngle}deg)`,
          transition: 'transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <path
          d="M82 45L144 39C176 38 196 41 204 47C208 51 204 54 198 54L84 56Z"
          fill="url(#scissorSteelTop)"
          stroke="#f8fafc"
          strokeWidth="0.9"
        />
        <path d="M94 49H186" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M52 47L88 51" stroke="url(#scissorGold)" strokeWidth="6.5" strokeLinecap="round" />
        <ellipse
          cx="34"
          cy="36"
          rx="22"
          ry="13"
          fill="none"
          stroke="url(#scissorGold)"
          strokeWidth="6.5"
        />
        <ellipse
          cx="34"
          cy="36"
          rx="22"
          ry="13"
          fill="none"
          stroke="#fef3c7"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
      </g>

      {/* Brass Pivot Screw & Crimson Gem */}
      <circle cx="88" cy="52" r="6" fill="url(#scissorGold)" stroke="#fef3c7" strokeWidth="1.2" />
      <circle cx="88" cy="52" r="2.3" fill="#dc2626" />
    </svg>
  );
}

const CONFETTI_SPOTS = [
  { pos: 'left-[6%] top-[48%]', delay: 0, color: 'text-gold-400', tx: '-34px' },
  { pos: 'left-[14%] top-[34%]', delay: 35, color: 'text-red-400', tx: '-18px' },
  { pos: 'left-[22%] top-[52%]', delay: 70, color: 'text-amber-200', tx: '14px' },
  { pos: 'left-[30%] top-[32%]', delay: 110, color: 'text-emerald-300', tx: '-22px' },
  { pos: 'left-[38%] top-[44%]', delay: 145, color: 'text-gold-400', tx: '24px' },
  { pos: 'left-[46%] top-[30%]', delay: 180, color: 'text-rose-300', tx: '-12px' },
  { pos: 'left-[54%] top-[46%]', delay: 215, color: 'text-amber-200', tx: '18px' },
  { pos: 'left-[62%] top-[34%]', delay: 250, color: 'text-gold-400', tx: '-16px' },
  { pos: 'left-[70%] top-[50%]', delay: 285, color: 'text-red-400', tx: '28px' },
  { pos: 'left-[78%] top-[36%]', delay: 320, color: 'text-emerald-300', tx: '-24px' },
  { pos: 'left-[86%] top-[46%]', delay: 355, color: 'text-amber-200', tx: '18px' },
  { pos: 'left-[92%] top-[38%]', delay: 390, color: 'text-gold-400', tx: '-14px' },
];

const PETAL_SPOTS = [
  { pos: 'left-[10%] top-[12%]', delay: 60, bg: 'bg-gradient-to-br from-rose-400 to-red-700', px: '28px' },
  { pos: 'left-[22%] top-[8%]', delay: 180, bg: 'bg-gradient-to-br from-amber-200 to-gold-500', px: '-32px' },
  { pos: 'left-[34%] top-[14%]', delay: 300, bg: 'bg-gradient-to-br from-rose-300 to-red-600', px: '24px' },
  { pos: 'left-[48%] top-[6%]', delay: 120, bg: 'bg-gradient-to-br from-amber-100 to-gold-400', px: '-22px' },
  { pos: 'left-[60%] top-[12%]', delay: 240, bg: 'bg-gradient-to-br from-rose-400 to-red-700', px: '36px' },
  { pos: 'left-[74%] top-[10%]', delay: 360, bg: 'bg-gradient-to-br from-amber-200 to-gold-500', px: '-28px' },
  { pos: 'left-[86%] top-[15%]', delay: 150, bg: 'bg-gradient-to-br from-rose-300 to-red-600', px: '20px' },
];

const AMBIENT_DUST_MOTES = [
  { pos: 'left-[14%] bottom-[22%]', delay: '0s', dx: '12px', size: 'h-1.5 w-1.5' },
  { pos: 'left-[27%] bottom-[16%]', delay: '1.1s', dx: '-10px', size: 'h-1 w-1' },
  { pos: 'left-[41%] bottom-[28%]', delay: '2.3s', dx: '14px', size: 'h-1.5 w-1.5' },
  { pos: 'left-[56%] bottom-[18%]', delay: '0.7s', dx: '-14px', size: 'h-1 w-1' },
  { pos: 'left-[69%] bottom-[24%]', delay: '1.9s', dx: '10px', size: 'h-1.5 w-1.5' },
  { pos: 'left-[82%] bottom-[20%]', delay: '3.1s', dx: '-12px', size: 'h-1 w-1' },
];

export function MarqueeLightsRow({ count = 14, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-center justify-around px-6 ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <span
          key={idx}
          style={{ animationDelay: `${(idx % 4) * 0.45}s` }}
          className="animate-marquee-bulb h-1.5 w-1.5 rounded-full bg-amber-200"
        />
      ))}
    </div>
  );
}

export function GrandRibbonStage({
  book,
  ribbonCut = false,
  justCutBurst = false,
  scheduledLabel = '',
  chiefGuestName = 'Kirthika Shivkumar',
  arrivalReached = false,
  compact = false,
  allowKnifeDrag = false,
  onKnifeDropCut = null,
  footerSlot = null,
}) {
  const { t, translateCategory } = useLanguage();
  const ribbonZoneRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isOverRibbon, setIsOverRibbon] = useState(false);
  const [snipping, setSnipping] = useState(false);
  const [sliceFlash, setSliceFlash] = useState(false);

  const dragStartRef = useRef(null);
  const onKnifeDropCutRef = useRef(onKnifeDropCut);
  onKnifeDropCutRef.current = onKnifeDropCut;
  const chiefGuestNameRef = useRef(chiefGuestName);
  chiefGuestNameRef.current = chiefGuestName;

  useEffect(() => {
    primeCeremonyAudio();
  }, []);

  function checkOverRibbon(clientX, clientY) {
    const el = ribbonZoneRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left - 12 &&
      clientX <= rect.right + 12 &&
      clientY >= rect.top - 28 &&
      clientY <= rect.bottom + 28
    );
  }

  useEffect(() => {
    if (!dragging) return undefined;

    function handleMove(e) {
      if (!dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;
      setDragOffset({ x: dx, y: dy });
      setIsOverRibbon(checkOverRibbon(e.clientX, e.clientY));
    }

    function handleUp(e) {
      const over = checkOverRibbon(e.clientX, e.clientY);
      setDragging(false);
      setIsOverRibbon(false);

      if (over && onKnifeDropCutRef.current) {
        // Hold the scissor at the ribbon cut point while blades snap shut + play snip sound & voice tribute
        setSnipping(true);
        setSliceFlash(true);
        playScissorCutSound({
          withVoice: true,
          chiefGuestName: chiefGuestNameRef.current,
        });
        setTimeout(() => {
          setSnipping(false);
          setDragOffset({ x: 0, y: 0 });
          onKnifeDropCutRef.current?.();
        }, 240);
        setTimeout(() => setSliceFlash(false), 1200);
      } else {
        setDragOffset({ x: 0, y: 0 });
      }
      dragStartRef.current = null;
    }

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging]);

  function handleScissorPointerDown(e) {
    if (!allowKnifeDrag || ribbonCut || snipping) return;
    e.preventDefault();
    primeCeremonyAudio();
    dragStartRef.current = { startX: e.clientX, startY: e.clientY };
    setDragging(true);
    setDragOffset({ x: 0, y: 0 });
  }

  const scissorOpenAngle = snipping ? 0 : isOverRibbon ? 26 : dragging ? 20 : 14;
  const scissorHeldActive = dragging || snipping;

  return (
    <div
      className={`relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-gold-400/55 bg-gradient-to-br from-[#060f22] via-[#0f1d3a] to-[#290915] text-white shadow-2xl select-none ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      }`}
    >
      {/* Sweeping theatrical stage spotlights */}
      <div
        className="animate-spotlight-sweep pointer-events-none absolute -top-10 left-1/4 h-72 w-36 opacity-50 blur-xl"
        style={{
          background:
            'linear-gradient(to bottom, rgba(253,230,138,0.42), rgba(217,182,78,0.12) 55%, transparent)',
        }}
      />
      <div
        style={{ animationDelay: '-3s' }}
        className="animate-spotlight-sweep pointer-events-none absolute -top-10 right-1/4 h-72 w-36 opacity-45 blur-xl"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              'linear-gradient(to bottom, rgba(253,230,138,0.36), rgba(220,38,38,0.1) 60%, transparent)',
          }}
        />
      </div>

      {/* Volumetric golden god-rays & marquee crown bulbs */}
      <div
        aria-hidden="true"
        className="animate-god-rays pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] opacity-30"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg 22deg, rgba(243,212,120,0.22) 28deg, transparent 36deg 72deg, rgba(243,212,120,0.18) 80deg, transparent 90deg 140deg, rgba(243,212,120,0.2) 150deg, transparent 162deg 220deg, rgba(243,212,120,0.18) 232deg, transparent 245deg 300deg, rgba(243,212,120,0.22) 312deg, transparent 325deg 360deg)',
        }}
      />

      {/* Royal scalloped top valance curtain, marquee bulbs & side velvet drapes */}
      <svg
        viewBox="0 0 600 32"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 z-10 h-7 w-full opacity-95 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
      >
        <path
          d="M0 0 H600 V12 Q570 28 540 12 Q510 28 480 12 Q450 28 420 12 Q390 28 360 12 Q330 28 300 12 Q270 28 240 12 Q210 28 180 12 Q150 28 120 12 Q90 28 60 12 Q30 28 0 12 Z"
          fill="#7f1d1d"
          stroke="#d9b64e"
          strokeWidth="1.5"
        />
      </svg>
      <MarqueeLightsRow count={14} className="absolute top-3.5 left-0 right-0 z-10" />
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 w-28 ribbon-velvet-drape-left transition-transform duration-1000 ease-out ${
          ribbonCut ? '-translate-x-10 opacity-55' : 'opacity-85'
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 w-28 ribbon-velvet-drape-right transition-transform duration-1000 ease-out ${
          ribbonCut ? 'translate-x-10 opacity-55' : 'opacity-85'
        }`}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-65 transition-all duration-1000"
        style={{
          backgroundImage: ribbonCut
            ? 'radial-gradient(circle at 50% 42%, rgba(243,212,120,0.48) 0%, rgba(16,185,129,0.16) 46%, transparent 78%)'
            : 'radial-gradient(circle at 50% 44%, rgba(217,182,78,0.38) 0%, rgba(185,28,28,0.16) 50%, transparent 76%)',
        }}
      />
      <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-45" />

      {/* Continuous gentle celebratory golden starfall after ribbon cut */}
      {ribbonCut && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {PETAL_SPOTS.map((spot, idx) => (
            <span
              key={`rain-${idx}`}
              style={{ animationDelay: `${idx * 0.85}s`, '--rx': spot.px }}
              className={`animate-confetti-rain absolute ${spot.pos} h-2.5 w-1.5 rounded-full ${spot.bg} opacity-70`}
            />
          ))}
        </div>
      )}

      {/* Rising golden dust motes */}
      {AMBIENT_DUST_MOTES.map((mote, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ animationDelay: mote.delay, '--dx': mote.dx }}
          className={`animate-dust-up pointer-events-none absolute ${mote.pos} ${mote.size} rounded-full bg-amber-200/80 shadow-[0_0_8px_rgba(253,230,138,0.9)]`}
        />
      ))}

      <MandalaHaloSvg />
      <HangingLampSvg delay="0ms" sideClass="left-4" />
      <HangingLampSvg delay="1100ms" sideClass="right-4" />

      <CornerFiligree position="tl" />
      <CornerFiligree position="tr" />
      <CornerFiligree position="bl" />
      <CornerFiligree position="br" />

      <Sparkles
        style={{ animationDelay: '0ms' }}
        className="animate-sparkle-twinkle pointer-events-none absolute left-14 top-16 h-4 w-4 text-gold-400/75"
      />
      <Sparkles
        style={{ animationDelay: '900ms' }}
        className="animate-sparkle-twinkle pointer-events-none absolute right-14 top-20 h-3.5 w-3.5 text-gold-400/70"
      />
      <Sparkles
        style={{ animationDelay: '1600ms' }}
        className="animate-sparkle-twinkle pointer-events-none absolute left-1/2 top-14 h-3 w-3 text-amber-200/70"
      />

      {/* Celebratory confetti fireworks & swirling silk petals burst */}
      {(sliceFlash || justCutBurst) && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {CONFETTI_SPOTS.map((spot, i) => (
            <Sparkles
              key={`c-${i}`}
              style={{ animationDelay: `${spot.delay}ms`, '--tx': spot.tx }}
              className={`animate-confetti-shower absolute ${spot.pos} h-6 w-6 ${spot.color}`}
            />
          ))}
          {PETAL_SPOTS.map((petal, i) => (
            <span
              key={`p-${i}`}
              style={{ animationDelay: `${petal.delay}ms`, '--px': petal.px }}
              className={`animate-petal-drift absolute ${petal.pos} h-3 w-2 rounded-full ${petal.bg} shadow`}
            />
          ))}
        </div>
      )}

      {/* Stage Header Row */}
      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/15 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="animate-aura-pulse inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-950 shadow-md">
            <Crown className="h-3.5 w-3.5" />
            {t('ceremony.firstBookTag')}
          </span>
          {!ribbonCut && arrivalReached && (
            <span className="animate-pulse inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-red-900/80 px-3 py-1 text-[11px] font-bold text-amber-100 shadow">
              <BellRing className="h-3.5 w-3.5 text-gold-400" />
              Ready to Launch
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scheduledLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-navy-950/90 px-3.5 py-1 text-xs sm:text-sm font-bold text-amber-200 shadow-[0_0_16px_rgba(217,182,78,0.28)] tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-gold-400 shrink-0" />
              <span>{scheduledLabel}</span>
            </span>
          )}
          {book?.category && (
            <span className="rounded-full border border-gold-400/45 bg-navy-950/80 px-3 py-1 text-xs font-semibold text-gold-400 shadow">
              {translateCategory(book.category)}
            </span>
          )}
        </div>
      </div>

      {/* Center Book & Ceremonial Silk Ribbon Stage */}
      <div className="relative z-10 mt-5 mb-3 flex-1 flex flex-col justify-center">
        <div className="relative flex items-center py-2">
          {sliceFlash && (
            <>
              <div className="animate-slice-sweep pointer-events-none absolute left-1/2 top-1/2 z-40 h-2.5 w-96 rounded-full bg-gradient-to-r from-transparent via-amber-100 to-transparent shadow-[0_0_32px_rgba(253,230,138,1)]" />
              <div className="animate-cut-shockwave pointer-events-none absolute left-1/2 top-1/2 z-40 h-28 w-28 rounded-full border-2 border-gold-400/95" />
              <div
                style={{ animationDelay: '120ms' }}
                className="animate-cut-shockwave pointer-events-none absolute left-1/2 top-1/2 z-40 h-40 w-40 rounded-full border border-amber-200/75"
              />
              <div
                style={{ animationDelay: '220ms' }}
                className="animate-firework-ring pointer-events-none absolute left-1/2 top-1/2 z-40 h-56 w-56 rounded-full border-2 border-emerald-300/65"
              />
            </>
          )}

          {book ? (
            <div className="grid w-full items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-4 relative flex flex-col items-center justify-center">
                {ribbonCut && (
                  <div
                    aria-hidden="true"
                    className="animate-spin-ultra-slow pointer-events-none absolute h-52 w-52 rounded-full border border-dashed border-gold-400/35"
                  />
                )}
                <div className="animate-book-levitate book-spine-shadow relative aspect-[3/4] w-36 sm:w-full max-w-[178px] overflow-hidden rounded-r-xl border-2 border-gold-400/90 bg-navy-950 shadow-[0_20px_44px_rgba(0,0,0,0.75)]">
                  {ribbonCut && (
                    <div className="animate-ribbon-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-14 bg-gradient-to-r from-transparent via-amber-100/25 to-transparent" />
                  )}
                  <div className="absolute -right-1.5 top-2 bottom-2 z-10 w-1.5 rounded-r bg-gradient-to-b from-gold-100 via-gold-400 to-gold-600 opacity-90" />
                  {book.coverImage?.url ? (
                    <>
                      <img
                        src={book.coverImage.url}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                      />
                      <img
                        src={book.coverImage.url}
                        alt={book.title}
                        loading="eager"
                        decoding="async"
                        fetchPriority="high"
                        draggable={false}
                        className="relative z-0 h-full w-full object-contain p-1.5 transition-transform duration-700"
                      />
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-4 text-white">
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-gold-400">
                        {t('ceremony.firstBookTag')}
                      </span>
                      <div className="border-l-2 border-gold-400 pl-2.5">
                        <BookOpen className="mb-2 h-5 w-5 text-gold-400" />
                        <p className="font-serif text-sm font-bold leading-snug line-clamp-3">
                          {book.title}
                        </p>
                      </div>
                      <span className="text-[9px] uppercase tracking-widest text-gold-400/80">
                        {t('brand.name')}
                      </span>
                    </div>
                  )}
                </div>
                <div
                  aria-hidden="true"
                  className="mt-2 h-2.5 w-32 rounded-full bg-gradient-to-r from-transparent via-gold-400/45 to-transparent blur-sm"
                />
              </div>

              <div className="sm:col-span-8 space-y-2.5 text-center sm:text-left">
                <h3 className="font-serif text-xl font-bold leading-snug text-white sm:text-2xl drop-shadow">
                  {book.title}
                </h3>
                <p className="text-sm font-semibold text-gold-400">
                  {t('books.by')} {book.author}
                </p>
                <p className="text-sm leading-relaxed text-white/85 line-clamp-3">
                  {book.description}
                </p>

                {book.editions?.length > 0 && (
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                    {book.editions.map((ed) => (
                      <span
                        key={ed.language}
                        className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                          ed.language === 'Tamil'
                            ? 'border border-gold-400/55 bg-gold-500/20 text-gold-400'
                            : 'border border-white/25 bg-white/10 text-white'
                        }`}
                      >
                        {ed.language === 'Tamil'
                          ? t('books.tamilPdf')
                          : t('books.englishPdf')}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : !ribbonCut ? (
            <div className="grid w-full items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-4 flex flex-col items-center justify-center">
                <div className="animate-book-levitate book-spine-shadow relative aspect-[3/4] w-36 sm:w-full max-w-[178px] overflow-hidden rounded-r-xl border-2 border-gold-400/85 bg-gradient-to-br from-navy-950 via-[#15284d] to-[#2e0c18] p-4 flex flex-col justify-between text-white shadow-[0_20px_44px_rgba(0,0,0,0.75)]">
                  <div className="absolute -right-1.5 top-2 bottom-2 w-1.5 rounded-r bg-gradient-to-b from-gold-100 via-gold-400 to-gold-600 opacity-85" />
                  <span className="text-[9px] font-semibold uppercase tracking-widest text-gold-400">
                    VOL. I · SEALED
                  </span>
                  <div className="flex flex-col items-center text-center my-auto">
                    <div className="animate-aura-pulse flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/75 bg-navy-950/80 text-gold-400 mb-2">
                      <Crown className="h-6 w-6" />
                    </div>
                    <p className="font-serif text-xs font-bold uppercase tracking-wider text-gold-400">
                      {t('ceremony.firstBookTag')}
                    </p>
                  </div>
                  <span className="text-[9px] uppercase tracking-widest text-white/75 text-center">
                    {t('brand.name')}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-2 h-2.5 w-32 rounded-full bg-gradient-to-r from-transparent via-gold-400/40 to-transparent blur-sm"
                />
              </div>
              <div className="sm:col-span-8 space-y-2.5 text-center sm:text-left">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-gold-500/20 px-3 py-0.5 text-[11px] font-semibold text-gold-400">
                  {t('ceremony.sealedBadge')}
                </span>
                <h3 className="font-serif text-xl font-bold leading-snug text-white sm:text-2xl">
                  {t('ceremony.sealedTitle')}
                </h3>
                <p className="text-sm leading-relaxed text-white/80">
                  {t('ceremony.sealedDesc')}
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full rounded-xl border border-dashed border-gold-400/35 bg-navy-950/60 p-8 text-center text-sm text-white/75">
              {t('ceremony.noBookYet')}
            </div>
          )}

          {/* Authentic Grand Crimson & Gold Silk Ribbon (pure silk & rosette bow without text) */}
          <div
            ref={ribbonZoneRef}
            aria-hidden={ribbonCut}
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-xl transition-all duration-700 ${
              ribbonCut ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div
              className={`absolute inset-0 transition-all duration-500 ${
                ribbonCut
                  ? 'bg-transparent opacity-0'
                  : isOverRibbon
                  ? 'bg-[#060c1a]/30 backdrop-blur-[1px]'
                  : 'bg-[#060c1a]/35 backdrop-blur-[1.5px]'
              }`}
            />

            {/* Diagonal silk trim accent sash */}
            <div
              className={`ribbon-silk-band absolute inset-x-[-10%] top-1/2 h-3 -translate-y-1/2 -rotate-12 border-y border-gold-400/75 opacity-80 transition-all duration-700 ${
                ribbonCut ? 'scale-x-125 opacity-0' : 'opacity-80'
              }`}
            />

            {/* Left Horizontal Grand Silk Ribbon Half */}
            <div
              className={`ribbon-silk-band absolute left-0 top-1/2 h-14 w-1/2 -translate-y-1/2 overflow-hidden border-y-2 border-gold-400 transition-all duration-700 ease-out ${
                ribbonCut
                  ? '-translate-x-full -rotate-6 opacity-0'
                  : isOverRibbon
                  ? 'brightness-125 shadow-[0_0_28px_rgba(243,212,120,0.8)]'
                  : 'translate-x-0 rotate-0 opacity-100'
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gold-100/40" />
              <div className="animate-ribbon-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-amber-100/45 to-transparent" />
            </div>

            {/* Right Horizontal Grand Silk Ribbon Half */}
            <div
              className={`ribbon-silk-band absolute right-0 top-1/2 h-14 w-1/2 -translate-y-1/2 overflow-hidden border-y-2 border-gold-400 transition-all duration-700 ease-out ${
                ribbonCut
                  ? 'translate-x-full rotate-6 opacity-0'
                  : isOverRibbon
                  ? 'brightness-125 shadow-[0_0_28px_rgba(243,212,120,0.8)]'
                  : 'translate-x-0 rotate-0 opacity-100'
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gold-100/40" />
              <div
                style={{ animationDelay: '1.1s' }}
                className="animate-ribbon-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-amber-100/45 to-transparent"
              />
            </div>

            {/* Pure Sculpted Royal Silk Rosette Bow (no text) */}
            <div
              className={`relative z-10 flex items-center justify-center transition-all duration-300 ${
                ribbonCut
                  ? 'scale-125 opacity-0'
                  : isOverRibbon
                  ? 'scale-115 drop-shadow-[0_0_24px_rgba(243,212,120,1)]'
                  : 'scale-100 drop-shadow-[0_12px_20px_rgba(0,0,0,0.7)]'
              }`}
            >
              {!ribbonCut && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-14 w-14 rounded-full border border-gold-400/60 ${
                    isOverRibbon ? 'animate-ping bg-gold-400/25' : 'animate-pulse bg-gold-400/10'
                  }`}
                />
              )}
              <GoldenRosetteSvg />
            </div>
          </div>
        </div>

        {/* Ceremonial Scissor Alone UNDER the Ribbon (no box, no border) */}
        {!ribbonCut && (
          <div className="relative z-30 mt-3 flex flex-col items-center justify-center">
            <div
              onPointerDown={handleScissorPointerDown}
              role={allowKnifeDrag ? 'button' : undefined}
              tabIndex={allowKnifeDrag ? 0 : undefined}
              aria-label={allowKnifeDrag ? t('ceremony.dragKnifeHint') : t('ceremony.knifeTrayLabel')}
              style={
                scissorHeldActive
                  ? {
                      transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${
                        snipping ? '-18deg' : isOverRibbon ? '-20deg' : '-10deg'
                      }) scale(1.14)`,
                      transition: snipping ? 'transform 0.18s ease-out' : 'none',
                      zIndex: 60,
                    }
                  : {
                      transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
                    }
              }
              className={`relative inline-flex items-center justify-center ${
                allowKnifeDrag
                  ? dragging
                    ? 'cursor-grabbing touch-none'
                    : 'cursor-grab touch-none hover:scale-105'
                  : ''
              }`}
            >
              <CeremonialScissorSvg
                openAngle={scissorOpenAngle}
                className={`h-14 w-36 sm:h-16 sm:w-44 drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)] ${
                  !scissorHeldActive ? 'animate-knife-hover' : ''
                }`}
              />
            </div>
            {allowKnifeDrag && !scissorHeldActive && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gold-400/90">
                <GripHorizontal className="h-3.5 w-3.5 text-gold-400" />
                <span>{t('ceremony.dragKnifeHint')}</span>
              </p>
            )}
          </div>
        )}
        {/* Ceremonial Voice Tribute Banner after Ribbon Cut */}
        {ribbonCut && (
          <div className="animate-tribute-glow relative z-20 mt-4 flex items-center justify-center gap-2.5 rounded-xl border border-gold-400/70 bg-gradient-to-r from-[#2b0916]/95 via-[#13294b]/95 to-[#2b0916]/95 px-4 py-3 text-center">
            <Sparkles className="h-4 w-4 shrink-0 text-gold-400 animate-pulse" />
            <p className="font-serif text-xs sm:text-sm font-bold text-amber-100 leading-snug">
              &ldquo;{formatThankYouTributeText(chiefGuestName)}&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* Bottom Stage Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
        {footerSlot ? (
          footerSlot
        ) : ribbonCut ? (
          <>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {t('ceremony.publishedBadge')}
            </span>
            {book && (
              <Link
                to={`/books/${book.slug || book._id}`}
                className="btn-shine-effect inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-navy-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-gold-400"
              >
                {t('ceremony.openFirstBook')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-white/80">
            <span className="inline-flex items-center gap-2">
              <Scissors className="h-4 w-4 text-gold-400 shrink-0" />
              <span>
                {t('ceremony.publicViewOnlyNote')}{' '}
                <strong className="text-gold-400">{scheduledLabel}</strong>
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LaunchCeremonySection({
  id = 'inaugural-ceremony',
  ceremony,
  loading = false,
  allowKnifeDrag = false,
  justCutBurst = false,
  onKnifeDropCut = null,
  stageFooterSlot = null,
  showPromoShowcase = true,
  embeddedInAdmin = false,
}) {
  const { t, lang } = useLanguage();
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(ceremony?.launchDateTime)
  );
  const [zoomPortrait, setZoomPortrait] = useState(false);

  useEffect(() => {
    setCountdown(computeCountdown(ceremony?.launchDateTime));
    const timer = setInterval(() => {
      setCountdown(computeCountdown(ceremony?.launchDateTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [ceremony?.launchDateTime]);

  const raw = ceremony || {};
  const data = {
    eventTitle: raw.eventTitle || t('ceremony.defaultTitle'),
    ceremonyNote:
      raw.ceremonyNote &&
      !raw.ceremonyNote.includes('Honourable Chief Guest') &&
      !raw.ceremonyNote.startsWith('Join us for the ceremonial silk ribbon') &&
      !raw.ceremonyNote.startsWith('We are happy to invite you to the ceremonial silk-ribbon') &&
      raw.ceremonyNote !== 'We are happy to announce that Kirthika Shivkumar is going to launch our first book.'
        ? raw.ceremonyNote
        : 'We are happy to announce that Mrs. Kirthika Shivkumar is going to launch our first book.',
    chiefGuestName:
      raw.chiefGuestName && raw.chiefGuestName !== 'Honourable Chief Guest'
        ? raw.chiefGuestName.trim().replace(/^mrs\.?\s*/i, 'Mrs. ')
        : 'Nitheesh Yuvaraj',
    chiefGuestTitle:
      raw.chiefGuestTitle &&
      raw.chiefGuestTitle !== 'Chief Guest · Ribbon-Cutting & First Book Release'
        ? raw.chiefGuestTitle
        : 'Ribbon-Cutting & First Book Release',
    chiefGuestPhotoUrl: raw.chiefGuestPhotoUrl || '',
    launchDateTime: raw.launchDateTime || DEFAULT_LAUNCH_ISO,
    ribbonCut: Boolean(raw.ribbonCut),
    ribbonCutAt: raw.ribbonCutAt || null,
    book: raw.book || null,
    promo: raw.promo || undefined,
  };

  const isOfficiallyCut = Boolean(data.ribbonCut);
  const formattedDateTime = formatCeremonyDateTime(data.launchDateTime, lang);
  const { arrivalReached, announcing, triggerManualAnnouncement } =
    useLaunchArrivalAlert({
      launchDateTime: data.launchDateTime,
      ribbonCut: isOfficiallyCut || Boolean(loading && !ceremony),
      chiefGuestName: data.chiefGuestName,
    });

  if (loading && !ceremony) {
    return (
      <section
        id={id}
        className={
          embeddedInAdmin
            ? 'w-full'
            : 'mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8'
        }
      >
        <div className="h-80 animate-pulse rounded-2xl border border-navy-900/10 bg-white" />
      </section>
    );
  }

  const countdownUnits = [
    { label: t('ceremony.days'), value: countdown.days },
    { label: t('ceremony.hours'), value: countdown.hours },
    { label: t('ceremony.minutes'), value: countdown.minutes },
    { label: t('ceremony.seconds'), value: countdown.seconds },
  ];

  return (
    <section
      id={id}
      className={
        embeddedInAdmin
          ? 'w-full'
          : 'mx-auto max-w-7xl px-4 pt-12 pb-6 sm:px-6 lg:px-8'
      }
    >
      <div className="animate-fade-up overflow-hidden rounded-2xl border-2 border-gold-500/65 bg-white shadow-[0_24px_65px_-16px_rgba(6,16,33,0.38)]">
        <div className="gold-shimmer-bar h-2 w-full" />

        {/* Grand Ceremonial Curtain Valance Banner (Public View-Only) */}
        <div
          className={`relative overflow-hidden px-6 py-7 text-white sm:px-8 transition-colors duration-700 ${
            isOfficiallyCut
              ? 'bg-gradient-to-r from-[#061c19] via-[#13294b] to-[#3a0c1b]'
              : 'bg-gradient-to-r from-[#060f22] via-[#260b22] to-[#4b0c1c]'
          }`}
        >
          <svg
            viewBox="0 0 800 24"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-6 w-full opacity-95 drop-shadow-[0_3px_8px_rgba(0,0,0,0.6)]"
          >
            <path
              d="M0 0 H800 V8 Q760 23 720 8 Q680 23 640 8 Q600 23 560 8 Q520 23 480 8 Q440 23 400 8 Q360 23 320 8 Q280 23 240 8 Q200 23 160 8 Q120 23 80 8 Q40 23 0 8 Z"
              fill="#7f1d1d"
              stroke="#d9b64e"
              strokeWidth="1.3"
            />
          </svg>
          <MarqueeLightsRow count={22} className="absolute top-3 left-0 right-0 z-10" />
          <div
            aria-hidden="true"
            className="animate-spotlight-sweep pointer-events-none absolute -top-6 left-1/3 h-40 w-44 opacity-35 blur-2xl"
            style={{ background: 'linear-gradient(to bottom, rgba(253,230,138,0.45), transparent)' }}
          />
          <div className="editorial-grid-bg absolute inset-0 opacity-45" />
          <div className="relative z-10 pt-2.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="animate-aura-pulse hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold-400/60 bg-navy-950/75 text-gold-400 shadow-lg">
                <Crown className="h-6 w-6" />
              </div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('ceremony.eyebrow')}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl drop-shadow">
                  {data.eventTitle || t('ceremony.defaultTitle')}
                </h2>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg ${
                isOfficiallyCut
                  ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                  : 'border-gold-400/65 bg-navy-950/85 text-gold-400'
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isOfficiallyCut ? 'bg-emerald-300' : 'bg-gold-400'
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isOfficiallyCut ? 'bg-emerald-300' : 'bg-gold-400'
                  }`}
                />
              </span>
              {isOfficiallyCut ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  {t('ceremony.publishedBadge')}
                </>
              ) : (
                <>
                  <Calendar className="h-3.5 w-3.5" />
                  {formattedDateTime}
                </>
              )}
            </span>
          </div>
        </div>

        {/* Symmetric Two-Column Stage */}
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Pedestal: Launched By Portrait & Countdown */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border-2 border-gold-500/45 bg-ivory/80 p-5 sm:p-6 shadow-md transition duration-300 hover:border-gold-500/75">
              <CornerFiligree position="tl" />
              <CornerFiligree position="br" />
              <div className="relative z-10 flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left gap-5">
                <div className="relative shrink-0">
                  <div className="animate-aura-pulse h-36 w-32 sm:h-40 sm:w-36 overflow-hidden rounded-2xl border-2 border-gold-500 bg-navy-900 p-0.5 shadow-xl">
                    <div className="h-full w-full overflow-hidden rounded-[13px] bg-navy-950">
                      {data.chiefGuestPhotoUrl ? (
                        <button
                          type="button"
                          onClick={() => setZoomPortrait(true)}
                          aria-label={`View full HD portrait of ${data.chiefGuestName}`}
                          className="h-full w-full block cursor-zoom-in"
                        >
                          <img
                            src={data.chiefGuestPhotoUrl}
                            alt={data.chiefGuestName}
                            loading="eager"
                            decoding="async"
                            fetchPriority="high"
                            className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.05]"
                          />
                        </button>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 p-2 text-center text-gold-400">
                          <UserCheck className="h-10 w-10 mb-1" />
                          <span className="text-[10px] font-medium leading-tight text-white/75">
                            {t('ceremony.noPhotoPrompt')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-950 shadow-md whitespace-nowrap">
                    <Award className="h-3 w-3" />
                    {t('ceremony.chiefGuestBadge')}
                  </span>
                </div>

                <div className="min-w-0 flex-1 pt-1">
                  <h3 className="font-serif text-xl font-bold text-navy-900 sm:text-2xl">
                    {data.chiefGuestName}
                  </h3>
                  {data.chiefGuestTitle && (
                    <p className="mt-1 text-xs font-semibold text-gold-600">
                      {data.chiefGuestTitle}
                    </p>
                  )}
                  {data.ceremonyNote && (
                    <p className="mt-2.5 rounded-xl border border-gold-500/25 bg-white/80 p-3 text-sm leading-relaxed text-navy-800/90 shadow-xs">
                      &ldquo;{data.ceremonyNote}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Grand Date & Time Centerpiece Plaque + Live Countdown */}
            <div className="space-y-4">
              <CeremonyDateTimePlaque
                iso={data.launchDateTime}
                lang={lang}
                label={t('ceremony.scheduledFor')}
              />

              <div className="relative overflow-hidden rounded-2xl border-2 border-gold-500/40 bg-ivory/80 p-5 shadow-md">
              {isOfficiallyCut ? (
                <div className="space-y-2.5 rounded-xl border-2 border-emerald-400/55 bg-gradient-to-br from-emerald-950/90 via-[#0e2a35] to-[#1e1024] p-4 text-xs text-white shadow-lg">
                  <div className="flex items-start gap-3">
                    <div className="animate-aura-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-400/60 bg-gold-500/20 text-gold-400">
                      <Crown className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-emerald-300">{t('ceremony.publishedBadge')}</p>
                      {data.ribbonCutAt && (
                        <p className="mt-0.5 text-white/80">
                          {t('ceremony.unveiledOn')}{' '}
                          {formatCeremonyDateTime(data.ribbonCutAt, lang)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : countdown.reached || arrivalReached ? (
                <div className="animate-tribute-glow space-y-2.5 rounded-xl border-2 border-gold-400/75 bg-gradient-to-r from-[#2b0916]/95 via-[#13294b]/95 to-[#2b0916]/95 p-4 text-xs text-white shadow-lg">
                  <div className="flex items-start gap-2.5">
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-gold-400 animate-bounce" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gold-400">
                        {t('ceremony.readyMoment')}
                      </p>
                      <p className="mt-1 font-serif text-sm font-semibold text-amber-100">
                        &ldquo;{formatArrivalIntimationText(data.chiefGuestName)}&rdquo;
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={triggerManualAnnouncement}
                    className="btn-shine-effect inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-[11px] font-bold text-navy-950 shadow transition hover:bg-gold-400 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>
                      {announcing
                        ? t('ceremony.announcingArrival')
                        : t('ceremony.playArrivalAlert')}
                    </span>
                  </button>
                </div>
              ) : (
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-800/70">
                      {t('ceremony.countdownLabel')}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-500 animate-ping" />
                      LIVE
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2.5">
                    {countdownUnits.map((unit, idx) => (
                      <div
                        key={unit.label}
                        className={`overflow-hidden rounded-xl border border-gold-500/35 bg-white text-center shadow-sm transition-transform duration-300 hover:-translate-y-0.5 ${
                          idx === 3 ? 'animate-countdown-pulse' : ''
                        }`}
                      >
                        <div className="gold-shimmer-bar h-1 w-full" />
                        <div className="px-2 py-2.5">
                          <div className="font-serif text-xl font-bold tabular-nums text-navy-900 sm:text-2xl">
                            {String(unit.value).padStart(2, '0')}
                          </div>
                          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-navy-800/65">
                            {unit.label}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>

          {/* Right Pedestal: Grand Ribbon-Draped Unveiling Stage */}
          <div className="flex flex-col lg:col-span-7">
            <GrandRibbonStage
              book={data.book}
              ribbonCut={isOfficiallyCut}
              justCutBurst={justCutBurst}
              scheduledLabel={formattedDateTime}
              chiefGuestName={data.chiefGuestName}
              arrivalReached={countdown.reached || arrivalReached}
              allowKnifeDrag={allowKnifeDrag}
              onKnifeDropCut={onKnifeDropCut}
              footerSlot={stageFooterSlot}
            />
          </div>
        </div>

        {showPromoShowcase && (
          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            <div className="mb-6 flex items-center justify-center gap-3">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gold-500/45 to-gold-500/80" />
              <Crown className="h-4 w-4 text-gold-600" />
              <div className="h-px flex-1 bg-gradient-to-l from-transparent via-gold-500/45 to-gold-500/80" />
            </div>
            <PromoShowcase promo={data.promo} darkSurface />
          </div>
        )}
      </div>

      {zoomPortrait && data.chiefGuestPhotoUrl && (
        <div
          onClick={() => setZoomPortrait(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in"
        >
          <button
            type="button"
            onClick={() => setZoomPortrait(false)}
            aria-label="Close HD portrait"
            className="fixed right-5 top-5 rounded-full border border-white/20 bg-navy-950/90 p-2.5 text-white transition hover:border-gold-400 hover:text-gold-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={data.chiefGuestPhotoUrl}
            alt={data.chiefGuestName}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[90vw] rounded-2xl border-2 border-gold-400/60 bg-navy-950 object-contain shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
