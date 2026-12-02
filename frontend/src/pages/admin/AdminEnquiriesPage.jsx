import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Mail, Search, Trash2 } from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import {
  deleteAdminEnquiry,
  getAdminEnquiries,
  updateAdminEnquiryStatus,
} from '../../services/adminService';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminEnquiriesPage() {
  const { t } = useLanguage();
  const [enquiries, setEnquiries] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminEnquiries({
        status,
        search: search.trim(),
        limit: 50,
      });
      setEnquiries(res.enquiries || []);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  async function toggleStatus(enq) {
    const next = enq.status === 'pending' ? 'resolved' : 'pending';
    await updateAdminEnquiryStatus(enq._id, next);
    await loadEnquiries();
  }

  async function handleDelete(enq) {
    if (!window.confirm(`Delete enquiry from "${enq.name}"?`)) return;
    await deleteAdminEnquiry(enq._id);
    await loadEnquiries();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Reader & Author Inbox"
        title={t('admin.enquiriesTitle')}
        subtitle="Review contact form enquiries and mark resolved requests"
        icon={Mail}
      />

      <div className="grid items-center gap-3 rounded-xl border border-navy-900/10 bg-white p-4 shadow-sm sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by sender name, email, or subject..."
            className="w-full rounded-md border border-navy-900/15 bg-ivory/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-navy-900 focus:bg-white"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-navy-900/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-navy-900 focus:bg-white"
        >
          <option value="">All Enquiries</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-lg bg-white p-8 text-center text-sm text-navy-800/65">
            Loading enquiries...
          </div>
        ) : enquiries.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center text-sm text-navy-800/65">
            No enquiries received yet.
          </div>
        ) : (
          enquiries.map((enq) => (
            <div
              key={enq._id}
              className="rounded-lg border border-navy-900/10 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy-900/10 pb-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-navy-900">
                    {enq.subject}
                  </h2>
                  <p className="text-xs text-navy-800/75">
                    From <strong>{enq.name}</strong> · Mobile: {enq.mobile} · Email:{' '}
                    {enq.email} · {new Date(enq.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(enq)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                      enq.status === 'resolved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {enq.status === 'resolved' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolved
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5" />
                        Pending
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(enq)}
                    className="rounded p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete enquiry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-navy-800/85">
                {enq.message}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
