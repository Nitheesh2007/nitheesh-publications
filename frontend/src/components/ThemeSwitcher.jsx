import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSwitcher({ variant = 'dark', compact = false }) {
  const { theme, setTheme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isOnDarkSurface = variant === 'light';
  const isDark = theme === 'dark';

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={t('theme.toggleLabel')}
        title={`${t('theme.toggleLabel')}: ${isDark ? t('theme.dark') : t('theme.light')}`}
        className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition cursor-pointer ${
          isOnDarkSurface
            ? 'border-gold-400/40 bg-navy-900 text-gold-400 hover:bg-gold-500 hover:text-navy-950'
            : 'border-navy-900/15 bg-ivory text-navy-900 hover:border-gold-500'
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-gold-500" />}
        <span className="hidden xs:inline">{isDark ? t('theme.dark') : t('theme.light')}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('theme.toggleLabel')}
      className={`inline-flex h-7 items-center rounded-md border p-0.5 text-[11px] font-semibold transition shrink-0 ${
        isOnDarkSurface
          ? 'border-gold-400/40 bg-navy-900 text-white'
          : 'border-navy-900/15 bg-ivory text-navy-900'
      }`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={!isDark}
        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition cursor-pointer ${
          !isDark
            ? 'bg-gold-500 text-navy-950 shadow-xs'
            : isOnDarkSurface
            ? 'text-white/75 hover:text-white'
            : 'text-navy-800/75 hover:text-navy-900'
        }`}
      >
        <Sun className="h-3 w-3 shrink-0" />
        <span>{t('theme.light')}</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={isDark}
        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition cursor-pointer ${
          isDark
            ? 'bg-gold-500 text-navy-950 shadow-xs'
            : isOnDarkSurface
            ? 'text-white/75 hover:text-white'
            : 'text-navy-800/75 hover:text-navy-900'
        }`}
      >
        <Moon className="h-3 w-3 shrink-0" />
        <span>{t('theme.dark')}</span>
      </button>
    </div>
  );
}
