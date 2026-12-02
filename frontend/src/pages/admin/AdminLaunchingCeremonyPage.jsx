import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
} from 'lucide-react';
import AdminPageHeader from '../../components/AdminPageHeader';
import LaunchCeremonySection from '../../components/LaunchCeremonySection';
import {
  cutCeremonyRibbonApi,
  getAdminCeremony,
  resetCeremonyRibbonApi,
} from '../../services/adminService';

/**
 * Dedicated Admin "Lauching Ceremony" module: displays launching person details
 * identically to the public showcase alongside the interactive scissor-drag
 * ribbon cutting stage.
 */
export default function AdminLaunchingCeremonyPage() {
  const [ceremony, setCeremony] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingRibbon, setTogglingRibbon] = useState(false);
  const [justCutBurst, setJustCutBurst] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  const loadCeremony = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminCeremony();
      setCeremony(res?.ceremony || null);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load launching ceremony.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCeremony();
  }, [loadCeremony]);

  async function handleCutRibbon() {
    setAlert({ type: '', message: '' });
    setTogglingRibbon(true);
    try {
      const res = await cutCeremonyRibbonApi();
      setJustCutBurst(true);
      setCeremony(res?.ceremony || null);
      setAlert({
        type: 'success',
        message: res.message || 'Ribbon cut! First book officially published.',
      });
      setTimeout(() => setJustCutBurst(false), 3600);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to cut ribbon.',
      });
    } finally {
      setTogglingRibbon(false);
    }
  }

  async function handleResetRibbon() {
    setAlert({ type: '', message: '' });
    setTogglingRibbon(true);
    try {
      const res = await resetCeremonyRibbonApi();
      setCeremony(res?.ceremony || null);
      setAlert({
        type: 'success',
        message: res.message || 'Ribbon reset for upcoming launch ceremony.',
      });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Unable to reset ribbon.',
      });
    } finally {
      setTogglingRibbon(false);
    }
  }

  const stageFooterSlot = (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs">
        <span
          className={`rounded-full px-2.5 py-0.5 font-semibold ${
            ceremony?.ribbonCut
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
              : 'bg-gold-500/20 text-gold-400 border border-gold-400/40'
          }`}
        >
          {ceremony?.ribbonCut ? 'Ribbon Cut · Published' : 'Sealed for Ceremony'}
        </span>
      </div>

      {ceremony?.ribbonCut && (
        <button
          type="button"
          disabled={togglingRibbon}
          onClick={handleResetRibbon}
          className="inline-flex items-center gap-2 rounded-lg border border-gold-400/50 bg-navy-900 px-4 py-2 text-xs font-semibold text-gold-400 transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Re-stage / Reset Ribbon
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Admin Ceremonial Unveiling Stage"
        title="Lauching Ceremony"
        subtitle="Review the launching person details and drag the ceremonial scissor onto the silk ribbon to cut & publish the first book."
        icon={Scissors}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/ceremony"
              className="inline-flex items-center gap-2 rounded-lg border border-navy-900/15 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-xs transition hover:border-gold-500"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-gold-600" />
              Ceremony Settings & Promo
            </Link>
            {ceremony?.ribbonCut && (
              <button
                type="button"
                disabled={togglingRibbon}
                onClick={handleResetRibbon}
                className="inline-flex items-center gap-2 rounded-lg border border-gold-400/50 bg-navy-900 px-4 py-2 text-xs font-semibold text-gold-400 transition hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-stage Ribbon
              </button>
            )}
          </div>
        }
      />

      {alert.message && (
        <div
          className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-sm ${
            alert.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {alert.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <span>{alert.message}</span>
        </div>
      )}

      <LaunchCeremonySection
        ceremony={ceremony}
        loading={loading}
        embeddedInAdmin
        allowKnifeDrag
        justCutBurst={justCutBurst}
        onKnifeDropCut={handleCutRibbon}
        stageFooterSlot={stageFooterSlot}
        showPromoShowcase={false}
      />
    </div>
  );
}
