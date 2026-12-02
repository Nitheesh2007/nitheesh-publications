import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CATEGORY_TRANSLATIONS, translations } from '../utils/translations';

const STORAGE_KEY = 'np_ui_lang';
const LanguageContext = createContext(null);

function getNested(obj, path) {
  return path.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
    }
  }, [lang]);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang === 'ta' ? 'ta' : 'en');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'ta' : 'en'));
  }, []);

  const t = useCallback(
    (key) => {
      const val = getNested(translations[lang], key);
      if (val !== undefined) return val;
      const fallback = getNested(translations.en, key);
      return fallback !== undefined ? fallback : key;
    },
    [lang]
  );

  const translateCategory = useCallback(
    (name = '') => {
      if (lang !== 'ta') return name;
      return CATEGORY_TRANSLATIONS[name] || name;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isTamil: lang === 'ta',
        setLang,
        toggleLang,
        t,
        translateCategory,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
