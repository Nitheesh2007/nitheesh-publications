import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Lock,
  RefreshCw,
  Server,
  UserPlus,
} from 'lucide-react';
import { checkApiHealth } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function FoundationCheckPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchHealth() {
    setLoading(true);
    setError('');
    try {
      const data = await checkApiHealth();
      setHealth(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to connect to the backend API.'
      );
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-lg border border-navy-900/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy-900/10 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              Platform Status · Phase 2 Active
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              NITHEESH PUBLICATIONS
            </h1>
            <p className="mt-2 text-sm text-navy-800/75">
              Authentication, role-based access control, and API connectivity status.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchHealth}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
        </div>

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">Backend Connection Failed</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-navy-900/10 bg-ivory p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Server className="h-4 w-4 text-gold-600" />
                Backend API Server
              </span>
              {health?.success ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Online
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {loading ? 'Checking...' : 'Offline'}
                </span>
              )}
            </div>
            <dl className="mt-4 space-y-2 text-xs text-navy-800/80">
              <div className="flex justify-between">
                <dt>Service</dt>
                <dd className="font-medium text-navy-900">{health?.service || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Current Session</dt>
                <dd className="font-medium text-navy-900">
                  {user ? `${user.name} (${user.role})` : 'Guest Visitor'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-md border border-navy-900/10 bg-ivory p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Database className="h-4 w-4 text-gold-600" />
                MongoDB Atlas
              </span>
              {health?.database?.connected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {loading ? 'Checking...' : health?.database?.state || 'Not Connected'}
                </span>
              )}
            </div>
            <dl className="mt-4 space-y-2 text-xs text-navy-800/80">
              <div className="flex justify-between">
                <dt>Connection State</dt>
                <dd className="font-medium capitalize text-navy-900">
                  {health?.database?.state || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Database Name</dt>
                <dd className="font-medium text-navy-900">
                  {health?.database?.name || 'Pending URI configuration'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-navy-900/10 pt-6">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            <UserPlus className="h-4 w-4 text-gold-400" />
            Reader Registration
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-md border border-navy-900/20 bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:border-gold-500"
          >
            Reader Login
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 rounded-md border border-gold-500/50 bg-gold-100 px-4 py-2 text-sm font-medium text-navy-900 hover:bg-gold-400/30"
          >
            <Lock className="h-4 w-4 text-gold-600" />
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
