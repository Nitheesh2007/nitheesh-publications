import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function useLiveClock() {
  const { lang } = useLanguage();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const locale = lang === 'ta' ? 'ta-IN' : undefined;

  const dateText = now.toLocaleDateString(locale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const timeText = now.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';

  return { dateText, timeText, timeZone };
}
