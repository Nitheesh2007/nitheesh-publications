import { Link } from 'react-router-dom';
import { Award, BookOpen, Globe, Users } from 'lucide-react';
import { OrnamentDivider, PublishingCrestSvg } from '../components/PublishingGraphics';
import RevealBlock from '../components/RevealBlock';
import { useLanguage } from '../context/LanguageContext';

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-lg">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#061021] via-[#0d1f3d] to-[#1f0f26] px-6 py-10 text-white sm:px-10">
          <div className="editorial-grid-bg absolute inset-0 opacity-50" />
          <div
            className="animate-orb-a pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-2xl"
            style={{ background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)' }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                {t('about.eyebrow')}
              </p>
              <h1 className="mt-1.5 font-serif text-3xl font-bold text-white sm:text-4xl">
                {t('brand.name')}
              </h1>
              <p className="mt-2 font-serif text-base italic text-gold-400">
                “{t('brand.tagline')}”
              </p>
            </div>
            <PublishingCrestSvg className="h-16 w-16 shrink-0 animate-float-slow" />
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <RevealBlock>
            <div className="space-y-4 text-sm leading-relaxed text-navy-800/85 sm:text-base">
              <p>{t('about.p1')}</p>
              <p>{t('about.p2')}</p>
            </div>
          </RevealBlock>

          <OrnamentDivider className="my-8" />

          <RevealBlock>
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="group flex h-full flex-col rounded-xl border border-navy-900/10 bg-ivory/80 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-md">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-gold-400 transition-transform duration-300 group-hover:scale-110">
                  <Globe className="h-5 w-5" />
                </div>
                <h2 className="mt-3.5 font-serif text-lg font-bold text-navy-900">
                  {t('about.card1Title')}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-navy-800/75">
                  {t('about.card1Desc')}
                </p>
              </div>
              <div className="group flex h-full flex-col rounded-xl border border-navy-900/10 bg-ivory/80 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-md">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-gold-400 transition-transform duration-300 group-hover:scale-110">
                  <Award className="h-5 w-5" />
                </div>
                <h2 className="mt-3.5 font-serif text-lg font-bold text-navy-900">
                  {t('about.card2Title')}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-navy-800/75">
                  {t('about.card2Desc')}
                </p>
              </div>
              <div className="group flex h-full flex-col rounded-xl border border-navy-900/10 bg-ivory/80 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-md">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-gold-400 transition-transform duration-300 group-hover:scale-110">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="mt-3.5 font-serif text-lg font-bold text-navy-900">
                  {t('about.card3Title')}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-navy-800/75">
                  {t('about.card3Desc')}
                </p>
              </div>
            </div>
          </RevealBlock>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-navy-900/10 pt-6">
            <Link
              to="/books"
              className="btn-shine-effect inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
            >
              <BookOpen className="h-4 w-4 text-gold-400" />
              {t('about.exploreBtn')}
            </Link>
            <Link
              to="/contact"
              className="rounded-lg border border-navy-900/20 px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:border-gold-500"
            >
              {t('about.contactBtn')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
