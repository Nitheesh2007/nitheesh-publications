import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Download,
  Globe,
  MessageSquare,
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import BookCard from '../components/BookCard';
import { NitheeshCrestSvg } from '../components/BrandLogo';
import LaunchCeremonySection, {
  formatCeremonyDateTime,
} from '../components/LaunchCeremonySection';
import PromoShowcase from '../components/PromoShowcase';
import RevealBlock from '../components/RevealBlock';
import {
  HeroBookIllustration,
  OrnamentDivider,
  PublishingCrestSvg,
  getCategoryIcon,
} from '../components/PublishingGraphics';
import useCountUp from '../hooks/useCountUp';
import { useLanguage } from '../context/LanguageContext';
import {
  getFeaturedBooks,
  getPublicCategories,
  getPublicCeremony,
  getPublicStats,
} from '../services/publicService';

function AnimatedStatCard({ label, targetValue, icon: Icon, delayClass }) {
  const animatedValue = useCountUp(targetValue);
  return (
    <div
      className={`animate-fade-up ${delayClass} group flex h-full flex-col justify-between rounded-xl border border-navy-900/10 bg-ivory/80 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:bg-white hover:shadow-md`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-navy-800/70">
          {label}
        </span>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-600 transition-transform duration-300 group-hover:scale-110">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 font-serif text-3xl font-bold text-navy-900">
        {animatedValue}
      </p>
    </div>
  );
}

export default function HomePage() {
  const { t, lang, translateCategory } = useLanguage();
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [recentBooks, setRecentBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [ceremony, setCeremony] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomepageData() {
      setLoading(true);
      try {
        const [booksRes, catsRes, statsRes, ceremonyRes] = await Promise.all([
          getFeaturedBooks(),
          getPublicCategories(),
          getPublicStats(),
          getPublicCeremony().catch(() => ({ ceremony: null })),
        ]);
        if (!active) return;
        setFeaturedBooks(booksRes.featuredBooks || []);
        setRecentBooks(booksRes.recentBooks || []);
        setCategories(catsRes.categories || []);
        setStats(statsRes.stats || null);
        setCeremony(ceremonyRes?.ceremony || null);
      } catch {
        // Leave clean empty defaults if unreachable
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomepageData();
    return () => {
      active = false;
    };
  }, []);

  const showcaseBooks = featuredBooks.length > 0 ? featuredBooks : recentBooks;

  const statCards = [
    {
      label: t('home.statsPublished'),
      value: stats?.totalPublishedBooks,
      icon: BookOpen,
      delayClass: '',
    },
    {
      label: t('home.statsReaders'),
      value: stats?.totalRegisteredReaders,
      icon: Users,
      delayClass: 'delay-100',
    },
    {
      label: t('home.statsDownloads'),
      value: stats?.totalDownloads,
      icon: Download,
      delayClass: 'delay-200',
    },
    {
      label: t('home.statsReviews'),
      value: stats?.totalReviews,
      icon: MessageSquare,
      delayClass: 'delay-300',
    },
  ];

  return (
    <div>
      {/* Top Official Nitheesh Publications Crest Logo + Inauguration Promo Poster & Video */}
      <section className="relative overflow-hidden bg-navy-950 text-white border-b border-gold-500/35">
        <div className="gold-shimmer-bar relative h-1.5 w-full" />
        <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6">
          {/* Official Royal Octagram "N" Crest Logo from Poster & Promo Video */}
          <div className="animate-fade-up flex flex-col items-center justify-center text-center">
            <NitheeshCrestSvg className="h-16 w-16 sm:h-20 sm:w-20" withGlow />
            <div className="mt-2 font-serif text-xl sm:text-2xl font-bold uppercase tracking-[0.22em] text-amber-200 drop-shadow">
              {t('brand.name')}
            </div>
            <div className="mt-1 text-xs font-medium italic tracking-wide text-gold-400/90">
              {t('brand.tagline')}
            </div>
          </div>

          <PromoShowcase promo={ceremony?.promo} darkSurface />
        </div>
      </section>

      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="editorial-grid-bg absolute inset-0 opacity-60" />
        <div
          className="animate-orb-a pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)',
          }}
        />
        <div
          className="animate-orb-b pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #2b5494 0%, transparent 70%)',
          }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-gold-400/45 bg-navy-900/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-gold-400 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {t('home.heroBadge')}
            </span>

            <h1 className="animate-fade-up delay-100 mt-5 font-serif text-3xl font-bold leading-[1.18] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
              {t('home.heroTitlePart1')}{' '}
              <span className="text-gold-400">{t('home.heroTitleHighlight')}</span>
            </h1>

            <p className="animate-fade-up delay-200 mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              {t('home.heroDesc')}
            </p>

            <div className="animate-fade-up delay-300 mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/books"
                className="btn-shine-effect group inline-flex items-center gap-2 rounded-lg bg-gold-500 px-6 py-3.5 text-sm font-semibold text-navy-950 shadow-lg shadow-gold-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-400"
              >
                {t('home.exploreBooks')}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-400/60 hover:bg-white/10"
              >
                {t('home.registerReader')}
              </Link>
            </div>

            <div className="animate-fade-up delay-400 mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-gold-400 shrink-0" />
                {t('home.bilingualNote')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold-400 shrink-0" />
                {t('home.verifiedCommunity')}
              </span>
            </div>

            <a
              href="#inaugural-ceremony"
              className="animate-fade-up delay-500 mt-6 inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-gold-400/45 bg-navy-900/90 px-4 py-2.5 text-xs text-white shadow-sm transition hover:border-gold-400 hover:bg-navy-900"
            >
              <Scissors className="h-3.5 w-3.5 text-gold-400 shrink-0" />
              <span className="font-semibold text-gold-400">
                {t('ceremony.heroStripPrefix')}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-white/90">
                <Calendar className="h-3.5 w-3.5 text-gold-400" />
                {formatCeremonyDateTime(ceremony?.launchDateTime, lang)}
              </span>
              {ceremony?.chiefGuestName && (
                <span className="text-white/70">· {ceremony.chiefGuestName}</span>
              )}
              <ArrowRight className="h-3.5 w-3.5 text-gold-400" />
            </a>
          </div>

          <div className="animate-fade-in delay-200 hidden lg:col-span-5 lg:flex lg:items-center lg:justify-center">
            <HeroBookIllustration />
          </div>
        </div>
      </section>

      {/* Real Database Statistics */}
      <section className="border-b border-navy-900/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:gap-6 lg:px-8">
          {statCards.map((item) => (
            <AnimatedStatCard
              key={item.label}
              label={item.label}
              targetValue={item.value}
              icon={item.icon}
              delayClass={item.delayClass}
            />
          ))}
        </div>
      </section>

      {/* Grand Book Launch & Chief Guest Ribbon-Cutting Ceremony (View Only) */}
      <LaunchCeremonySection
        id="inaugural-ceremony"
        ceremony={ceremony}
        loading={loading}
        showPromoShowcase={false}
      />

      {/* Featured & Recently Published Books */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-navy-900/10 pb-5">
          <div className="animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              {t('home.curatedEyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              {featuredBooks.length > 0 ? t('home.featuredTitle') : t('home.recentTitle')}
            </h2>
          </div>
          <Link
            to="/books"
            className="group inline-flex items-center gap-1.5 rounded-full border border-navy-900/15 bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:border-gold-500 hover:text-gold-600"
          >
            {t('home.viewAllBooks')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-xl border border-navy-900/10 bg-white"
              />
            ))}
          </div>
        ) : showcaseBooks.length === 0 ? (
          <div className="animate-fade-up mt-8 rounded-xl border border-dashed border-navy-900/20 bg-white p-10 text-center shadow-sm sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/50 bg-gold-100 text-gold-600">
              <BookOpen className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-serif text-xl font-bold text-navy-900">
              {t('home.comingSoonTitle')}
            </h3>
            <OrnamentDivider className="my-3" />
            <p className="mx-auto max-w-md text-sm text-navy-800/70">
              {t('home.comingSoonDesc')}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/register"
                className="rounded-lg bg-navy-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800"
              >
                {t('home.registerReader')}
              </Link>
              <Link
                to="/contact"
                className="rounded-lg border border-navy-900/20 px-5 py-2.5 text-xs font-semibold text-navy-900 transition hover:border-gold-500"
              >
                {t('home.submitEnquiry')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {showcaseBooks.map((book, idx) => (
              <BookCard key={book._id} book={book} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* Publication Categories */}
      <section className="border-y border-navy-900/10 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              {t('home.categoriesEyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              {t('home.categoriesTitle')}
            </h2>
            <p className="mt-2 text-sm text-navy-800/75">
              {t('home.categoriesDesc')}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {categories.map((cat, idx) => {
              const CatIcon = getCategoryIcon(cat.name);
              return (
                <Link
                  key={cat._id}
                  to={`/books?category=${encodeURIComponent(cat.name)}`}
                  style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
                  className="animate-fade-up group flex h-full items-start justify-between gap-4 rounded-xl border border-navy-900/10 bg-ivory/75 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500 hover:bg-white hover:shadow-md"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold-500/30 bg-white text-navy-900 shadow-xs transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
                      <CatIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg font-bold text-navy-900 transition-colors group-hover:text-gold-600">
                        {translateCategory(cat.name)}
                      </h3>
                      {cat.description && (
                        <p className="mt-1 text-xs leading-relaxed text-navy-800/70 line-clamp-2">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-navy-900/10 px-2.5 py-0.5 text-xs font-semibold text-navy-900 transition group-hover:bg-gold-500 group-hover:text-navy-950">
                    {cat.bookCount || 0}
                    <ArrowRight className="h-3 w-3 opacity-0 -ml-2 transition-all group-hover:opacity-100 group-hover:ml-0" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Read With NITHEESH PUBLICATIONS & Publisher Recommendations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-14">
        <RevealBlock>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-navy-900/10 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
                {t('home.recEyebrow')}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
                {t('home.recTitle')}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-navy-800/75">
                {t('home.recDesc')}
              </p>
            </div>
            <PublishingCrestSvg className="hidden sm:block h-12 w-12 shrink-0" />
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: BookOpen,
                title: t('home.recEnTitle'),
                desc: t('home.recEnDesc'),
                cta: t('home.recEnBtn'),
                to: '/books?language=English',
                accent: 'from-navy-950 via-navy-900 to-navy-800 text-white',
                btnClass: 'bg-gold-500 text-navy-950 hover:bg-gold-400',
                badgeColor: 'text-gold-400',
              },
              {
                icon: Sparkles,
                title: t('home.recTaTitle'),
                desc: t('home.recTaDesc'),
                cta: t('home.recTaBtn'),
                to: '/books?language=Tamil',
                accent: 'from-[#1a0b15] via-navy-950 to-navy-900 text-white',
                btnClass: 'bg-gold-500 text-navy-950 hover:bg-gold-400',
                badgeColor: 'text-gold-400',
              },
              {
                icon: Users,
                title: t('home.recClubTitle'),
                desc: t('home.recClubDesc'),
                cta: t('home.recClubBtn'),
                to: '/register',
                accent: 'from-navy-900 via-navy-950 to-[#0e2240] text-white',
                btnClass: 'border border-gold-400/60 bg-navy-900 text-gold-400 hover:bg-gold-500 hover:text-navy-950',
                badgeColor: 'text-gold-400',
              },
            ].map((card, i) => {
              const CardIcon = card.icon;
              return (
                <div
                  key={card.title}
                  style={{ transitionDelay: `${i * 80}ms` }}
                  className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-gold-400/35 bg-gradient-to-br ${card.accent} p-6 shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-400 hover:shadow-xl`}
                >
                  <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-35" />
                  <div className="relative">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/40 bg-navy-950/70 text-gold-400 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <CardIcon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-serif text-xl font-bold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/80">
                      {card.desc}
                    </p>
                  </div>
                  <div className="relative mt-6 pt-4 border-t border-white/10">
                    <Link
                      to={card.to}
                      className={`btn-shine-effect inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${card.btnClass}`}
                    >
                      {card.cta}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </RevealBlock>

        <OrnamentDivider />

        <RevealBlock>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Globe,
                title: t('home.pillar1Title'),
                desc: t('home.pillar1Desc'),
              },
              {
                icon: Award,
                title: t('home.pillar2Title'),
                desc: t('home.pillar2Desc'),
              },
              {
                icon: Download,
                title: t('home.pillar3Title'),
                desc: t('home.pillar3Desc'),
              },
            ].map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  style={{ animationDelay: `${i * 100}ms` }}
                  className="animate-fade-up group flex h-full flex-col rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-900 text-gold-400 transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold text-navy-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-800/75">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </RevealBlock>

        {/* Callout Banner */}
        <RevealBlock>
          <div className="relative overflow-hidden rounded-2xl border border-gold-400/35 bg-navy-900 p-8 text-white shadow-xl sm:p-12 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="editorial-grid-bg absolute inset-0 opacity-40" />
            <div
              className="animate-orb-a pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-2xl"
              style={{ background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)' }}
            />
            <div className="relative max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                <Globe className="h-4 w-4" />
                {t('home.ctaEyebrow')}
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
                {t('home.ctaTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                {t('home.ctaDesc')}
              </p>
            </div>
            <div className="relative flex flex-wrap gap-3 shrink-0">
              <Link
                to="/books"
                className="btn-shine-effect rounded-lg bg-gold-500 px-5 py-3 text-sm font-semibold text-navy-950 transition hover:-translate-y-0.5 hover:bg-gold-400"
              >
                {t('home.browseCatalog')}
              </Link>
              <Link
                to="/contact"
                className="rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('home.contactPublisher')}
              </Link>
            </div>
          </div>
        </RevealBlock>
      </section>
    </div>
  );
}
