import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-ivory p-6">
      <div className="mx-auto max-w-4xl rounded-lg border border-navy-900/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-900/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              NITHEESH PUBLICATIONS Admin
            </p>
            <h1 className="font-serif text-2xl font-bold text-navy-900">
              Admin Session Verified: {user?.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
