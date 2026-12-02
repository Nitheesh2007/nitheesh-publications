export default function AdminPageHeader({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  action = null,
}) {
  return (
    <div className="animate-fade-up relative overflow-hidden rounded-xl border border-gold-400/30 bg-gradient-to-br from-[#061021] via-[#0d1f3d] to-[#1a1026] text-white shadow-md">
      <div className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-50" />
      <div
        className="animate-orb-a pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-30 blur-2xl"
        style={{ background: 'radial-gradient(circle, #d9b64e 0%, transparent 70%)' }}
      />
      <div className="gold-shimmer-bar relative h-0.5 w-full opacity-90" />
      <div className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7">
        <div className="flex items-center gap-4 min-w-0">
          {Icon && (
            <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold-400/35 bg-navy-900 text-gold-400 shadow-inner">
              <Icon className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
              {eyebrow}
            </p>
            <h1 className="mt-0.5 font-serif text-2xl font-bold text-white sm:text-3xl truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs text-white/70">{subtitle}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}
