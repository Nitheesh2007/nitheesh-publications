import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Phone,
  Send,
  User,
} from 'lucide-react';
import { submitEnquiryApi } from '../services/publicService';
import { PublishingCrestSvg } from '../components/PublishingGraphics';
import { useLanguage } from '../context/LanguageContext';
import { INDIAN_MOBILE_REGEX } from '../utils/validation';

export default function ContactPage() {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    const nextValue =
      name === 'mobile' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your name.';
    if (!INDIAN_MOBILE_REGEX.test(form.mobile.trim())) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (form.subject.trim().length < 3) next.subject = 'Enter a subject (3+ chars).';
    if (form.message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await submitEnquiryApi({
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccessMessage(res.message || 'Your enquiry has been submitted.');
      setForm({ name: '', mobile: '', email: '', subject: '', message: '' });
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Unable to submit enquiry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="grid items-stretch gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2 flex flex-col">
          <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-gold-400/30 bg-gradient-to-br from-[#061021] via-[#0d1f3d] to-[#1e1026] p-6 text-white shadow-lg sm:p-8">
            <div className="editorial-grid-bg absolute inset-0 opacity-45" />
            <div
              className="animate-orb-a pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-35 blur-2xl"
              style={{ background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)' }}
            />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                  {t('contact.eyebrow')}
                </p>
                <h1 className="mt-1.5 font-serif text-2xl font-bold sm:text-3xl">
                  {t('brand.name')}
                </h1>
              </div>
              <PublishingCrestSvg className="h-12 w-12 shrink-0 hidden sm:block animate-float-slow" />
            </div>
            <p className="relative mt-2.5 text-sm leading-relaxed text-white/75">
              {t('contact.desc')}
            </p>

            <div className="relative mt-8 space-y-5 border-t border-white/15 pt-6 text-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-400">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-white/60">{t('contact.ownerLabel')}</p>
                  <p className="font-semibold">{t('brand.ownerName')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-400">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-white/60">{t('contact.mobileLabel')}</p>
                  <a href="tel:9344828072" className="font-semibold hover:text-gold-400">
                    9344828072
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-400">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-white/60">{t('contact.emailLabel')}</p>
                  <a
                    href="mailto:nitheeshyuvaraj07@gmail.com"
                    className="font-semibold hover:text-gold-400 break-all"
                  >
                    nitheeshyuvaraj07@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-navy-900/10 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-serif text-2xl font-bold text-navy-900">
            {t('contact.formTitle')}
          </h2>
          <p className="mt-1 text-sm text-navy-800/75">
            {t('contact.formDesc')}
          </p>

          {successMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p>{successMessage}</p>
            </div>
          )}

          {serverError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p>{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="enq-name" className="block text-sm font-medium text-navy-900">
                  {t('contact.nameLabel')}
                </label>
                <input
                  id="enq-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t('contact.namePlaceholder')}
                  className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="enq-mobile" className="block text-sm font-medium text-navy-900">
                  {t('contact.mobileFieldLabel')}
                </label>
                <input
                  id="enq-mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder={t('contact.mobilePlaceholder')}
                  className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
                />
                {errors.mobile && <p className="mt-1 text-xs text-red-600">{errors.mobile}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="enq-email" className="block text-sm font-medium text-navy-900">
                {t('contact.emailFieldLabel')}
              </label>
              <input
                id="enq-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder={t('contact.emailPlaceholder')}
                className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="enq-subject" className="block text-sm font-medium text-navy-900">
                {t('contact.subjectLabel')}
              </label>
              <input
                id="enq-subject"
                name="subject"
                type="text"
                value={form.subject}
                onChange={handleChange}
                placeholder={t('contact.subjectPlaceholder')}
                className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
              />
              {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject}</p>}
            </div>

            <div>
              <label htmlFor="enq-message" className="block text-sm font-medium text-navy-900">
                {t('contact.messageLabel')}
              </label>
              <textarea
                id="enq-message"
                name="message"
                rows={4}
                value={form.message}
                onChange={handleChange}
                placeholder={t('contact.messagePlaceholder')}
                className="mt-1 w-full rounded-md border border-navy-900/20 bg-ivory/60 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900 focus:bg-white"
              />
              {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-4 w-4 text-gold-400" />
              {submitting ? t('contact.submitting') : t('contact.submitBtn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
