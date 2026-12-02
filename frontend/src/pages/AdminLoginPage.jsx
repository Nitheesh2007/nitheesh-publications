import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  User,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import PromoShowcase from '../components/PromoShowcase';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export default function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Username/email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin({ identifier: identifier.trim(), password });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Administrator authentication failed.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory text-navy-900 px-4 py-8 sm:py-12 flex flex-col items-center justify-center transition-colors duration-300">
      <div className="w-full max-w-6xl space-y-6">
        {/* Aligned Top Control Bar matching exact layout width */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            to="/"
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-navy-900/15 bg-white px-3 text-xs font-semibold text-navy-900 shadow-xs transition hover:border-gold-500"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-gold-600" />
            <span>{t('nav.home')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant={isDark ? 'light' : 'dark'} />
            <ThemeSwitcher variant={isDark ? 'light' : 'dark'} />
          </div>
        </div>

        {/* Centered Brand Emblem */}
        <div className="flex justify-center">
          <BrandLogo variant={isDark ? 'light' : 'dark'} />
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Official Inauguration AI Poster & Narrated Promo Video */}
          <div className="lg:col-span-7">
            <PromoShowcase compact />
          </div>

          {/* Admin Sign-In Card */}
          <div className="lg:col-span-5 w-full overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-xl animate-fade-up dark:border-gold-400/25">
          <div className="gold-shimmer-bar h-1 w-full" />
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3.5 border-b border-navy-900/10 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-600 dark:bg-gold-500/15 dark:text-gold-400">
                <Lock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  {t('auth.adminPortalEyebrow')}
                </p>
                <h1 className="mt-0.5 font-serif text-xl font-bold text-navy-900 sm:text-2xl leading-tight">
                  {t('auth.adminPortalTitle')}
                </h1>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-gold-500/30 bg-ivory/80 p-3.5 text-xs leading-relaxed text-navy-800/80">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              <span>{t('auth.adminNotice')}</span>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-identifier"
                  className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                >
                  {t('auth.identifierLabel')}
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
                  <input
                    id="admin-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setError('');
                    }}
                    placeholder={t('auth.identifierPlaceholder')}
                    className="h-11 w-full rounded-lg border border-navy-900/20 bg-ivory/60 pl-10 pr-3.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-navy-900"
                >
                  {t('auth.password')}
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={t('auth.adminPwdPlaceholder')}
                    className="h-11 w-full rounded-lg border border-navy-900/20 bg-ivory/60 pl-10 pr-10 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-navy-800/60 hover:text-navy-900 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 h-11 w-full rounded-lg bg-gold-500 px-5 text-sm font-bold text-navy-950 shadow-sm transition hover:bg-gold-400 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? t('auth.authenticating') : t('auth.signInAdmin')}
              </button>
            </form>

            <div className="mt-6 border-t border-navy-900/10 pt-4 text-center text-xs text-navy-800/75">
              <Link to="/" className="font-medium hover:text-gold-600 transition">
                {t('auth.returnPublic')}
              </Link>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
