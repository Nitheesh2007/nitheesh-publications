import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { PublishingCrestSvg } from '../components/PublishingGraphics';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { INDIAN_MOBILE_REGEX } from '../utils/validation';

export default function LoginPage() {
  const { loginReader } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/reader/dashboard';

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const nextErrors = {};
    if (!INDIAN_MOBILE_REGEX.test(mobile.trim())) {
      nextErrors.mobile = 'Enter your registered 10-digit Indian mobile number.';
    }
    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await loginReader({ mobile: mobile.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Unable to log in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16 animate-fade-up">
      <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-sm">
        <div className="gold-shimmer-bar h-1 w-full" />
        <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3 border-b border-navy-900/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              {t('auth.loginEyebrow')}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              {t('auth.loginTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-navy-800/75">
              {t('auth.loginDesc')}
            </p>
          </div>
          <PublishingCrestSvg className="h-11 w-11 shrink-0" />
        </div>

        {serverError && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p>{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-mobile" className="block text-sm font-medium text-navy-900">
              {t('auth.registeredMobile')}
            </label>
            <div className="mt-1.5 flex">
              <span className="inline-flex items-center rounded-l-md border border-r-0 border-navy-900/20 bg-navy-900/5 px-3 text-sm font-medium text-navy-800">
                +91
              </span>
              <input
                id="login-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setFieldErrors((prev) => ({ ...prev, mobile: '' }));
                  setServerError('');
                }}
                placeholder="9876543210"
                className="w-full rounded-r-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              />
            </div>
            {fieldErrors.mobile && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.mobile}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-navy-900">
              {t('auth.password')}
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                  setServerError('');
                }}
                className="w-full rounded-md border border-navy-900/20 bg-ivory/60 py-2.5 pl-3.5 pr-10 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-navy-800/60 hover:text-navy-900 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-shine-effect mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="h-4 w-4 text-gold-400" />
            {submitting ? t('auth.signingIn') : t('auth.signInReader')}
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-navy-900/10 pt-5 text-center text-xs text-navy-800/75">
          <div>
            {t('auth.newReader')}{' '}
            <Link
              to="/register"
              className="font-semibold text-navy-900 underline decoration-gold-500 underline-offset-2"
            >
              {t('auth.createAccountLink')}
            </Link>
          </div>
          <div>
            {t('auth.pubAdminPrompt')}{' '}
            <Link
              to="/admin/login"
              className="font-semibold text-gold-600 hover:underline"
            >
              {t('auth.openAdminPortal')}
            </Link>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
