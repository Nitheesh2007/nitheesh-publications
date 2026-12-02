import { ShieldCheck } from 'lucide-react';
import { EditorialPageBanner, OrnamentDivider } from '../components/PublishingGraphics';
import RevealBlock from '../components/RevealBlock';
import { useLanguage } from '../context/LanguageContext';

export default function PrivacyPolicyPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <EditorialPageBanner
        eyebrow={t('legal.privacyEyebrow')}
        title={t('legal.privacyTitle')}
        subtitle={t('legal.privacyIntro')}
        icon={ShieldCheck}
      />

      <RevealBlock>
        <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-sm sm:p-10 space-y-6 text-sm leading-relaxed text-navy-800/85">
          <div className="rounded-xl border border-navy-900/10 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.privacyH1')}</h2>
            <p className="mt-2">{t('legal.privacyP1')}</p>
          </div>

          <OrnamentDivider />

          <div className="rounded-xl border border-navy-900/10 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.privacyH2')}</h2>
            <p className="mt-2">{t('legal.privacyP2')}</p>
          </div>

          <div className="rounded-xl border border-gold-500/30 bg-ivory/75 p-5">
            <h2 className="font-serif text-lg font-bold text-navy-900">{t('legal.privacyH3')}</h2>
            <p className="mt-2">{t('legal.privacyP3')}</p>
          </div>
        </div>
      </RevealBlock>
    </div>
  );
}
