import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Clock, Lock, LogOut, Mail, Menu, Phone, User, Users, X } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ScrollProgressBar from '../components/ScrollProgressBar';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { PublishingCrestSvg } from '../components/PublishingGraphics';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import useLiveClock from '../hooks/useLiveClock';
import useActivePresence from '../hooks/useActivePresence';

export default function PublicLayout() {
  const { user, isReader, isAdmin, logout } = useAuth();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { dateText, timeText, timeZone } = useLiveClock();
  const activeVisitors = useActivePresence();

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    navigate('/');
  }

  const navLinkClass = ({ isActive }) =>
    `relative py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
      isActive
        ? 'text-navy-900 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-gold-500'
        : 'text-navy-800/75 hover:text-navy-900 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-gold-500 after:transition-all after:duration-300 hover:after:w-full'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-navy-900">
      <ScrollProgressBar />
      {/* Live Time, Active Visitors, Language Toggle & Separate Admin Login */}
      <div className="bg-navy-950 text-white/85 text-xs border-b border-gold-500/20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="h-3.5 w-3.5 text-gold-400 shrink-0" />
            <span className="truncate tabular-nums">
              {dateText} · <strong className="font-semibold text-white">{timeText}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
            <span className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <Users className="h-3.5 w-3.5 text-gold-400" />
              <span className="hidden sm:inline">{t('nav.activeVisitors')}</span>
              <strong className="text-white">
                {activeVisitors !== null ? activeVisitors : '—'}
              </strong>
            </span>
            <LanguageSwitcher variant="light" />
            <ThemeSwitcher variant="light" compact />
            <Link
              to="/admin/login"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-gold-400/40 bg-navy-900 px-2.5 text-[11px] font-semibold whitespace-nowrap text-gold-400 transition hover:bg-gold-500 hover:text-navy-950"
            >
              <Lock className="h-3 w-3 shrink-0" />
              {t('nav.adminLogin')}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 border-b border-navy-900/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" onClick={() => setMenuOpen(false)} className="min-w-0 shrink">
            <BrandLogo variant="dark" />
          </Link>

          <nav className="hidden items-center gap-4 xl:gap-6 lg:flex shrink-0">
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/books" className={navLinkClass}>
              {t('nav.allBooks')}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t('nav.about')}
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              {t('nav.contact')}
            </NavLink>

            {!user ? (
              <div className="flex items-center gap-3.5 pl-3.5 border-l border-navy-900/10">
                <NavLink to="/login" className={navLinkClass}>
                  {t('nav.readerLogin')}
                </NavLink>
                <Link
                  to="/register"
                  className="rounded-lg bg-navy-900 px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-navy-800"
                >
                  {t('nav.readerRegister')}
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 pl-3.5 border-l border-navy-900/10">
                <Link
                  to={isAdmin ? '/admin' : '/reader/dashboard'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 bg-ivory px-3 py-1.5 text-sm font-medium whitespace-nowrap text-navy-900 transition hover:border-gold-500"
                >
                  <User className="h-4 w-4 text-gold-600 shrink-0" />
                  <span className="max-w-[135px] truncate">
                    {isReader ? user.name : t('nav.adminDashboard')}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 px-3 py-1.5 text-sm font-medium whitespace-nowrap text-navy-800 transition hover:bg-navy-900/5 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  {t('nav.logout')}
                </button>
              </div>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy-900/15 text-navy-900 transition hover:bg-ivory lg:hidden cursor-pointer"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="animate-slide-down border-t border-navy-900/10 bg-white px-4 py-4 sm:px-6 lg:hidden">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-navy-900/10">
                <ThemeSwitcher variant="dark" />
                <LanguageSwitcher variant="dark" />
              </div>
              <Link to="/" onClick={() => setMenuOpen(false)} className="py-1 text-sm font-medium">
                {t('nav.home')}
              </Link>
              <Link to="/books" onClick={() => setMenuOpen(false)} className="py-1 text-sm font-medium">
                {t('nav.allBooks')}
              </Link>
              <Link to="/about" onClick={() => setMenuOpen(false)} className="py-1 text-sm font-medium">
                {t('nav.about')}
              </Link>
              <Link to="/contact" onClick={() => setMenuOpen(false)} className="py-1 text-sm font-medium">
                {t('nav.contact')}
              </Link>
              <hr className="border-navy-900/10" />
              {!user ? (
                <div className="flex flex-col gap-2.5">
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="py-1 text-sm font-medium">
                    {t('nav.readerLogin')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex w-fit items-center justify-center rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
                  >
                    {t('nav.readerRegister')}
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <Link
                    to={isAdmin ? '/admin' : '/reader/dashboard'}
                    onClick={() => setMenuOpen(false)}
                    className="py-1 text-sm font-semibold text-navy-900"
                  >
                    {isReader ? `${t('nav.readerDashboard')} (${user.name})` : t('nav.adminDashboard')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="py-1 text-left text-sm font-medium text-red-700 cursor-pointer"
                  >
                    {t('nav.logout')}
                  </button>
                </div>
              )}
              <Link
                to="/admin/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-navy-800/80"
              >
                <Lock className="h-3.5 w-3.5 text-gold-600" />
                {t('nav.separateAdminLogin')}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Professional Publishing House Footer */}
      <footer className="relative overflow-hidden border-t border-gold-500/30 bg-navy-950 text-white">
        <div className="gold-shimmer-bar h-0.5 w-full opacity-90" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-3.5">
              <PublishingCrestSvg className="h-11 w-11 shrink-0 hidden sm:block" />
              <BrandLogo variant="light" />
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/75">
              {t('footer.aboutText')}
            </p>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-gold-400">
              {t('footer.quickLinks')}
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/" className="hover:text-gold-400 transition">{t('nav.home')}</Link>
              </li>
              <li>
                <Link to="/books" className="hover:text-gold-400 transition">{t('nav.allBooks')}</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-gold-400 transition">{t('nav.about')}</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-gold-400 transition">{t('nav.contact')}</Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-gold-400 transition">{t('nav.readerRegister')}</Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-gold-400">
              {t('footer.contactDetails')}
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-white/75">
              <li>
                {t('brand.ownerLabel')}:{' '}
                <span className="text-white font-medium">{t('brand.ownerName')}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gold-400 shrink-0" />
                <a href="tel:9344828072" className="hover:text-gold-400 transition">
                  9344828072
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gold-400 shrink-0" />
                <a
                  href="mailto:nitheeshyuvaraj07@gmail.com"
                  className="hover:text-gold-400 transition break-all"
                >
                  nitheeshyuvaraj07@gmail.com
                </a>
              </li>
              <li className="pt-2 flex flex-wrap gap-4 text-xs">
                <Link to="/privacy-policy" className="text-white/70 hover:text-gold-400 underline underline-offset-4">
                  {t('footer.privacyPolicy')}
                </Link>
                <Link to="/terms" className="text-white/70 hover:text-gold-400 underline underline-offset-4">
                  {t('footer.terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 bg-navy-950/95">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-white/60 sm:px-6 lg:px-8">
            <span>
              © {new Date().getFullYear()} {t('brand.name')}. {t('footer.rights')}
            </span>
            <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-gold-400/85 hover:text-gold-400 transition">
              <Lock className="h-3.5 w-3.5" />
              {t('nav.adminPortal')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
