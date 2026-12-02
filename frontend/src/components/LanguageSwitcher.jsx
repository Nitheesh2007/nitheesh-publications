import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher({ variant = 'dark' }) {
  const { lang, setLang } = useLanguage();
  const isLight = variant === 'light';

  return (
    <div
      role="group"
      aria-label="Website language selector"
      className={`inline-flex h-7 items-center rounded-md border p-0.5 text-[11px] font-semibold transition shrink-0 ${
        isLight
          ? 'border-gold-400/40 bg-navy-900 text-white'
          : 'border-navy-900/15 bg-ivory text-navy-900'
      }`}
    >
      <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-gold-500 shrink-0" />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded px-2 py-0.5 transition cursor-pointer ${
          lang === 'en'
            ? 'bg-gold-500 text-navy-950 shadow-xs'
            : isLight
            ? 'text-white/75 hover:text-white'
            : 'text-navy-800/70 hover:text-navy-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('ta')}
        className={`rounded px-2 py-0.5 transition cursor-pointer ${
          lang === 'ta'
            ? 'bg-gold-500 text-navy-950 shadow-xs'
            : isLight
            ? 'text-white/75 hover:text-white'
            : 'text-navy-800/70 hover:text-navy-900'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
}
