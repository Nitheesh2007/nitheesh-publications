import { Scale } from 'lucide-react';
import { EditorialPageBanner, OrnamentDivider } from '../components/PublishingGraphics';
import RevealBlock from '../components/RevealBlock';
import { useLanguage } from '../context/LanguageContext';

export default function TermsPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <EditorialPageBanner
        eyebrow={t('legal.termsEyebrow')}
        title={t('legal.termsTitle')}
        subtitle={t('legal.termsIntro')}
        icon={Scale}
      />

      <RevealBlock>
        <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-sm sm:p-10 space-y-6 text-sm leading-relaxed text-navy-800/85">
          <div className="rounded-xl border border-navy-900/10 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.termsH1')}</h2>
            <p className="mt-2">{t('legal.termsP1')}</p>
          </div>

          <OrnamentDivider />

          <div className="rounded-xl border border-navy-900/10 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.termsH2')}</h2>
            <p className="mt-2">{t('legal.termsP2')}</p>
          </div>

          <div className="rounded-xl border border-gold-500/30 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.termsH3')}</h2>
            <p className="mt-2">{t('legal.termsP3')}</p>
          </div>
        </div>
      </RevealBlock>
    </div>
  );
}
