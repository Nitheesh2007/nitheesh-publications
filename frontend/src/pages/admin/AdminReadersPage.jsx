import { useCallback, useEffect, useState } from 'react';
import { Eye, Search, ShieldAlert, ShieldCheck, Users, X } from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  getAdminReaderDetail,
  getAdminReaders,
  updateAdminReaderStatus,
} from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminReadersPage() {
  const { t } = useLanguage();
  const [readers, setReaders] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [states, setStates] = useState([]);
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  const loadReaders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminReaders({
        search: search.trim(),
        district,
        state,
        limit: 50,
      });
      setReaders(res.readers || []);
      setDistricts(res.filters?.districts || []);
      setStates(res.filters?.states || []);
    } finally {
      setLoading(false);
    }
  }, [search, district, state]);

  useEffect(() => {
    loadReaders();
  }, [loadReaders]);

  async function openDetail(id) {
    const res = await getAdminReaderDetail(id);
    setDetail(res);
  }

  async function toggleStatus(reader) {
    const next = reader.status === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`Set "${reader.name}" account status to ${next}?`)) return;
    await updateAdminReaderStatus(reader._id, next);
    await loadReaders();
    if (detail?.reader?._id === reader._id) {
      await openDetail(reader._id);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Community Directory"
        title={t('admin.readersTitle')}
        subtitle="Search registered readers, inspect download & review activity, and manage access"
        icon={Users}
      />

      <div className="grid items-center gap-3 rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or mobile..."
            className="w-full rounded-md border border-navy-900/15 bg-ivory/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={state}
          onChange={(e) => setState(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All States</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-navy-900/10 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-navy-800/65">
            Loading readers...
          </div>
        ) : readers.length === 0 ? (
          <div className="p-8 text-center text-sm text-navy-800/65">
            No registered readers match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-900/10 bg-ivory text-xs uppercase text-navy-800/70">
                <tr>
                  <th className="px-4 py-3">Reader</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-900/10">
                {readers.map((r) => (
                  <tr key={r._id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3 font-semibold text-navy-900">{r.name}</td>
                    <td className="px-4 py-3">{r.mobile}</td>
                    <td className="px-4 py-3 text-xs text-navy-800/80">
                      {r.district}, {r.state}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-800/70">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          r.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(r._id)}
                          className="inline-flex items-center gap-1 rounded border border-navy-900/15 px-2.5 py-1 text-xs font-medium text-navy-900 hover:border-gold-500 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(r)}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            r.status === 'active'
                              ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {r.status === 'active' ? (
                            <>
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Suspend
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Activate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reader History Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between border-b border-navy-900/10 pb-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-navy-900">
                  {detail.reader.name}
                </h2>
                <p className="text-xs text-navy-800/70">
                  +91 {detail.reader.mobile} · {detail.reader.district}, {detail.reader.state}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded p-1 text-navy-800/60 hover:text-navy-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-navy-900">
                Download History ({detail.downloads.length})
              </h3>
              {detail.downloads.length === 0 ? (
                <p className="mt-1 text-xs text-navy-800/65">No downloads yet.</p>
              ) : (
                <ul className="mt-2 max-h-40 overflow-y-auto divide-y divide-navy-900/10 text-xs">
                  {detail.downloads.map((d) => (
                    <li key={d._id} className="flex justify-between py-2">
                      <span className="font-medium text-navy-900">
                        {d.bookId?.title || 'Book'} ({d.language})
                      </span>
                      <span className="text-navy-800/65">
                        {new Date(d.downloadedAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-navy-900">
                Reviews ({detail.reviews.length})
              </h3>
              {detail.reviews.length === 0 ? (
                <p className="mt-1 text-xs text-navy-800/65">No reviews yet.</p>
              ) : (
                <ul className="mt-2 max-h-40 overflow-y-auto space-y-2 text-xs">
                  {detail.reviews.map((rev) => (
                    <li key={rev._id} className="rounded bg-ivory p-2.5">
                      <div className="flex justify-between font-semibold text-navy-900">
                        <span>{rev.bookId?.title || 'Book'}</span>
                        <span>{rev.rating} / 5 ({rev.status})</span>
                      </div>
                      <p className="mt-1 text-navy-800/80">{rev.reviewText}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
