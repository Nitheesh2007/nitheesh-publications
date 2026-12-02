import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Download,
  Heart,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import useCountUp from '../../hooks/useCountUp';
import { getAdminDashboard } from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

function StatMetricCard({ label, value, loading, icon: Icon, index }) {
  const numVal = typeof value === 'number' ? value : Number(value ?? 0);
  const isFloat = !Number.isInteger(numVal);
  const animated = useCountUp(loading ? null : isFloat ? Math.round(numVal * 10) : numVal);

  const display = loading
    ? '—'
    : isFloat && typeof animated === 'number'
    ? (animated / 10).toFixed(1)
    : animated;

  return (
    <div
      style={{ animationDelay: `${index * 55}ms` }}
      className="animate-fade-up group flex h-full flex-col justify-between rounded-xl border border-navy-900/10 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-md"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-navy-800/70">
          {label}
        </span>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ivory border border-gold-500/25 text-gold-600 transition-colors group-hover:bg-navy-900 group-hover:text-gold-400">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 font-serif text-3xl font-bold tabular-nums text-navy-900">
        {display}
      </p>
    </div>
  );
}

export default function AdminStatisticsPage() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminDashboard()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const ov = data?.overview || {};
  const charts = data?.charts || {};

  const metricCards = [
    { label: 'Total Readers', value: ov.registeredReaders, icon: Users },
    { label: 'Daily Registrations', value: ov.dailyRegistrations, icon: Calendar },
    { label: 'Monthly Registrations', value: ov.monthlyRegistrations, icon: TrendingUp },
    { label: 'Total Downloads', value: ov.totalDownloads, icon: Download },
    { label: 'Daily Downloads', value: ov.dailyDownloads, icon: Download },
    { label: 'Active Visitors', value: ov.activeVisitors, icon: Activity },
    { label: 'Overall Avg Rating', value: ov.overallAverageRating, icon: Star },
    { label: 'Pending Enquiries', value: ov.pendingEnquiries, icon: Heart },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Real-Time Analytics"
        title={t('admin.statsTitle')}
        subtitle="Daily and monthly activity across readers, downloads, ratings, and live presence"
        icon={BarChart3}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((m, idx) => (
          <StatMetricCard
            key={m.label}
            label={m.label}
            value={m.value}
            loading={loading}
            icon={m.icon}
            index={idx}
          />
        ))}
      </div>

      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <div className="animate-fade-up flex h-full flex-col rounded-xl border border-navy-900/10 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-navy-900 border-b border-navy-900/10 pb-3">
            Most Popular Books (Downloads)
          </h2>
          {(charts.mostDownloadedBooks || []).length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-xs text-navy-800/60">
              No download data yet.
            </div>
          ) : (
            <ul className="mt-3 flex-1 divide-y divide-navy-900/10 text-sm">
              {(charts.mostDownloadedBooks || []).map((b) => (
                <li key={b._id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium text-navy-900 truncate">{b.title}</span>
                  <span className="rounded-full bg-ivory px-2.5 py-0.5 text-xs font-semibold tabular-nums text-navy-900 shrink-0">
                    {b.downloadCount} downloads
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="animate-fade-up delay-100 flex h-full flex-col rounded-xl border border-navy-900/10 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-navy-900 border-b border-navy-900/10 pb-3">
            Most Liked Books
          </h2>
          {(charts.mostLikedBooks || []).length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-xs text-navy-800/60">
              No likes recorded yet.
            </div>
          ) : (
            <ul className="mt-3 flex-1 divide-y divide-navy-900/10 text-sm">
              {(charts.mostLikedBooks || []).map((b) => (
                <li key={b._id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium text-navy-900 truncate">{b.title}</span>
                  <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-navy-900 shrink-0">
                    {b.likeCount} likes
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
