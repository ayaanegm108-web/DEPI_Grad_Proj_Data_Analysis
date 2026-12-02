import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  MapPin,
  Radar,
  ShieldCheck,
  Navigation,
  X,
  Home,
  CheckCircle2,
  Loader2,
  LocateOff,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BoroughId, CivicTicket, Language, PageId } from '../types';
import { BOROUGH_DATA, CATEGORY_META } from '../data/nycData';
import {
  CORONA_SPARKING_WIRE_HAZARD,
  inferBoroughFromNycAddress,
  isValidFiveDigitZip,
  NYC_DEMO_LOCATIONS,
} from '../data/civicFeaturesData';
import { useCityData } from '../context/CityDataContext';
import { TRANSLATIONS } from '../i18n';
import { playSafetyAlertChime } from '../utils/alertSound';

interface ProximitySafetyRadarBannerProps {
  language: Language;
  tickets: CivicTicket[];
  onViewHazardOnMap: (ticket: CivicTicket) => void;
  onNavigate?: (page: PageId) => void;
}

export const ProximitySafetyRadarBanner: React.FC<
  ProximitySafetyRadarBannerProps
> = ({ language, onViewHazardOnMap }) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const {
    simulatedHazardActive,
    setSimulatedHazardActive,
    citizenLocation,
    radarLocationStatus,
    activeProximityHazard,
    soundMuted,
    toggleSoundMuted,
    saveHomeLocation,
    enableLiveGpsRadar,
    disableLiveGpsRadar,
    dismissLocationSetupPrompt,
  } = useCityData();

  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [quickZipError, setQuickZipError] = useState<string | null>(null);
  const lastPlayedAlertKeyRef = useRef<string | null>(null);
  const lastManualChimeAtRef = useRef<number>(0);

  // Quick inline setup form state
  const [quickBorough, setQuickBorough] = useState<BoroughId>(
    citizenLocation.homeBorough || 'queens'
  );
  const [quickAddress, setQuickAddress] = useState<string>(
    citizenLocation.homeAddress || ''
  );
  const [quickZip, setQuickZip] = useState<string>(
    citizenLocation.homeZipCode || ''
  );

  // Cycle NYC demo placeholders smoothly (defaults to Corona Queens 11368 first)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % NYC_DEMO_LOCATIONS.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, []);

  const currentPlaceholderDemo = NYC_DEMO_LOCATIONS[placeholderIdx];
  const nearestNearbyHazard = activeProximityHazard;

  const activeAlertKey = nearestNearbyHazard
    ? `${nearestNearbyHazard.ticket.id}-${nearestNearbyHazard.distanceM}`
    : null;

  useEffect(() => {
    if (simulatedHazardActive || nearestNearbyHazard) {
      setDismissedAlertKey(null);
    }
  }, [
    simulatedHazardActive,
    nearestNearbyHazard,
    citizenLocation.homeAddress,
    citizenLocation.homeZipCode,
  ]);

  // Play crisp Web Audio two-tone safety chime when a new Critical/High proximity hazard triggers
  useEffect(() => {
    if (!activeAlertKey) {
      lastPlayedAlertKeyRef.current = null;
      return;
    }
    if (dismissedAlertKey === activeAlertKey) return;
    if (lastPlayedAlertKeyRef.current !== activeAlertKey) {
      lastPlayedAlertKeyRef.current = activeAlertKey;
      const recentlyPlayedManually =
        Date.now() - lastManualChimeAtRef.current < 900;
      if (!soundMuted && !recentlyPlayedManually) {
        playSafetyAlertChime();
      }
    }
  }, [activeAlertKey, dismissedAlertKey, soundMuted]);

  const handleToggleLiveGps = async () => {
    if (citizenLocation.gpsEnabled) {
      disableLiveGpsRadar();
      setGpsFeedback(
        citizenLocation.homeConfigured
          ? isAr
            ? 'تم إيقاف GPS الحي — يتم الاعتماد الآن على عنوان المنزل المحفوظ.'
            : 'Live GPS paused — using your Saved Home Address.'
          : null
      );
      return;
    }

    setLocatingGps(true);
    setGpsFeedback(null);
    const result = await enableLiveGpsRadar();
    setLocatingGps(false);
    setDismissedAlertKey(null);
    if (!result.ok) {
      setGpsFeedback(result.message);
    }
  };

  const handleQuickZipChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 5);
    setQuickZip(digitsOnly);
    setQuickZipError(null);
    if (digitsOnly.length === 5) {
      const inferred = inferBoroughFromNycAddress(quickAddress, digitsOnly);
      if (inferred) setQuickBorough(inferred);
    }
  };

  const handleQuickAddressChange = (val: string) => {
    setQuickAddress(val);
    const inferred = inferBoroughFromNycAddress(val, quickZip);
    if (inferred) setQuickBorough(inferred);
  };

  const handleApplyDemoLocation = (demoIdx: number) => {
    const demo = NYC_DEMO_LOCATIONS[demoIdx];
    if (!demo) return;
    setQuickBorough(demo.borough);
    setQuickAddress(demo.address);
    setQuickZip(demo.zipCode);
    setQuickZipError(null);
  };

  const handleQuickSaveHome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddress.trim()) return;
    if (!isValidFiveDigitZip(quickZip)) {
      setQuickZipError(
        isAr
          ? 'يرجى إدخال رمز بريدي صحيح مكوّن من 5 أرقام (مثال: 11368).'
          : 'Please enter a valid 5-digit NYC ZIP code (e.g., 11368).'
      );
      return;
    }
    setQuickZipError(null);
    const syncedBorough =
      inferBoroughFromNycAddress(quickAddress, quickZip) ?? quickBorough;
    saveHomeLocation({
      borough: syncedBorough,
      address: quickAddress.trim(),
      zipCode: quickZip.trim(),
    });
    setGpsFeedback(null);
    setDismissedAlertKey(null);
  };

  const alertKey = nearestNearbyHazard
    ? `${nearestNearbyHazard.ticket.id}-${nearestNearbyHazard.distanceM}`
    : null;
  const showRedBanner =
    Boolean(nearestNearbyHazard) && dismissedAlertKey !== alertKey;

  const issueLabel = nearestNearbyHazard
    ? nearestNearbyHazard.ticket.id === CORONA_SPARKING_WIRE_HAZARD.id
      ? isAr
        ? 'سلك كهربائي يُصدر شراراً (Sparking utility wire)'
        : nearestNearbyHazard.ticket.title
      : isAr
      ? CATEGORY_META[nearestNearbyHazard.ticket.category].labelAr
      : nearestNearbyHazard.ticket.title ||
        CATEGORY_META[nearestNearbyHazard.ticket.category].label
    : '';

  const showQuickSetupPrompt =
    radarLocationStatus === 'disabled' &&
    !citizenLocation.setupPromptDismissed &&
    !simulatedHazardActive;

  const statusBadge =
    radarLocationStatus === 'gps_active'
      ? {
          text: isAr ? 'GPS نشط (تتبع مباشر)' : 'GPS Active (Live Tracking)',
          cls: 'bg-emerald-500/15 text-[#059669] dark:text-[#10B981] border-emerald-500/35',
          dot: 'bg-[#10B981] animate-pulse',
        }
      : radarLocationStatus === 'saved_home'
      ? {
          text: isAr ? 'استخدام عنوان المنزل المحفوظ' : 'Using Saved Home Address',
          cls: 'bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8] border-sky-500/35',
          dot: 'bg-[#38BDF8]',
        }
      : {
          text: isAr ? 'الموقع غير مفعّل' : 'Location Disabled',
          cls: 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700',
          dot: 'bg-slate-400',
        };

  return (
    <div className="space-y-3">
      {/* Compact, non-intrusive Proximity Radar Control Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
              nearestNearbyHazard
                ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30'
                : radarLocationStatus === 'disabled'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                : 'bg-emerald-500/15 text-[#059669] dark:text-[#10B981] border border-emerald-500/30'
            }`}
          >
            {nearestNearbyHazard ? (
              <Radar className="w-4 h-4 animate-pulse" />
            ) : radarLocationStatus === 'disabled' ? (
              <LocateOff className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0F172A] dark:text-white flex items-center gap-2 flex-wrap">
              <span>{t.radarLabel}</span>
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusBadge.cls}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                <span>{statusBadge.text}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {nearestNearbyHazard
                ? `${issueLabel} · ${nearestNearbyHazard.distanceM}m · ${nearestNearbyHazard.ticket.address}`
                : radarLocationStatus === 'saved_home'
                ? `${citizenLocation.homeAddress}${citizenLocation.homeZipCode ? `, ${citizenLocation.homeZipCode}` : ''} · ${t.radarClearMsg}`
                : radarLocationStatus === 'gps_active'
                ? `${t.radarClearMsg}`
                : isAr
                ? 'احفظ عنوان منزلك أو فعّل GPS الحي لتشغيل تنبيهات القرب ضمن 200 متر.'
                : 'Save your Home Address or enable Live GPS to activate real-time 200m hazard alerts.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Privacy-First Live GPS Safety Radar Toggle */}
          <button
            type="button"
            onClick={() => void handleToggleLiveGps()}
            disabled={locatingGps}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
              citizenLocation.gpsEnabled
                ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-700'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#0284C7] dark:hover:text-[#38BDF8]'
            }`}
          >
            {locatingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span>
              {citizenLocation.gpsEnabled
                ? isAr
                  ? 'GPS الحي مفعّل'
                  : 'Live GPS Enabled'
                : isAr
                ? 'تفعيل رادار GPS الحي'
                : 'Enable Live GPS Safety Radar'}
            </span>
          </button>

          {/* Demo Toggle: Simulate Nearby Hazard */}
          <button
            type="button"
            onClick={() => {
              const next = !simulatedHazardActive;
              setSimulatedHazardActive(next);
              if (next) {
                setDismissedAlertKey(null);
                if (!soundMuted) {
                  lastManualChimeAtRef.current = Date.now();
                  playSafetyAlertChime();
                }
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
              simulatedHazardActive
                ? 'bg-red-600 border-red-500 text-white shadow-sm shadow-red-950/30 hover:bg-red-700'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-red-400/60 hover:text-red-600 dark:hover:text-red-400'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>
              {simulatedHazardActive
                ? t.radarSimulateActive
                : t.radarSimulateToggle}
            </span>
          </button>

          {/* Compact Mute / Unmute Alert Sound Toggle */}
          <button
            type="button"
            onClick={toggleSoundMuted}
            title={soundMuted ? t.notifUnmuteSound : t.notifMuteSound}
            aria-label={soundMuted ? t.notifUnmuteSound : t.notifMuteSound}
            aria-pressed={soundMuted}
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              soundMuted
                ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                : 'border-emerald-500/35 bg-emerald-500/10 text-[#059669] dark:text-[#10B981] hover:bg-emerald-500/20'
            }`}
          >
            {soundMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Graceful GPS fallback / permission feedback */}
      {gpsFeedback && (
        <div className="rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/35 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
          <span>{gpsFeedback}</span>
          <button
            type="button"
            onClick={() => setGpsFeedback(null)}
            className="p-0.5 text-amber-700 dark:text-amber-300 hover:opacity-75 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dismissible Quick-Setup Prompt when Home Location & GPS are not yet configured */}
      {showQuickSetupPrompt && (
        <form
          onSubmit={handleQuickSaveHome}
          className="rounded-xl border border-sky-300/60 dark:border-[#38BDF8]/35 bg-sky-50/75 dark:bg-[#0D1A2D] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5">
                <Home className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white">
                  {isAr
                    ? 'إعداد سريع لموقعك السكني لتفعيل رادار السلامة (200 متر)'
                    : 'Quick Setup: Save Your Home Neighborhood for the 200m Safety Radar'}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {isAr
                    ? 'جرّب 37-18 Junction Blvd, Corona (11368) أو 880 Grand Concourse, Bronx (10451) لتجربة تنبيه الرادار المباشر.'
                    : 'Try realistic NYC demo coordinates like 37-18 Junction Blvd, Corona (Queens 11368) or 880 Grand Concourse, Bronx (10451) to trigger the live 200m Safety Radar.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissLocationSetupPrompt}
              aria-label="Dismiss home location quick setup"
              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <select
              aria-label="Home Borough"
              value={quickBorough}
              onChange={(e) => setQuickBorough(e.target.value as BoroughId)}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              {BOROUGH_DATA.map((b) => (
                <option key={b.id} value={b.id}>
                  {isAr ? b.nameAr : b.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={quickAddress}
              onChange={(e) => handleQuickAddressChange(e.target.value)}
              placeholder={currentPlaceholderDemo.address}
              required
              className="sm:col-span-5 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            />

            <input
              type="text"
              inputMode="numeric"
              value={quickZip}
              onChange={(e) => handleQuickZipChange(e.target.value)}
              placeholder={currentPlaceholderDemo.zipCode}
              maxLength={5}
              required
              className={`sm:col-span-2 px-3 py-2 text-xs font-mono-tabular rounded-lg border bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white ${
                quickZipError
                  ? 'border-red-500 ring-1 ring-red-500/40'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            />

            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ' : 'Save Home'}</span>
            </button>
          </div>

          {quickZipError && (
            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
              {quickZipError}
            </p>
          )}

          {/* One-Click Realistic NYC Demo Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-700 dark:text-[#38BDF8]">
              <Sparkles className="w-3 h-3" />
              <span>{isAr ? 'عناوين تجريبية سريعة:' : 'Quick NYC Radar Demos:'}</span>
            </span>
            {NYC_DEMO_LOCATIONS.map((demo, idx) => (
              <button
                key={demo.id}
                type="button"
                onClick={() => handleApplyDemoLocation(idx)}
                className="px-2.5 py-1 rounded-md border border-sky-300/60 dark:border-[#38BDF8]/30 bg-white/80 dark:bg-[#090D16] text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#10B981] hover:text-[#059669] dark:hover:text-[#10B981] transition-colors cursor-pointer"
              >
                {isAr ? demo.labelAr : demo.labelEn}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Sleek Slide-In Red Proximity Alert Banner */}
      {showRedBanner && nearestNearbyHazard && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/70 dark:border-red-500/60 bg-red-50 dark:bg-red-950/75 text-red-950 dark:text-red-100 px-4 sm:px-5 py-3.5 shadow-lg shadow-red-950/15 dark:shadow-red-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-300"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-600 text-white shrink-0 shadow-sm">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold leading-snug">
                ⚠️ {t.radarSafetyAlertPrefix}{' '}
                <span className="underline decoration-red-400/70 underline-offset-2">
                  {issueLabel}
                </span>{' '}
                {t.radarReportedWithin}{' '}
                <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-red-600/15 dark:bg-red-500/25 text-red-800 dark:text-red-200">
                  {nearestNearbyHazard.distanceM}
                </span>{' '}
                {t.radarMetersAvoid}
              </p>
              <p className="mt-0.5 text-[11px] text-red-800/80 dark:text-red-200/80 truncate">
                {nearestNearbyHazard.ticket.id} · {nearestNearbyHazard.ticket.address} ·{' '}
                {nearestNearbyHazard.ticket.agency}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onViewHazardOnMap(nearestNearbyHazard.ticket)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t.radarViewOnMap}</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissedAlertKey(alertKey)}
              aria-label="Dismiss safety alert"
              className="p-1.5 rounded-lg text-red-700 dark:text-red-300 hover:bg-red-200/60 dark:hover:bg-red-900/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
