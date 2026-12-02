import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Scissors,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  const navItems = [
    { to: '/admin', label: t('admin.navOverview'), icon: LayoutDashboard, end: true },
    { to: '/admin/books', label: t('admin.navBooks'), icon: BookOpen },
    { to: '/admin/categories', label: t('admin.navCategories'), icon: FolderKanban },
    { to: '/admin/launching-ceremony', label: t('admin.navLaunchingCeremony'), icon: Scissors },
    { to: '/admin/ceremony', label: t('admin.navCeremony'), icon: SlidersHorizontal },
    { to: '/admin/readers', label: t('admin.navReaders'), icon: Users },
    { to: '/admin/reviews', label: t('admin.navReviews'), icon: MessageSquare },
    { to: '/admin/enquiries', label: t('admin.navEnquiries'), icon: Mail },
    { to: '/admin/statistics', label: t('admin.navStatistics'), icon: BarChart3 },
  ];

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-gold-500 text-navy-950 font-semibold shadow-sm'
        : 'text-white/80 hover:bg-white/10 hover:text-white hover:translate-x-1'
    }`;

  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between gap-2 border-b border-navy-900/10 bg-navy-900 px-4 py-3 text-white lg:hidden">
        <BrandLogo variant="light" showTagline={false} compact className="flex-1 min-w-0" />
        <div className="flex items-center gap-1.5 shrink-0">
          <ThemeSwitcher variant="light" compact />
          <LanguageSwitcher variant="light" />
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle admin sidebar"
            className="rounded-md border border-white/15 p-2 text-white cursor-pointer"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 overflow-hidden bg-navy-950 text-white flex flex-col border-r border-gold-400/15 transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="gold-shimmer-bar h-0.5 w-full opacity-80" />
        <div className="border-b border-white/10 px-4 py-5 space-y-3">
          <BrandLogo variant="light" showTagline={false} compact />
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-400">
            {t('admin.controlCenter')}
          </p>
          <div className="flex items-center justify-between gap-2">
            <LanguageSwitcher variant="light" />
            <ThemeSwitcher variant="light" compact />
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={linkClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="rounded-md bg-navy-900/80 px-3 py-2.5 text-xs">
            <p className="font-semibold text-white">{user?.name}</p>
            <p className="text-white/60 truncate">{user?.email || user?.username}</p>
          </div>
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t('admin.viewPublic')}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-red-600/90 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t('admin.logoutAdmin')}
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
