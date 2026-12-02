import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PublishingCrestSvg } from '../components/PublishingGraphics';
import { useLanguage } from '../context/LanguageContext';
import {
  INDIAN_MOBILE_REGEX,
  INDIAN_STATES,
  getPasswordChecks,
  isStrongPassword,
} from '../utils/validation';

export default function RegisterPage() {
  const { registerReader } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    district: '',
    state: 'Tamil Nadu',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pwdChecks = getPasswordChecks(form.password);

  function handleChange(e) {
    const { name, value } = e.target;
    const nextValue =
      name === 'mobile' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  }

  function validateForm() {
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!INDIAN_MOBILE_REGEX.test(form.mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (form.district.trim().length < 2) {
      nextErrors.district = 'Please enter your district.';
    }
    if (!form.state.trim()) {
      nextErrors.state = 'Please select your state.';
    }
    if (!isStrongPassword(form.password)) {
      nextErrors.password =
        'Password must be 8+ characters with uppercase, lowercase, number, and special character.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const data = await registerReader({
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        district: form.district.trim(),
        state: form.state.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccessMessage(
        data.message || 'Registration successful! You can now log in.'
      );
      setForm({
        name: '',
        mobile: '',
        district: '',
        state: 'Tamil Nadu',
        password: '',
        confirmPassword: '',
      });
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        const mapped = {};
        for (const item of apiErrors) {
          mapped[item.field] = item.message;
        }
        setErrors(mapped);
      }
      setServerError(
        err.response?.data?.message ||
          'Registration failed. Please review your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-14 animate-fade-up">
      <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-sm">
        <div className="gold-shimmer-bar h-1 w-full" />
        <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3 border-b border-navy-900/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              {t('auth.registerEyebrow')}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              {t('auth.registerTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-navy-800/75">
              {t('auth.registerDesc')}
            </p>
          </div>
          <PublishingCrestSvg className="h-11 w-11 shrink-0" />
        </div>

        {successMessage && (
          <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">{t('auth.accountCreated')}</p>
                <p className="mt-1">{successMessage}</p>
                <Link
                  to="/login"
                  className="mt-3 inline-flex items-center rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800"
                >
                  {t('auth.proceedLogin')}
                </Link>
              </div>
            </div>
          </div>
        )}

        {serverError && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p>{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-navy-900">
              {t('auth.fullName')} <span className="text-red-600">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Kavya Ramesh"
              className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="mobile" className="block text-sm font-medium text-navy-900">
              {t('auth.mobileLabel')} <span className="text-red-600">*</span>
            </label>
            <div className="mt-1.5 flex">
              <span className="inline-flex items-center rounded-l-md border border-r-0 border-navy-900/20 bg-navy-900/5 px-3 text-sm font-medium text-navy-800">
                +91
              </span>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={form.mobile}
                onChange={handleChange}
                placeholder="9876543210"
                maxLength={10}
                className="w-full rounded-r-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              />
            </div>
            {errors.mobile && <p className="mt-1 text-xs text-red-600">{errors.mobile}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="district" className="block text-sm font-medium text-navy-900">
                {t('auth.district')} <span className="text-red-600">*</span>
              </label>
              <input
                id="district"
                name="district"
                type="text"
                value={form.district}
                onChange={handleChange}
                placeholder="e.g. Coimbatore"
                className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              />
              {errors.district && <p className="mt-1 text-xs text-red-600">{errors.district}</p>}
            </div>

            <div>
              <label htmlFor="state" className="block text-sm font-medium text-navy-900">
                {t('auth.state')} <span className="text-red-600">*</span>
              </label>
              <select
                id="state"
                name="state"
                value={form.state}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              >
                <option value="">{t('auth.selectState')}</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {errors.state && <p className="mt-1 text-xs text-red-600">{errors.state}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-navy-900">
              {t('auth.password')} <span className="text-red-600">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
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
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-navy-800/75 sm:grid-cols-3">
              <span className={pwdChecks.minLength ? 'text-emerald-700 font-medium' : ''}>
                {t('auth.pwdMin')}
              </span>
              <span className={pwdChecks.hasUpper ? 'text-emerald-700 font-medium' : ''}>
                {t('auth.pwdUpper')}
              </span>
              <span className={pwdChecks.hasLower ? 'text-emerald-700 font-medium' : ''}>
                {t('auth.pwdLower')}
              </span>
              <span className={pwdChecks.hasNumber ? 'text-emerald-700 font-medium' : ''}>
                {t('auth.pwdNumber')}
              </span>
              <span className={pwdChecks.hasSpecial ? 'text-emerald-700 font-medium' : ''}>
                {t('auth.pwdSpecial')}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-navy-900">
              {t('auth.confirmPassword')} <span className="text-red-600">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                className="w-full rounded-md border border-navy-900/20 bg-ivory/60 py-2.5 pl-3.5 pr-10 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-navy-800/60 hover:text-navy-900 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="h-4 w-4 text-gold-400" />
            {submitting ? t('auth.creatingAccount') : t('auth.registerSubmit')}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-navy-900/10 pt-5 text-xs text-navy-800/75">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-gold-600" />
            {t('auth.dataProtected')}
          </span>
          <span>
            {t('auth.alreadyRegistered')}{' '}
            <Link to="/login" className="font-semibold text-navy-900 underline decoration-gold-500 underline-offset-2">
              {t('nav.readerLogin')}
            </Link>
          </span>
        </div>
        </div>
      </div>
    </div>
  );
}
