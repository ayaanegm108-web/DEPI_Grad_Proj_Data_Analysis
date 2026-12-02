import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  BarChart3,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Radio,
} from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n';

export type PowerBiDashboardMode = 'live' | 'hist';

export const POWERBI_DASHBOARDS: Record<
  PowerBiDashboardMode,
  {
    url: string;
    labelAr: string;
    labelEn: string;
    descAr: string;
    descEn: string;
  }
> = {
  live: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=53be7901702a7c4c9e90&navContentPaneEnabled=false&filterPaneEnabled=false',
    labelAr: 'البلاغات المباشرة (عرض تجريبي حي)',
    labelEn: 'Live Reports (Real-Time Demo)',
    descAr:
      'عرض تفاعلي مباشر للبلاغات الواردة حديثاً عبر بوابة المواطنين على الويب.',
    descEn:
      'Live interactive view of newly submitted citizen reports coming from the web portal.',
  },
  hist: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=ad3fe84405ba1fb98a43&navContentPaneEnabled=false&filterPaneEnabled=false',
    labelAr: 'التحليل التاريخي الشامل (البيانات الأصلية)',
    labelEn: 'Comprehensive Historical Analysis (Original Dataset)',
    descAr:
      'تحليل البيانات التاريخية الأصلية لمدينة نيويورك (أكثر من 618 ألف سجل موثق).',
    descEn:
      'Comprehensive historical analysis of original NYC 311 data (over 618K validated records).',
  },
};

export const DEFAULT_CITY_PULSE_POWERBI_URL = POWERBI_DASHBOARDS.live.url;

interface LivePowerBiEmbedProps {
  customEmbedUrl?: string | null;
  language?: Language;
  isCitizenMode?: boolean;
  headerActions?: React.ReactNode;
  onActiveUrlChange?: (url: string) => void;
}

function ensureEdgeToEdgePowerBiUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('powerbi.com')) {
      if (!parsed.searchParams.has('navContentPaneEnabled')) {
        parsed.searchParams.set('navContentPaneEnabled', 'false');
      }
      if (!parsed.searchParams.has('filterPaneEnabled')) {
        parsed.searchParams.set('filterPaneEnabled', 'false');
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export const LivePowerBiEmbed: React.FC<LivePowerBiEmbedProps> = ({
  customEmbedUrl = null,
  language = 'en',
  isCitizenMode = false,
  headerActions,
  onActiveUrlChange,
}) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const [dashboardMode, setDashboardMode] = useState<PowerBiDashboardMode>('live');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const embedSectionRef = useRef<HTMLElement | null>(null);

  const isCustomOverride =
    Boolean(customEmbedUrl) &&
    customEmbedUrl !== POWERBI_DASHBOARDS.live.url &&
    customEmbedUrl !== POWERBI_DASHBOARDS.hist.url;

  const activeDashboard = POWERBI_DASHBOARDS[dashboardMode];
  const activeUrl = ensureEdgeToEdgePowerBiUrl(
    isCustomOverride && customEmbedUrl ? customEmbedUrl : activeDashboard.url
  );

  useEffect(() => {
    setIsLoaded(false);
    onActiveUrlChange?.(activeUrl);
  }, [activeUrl, onActiveUrlChange]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = async () => {
    if (isFullscreen) {
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // fallback below
        }
      }
      setIsFullscreen(false);
      return;
    }

    const el = embedSectionRef.current;
    if (el && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        setIsFullscreen(true);
        return;
      } catch {
        // Fallback to viewport-overlay fullscreen if iframe/sandbox restricts native Fullscreen API
      }
    }
    setIsFullscreen(true);
  };

  const handleSwitchDashboard = (mode: PowerBiDashboardMode) => {
    setDashboardMode(mode);
  };

  return (
    <section
      ref={embedSectionRef}
      aria-label="Live City Pulse Analytics Power BI Dashboard"
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#090D16] p-4 sm:p-6 flex flex-col gap-3 overflow-hidden'
          : 'w-full max-w-[1400px] mx-auto space-y-3'
      }
    >
      {/* Minimal Dark-Themed Header Bar + Mode Switcher */}
      <div className="w-full rounded-xl bg-[#0F172A] border border-slate-800 shadow-lg shadow-slate-950/25 overflow-hidden shrink-0">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#0F172A] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1E293B]/90 border border-[#38BDF8]/25 text-[#38BDF8] shrink-0">
                <BarChart2 className="w-4 h-4" />
              </span>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  {isAr ? 'لوحة تحليلات City Pulse الحية' : 'Live City Pulse Analytics'}
                </h2>
              </div>
            </div>

            {/* Authentication Helper Note (hidden for Citizens to keep UI clean) */}
            {!isCitizenMode && (
              <div className="inline-flex items-start sm:items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1E293B]/70 border border-[#38BDF8]/20 text-[11px] leading-snug text-slate-300">
                <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  {isAr
                    ? 'سجّل الدخول بحساب Microsoft المؤسسي المصرح به عند الطلب لعرض البيانات التفاعلية المباشرة.'
                    : 'Sign in with an authorized organizational Microsoft account if prompted to view live interactive data.'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/80 text-xs font-medium text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#38BDF8] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              )}
              <span>
                {isFullscreen
                  ? isAr
                    ? 'إنهاء ملء الشاشة'
                    : 'Exit Full Screen'
                  : isAr
                  ? 'ملء الشاشة'
                  : 'Full Screen'}
              </span>
            </button>
            {headerActions}
          </div>
        </div>

        {/* Dashboard Mode Switcher Buttons & Dynamic Description */}
        {!isCustomOverride && (
          <div className="px-4 sm:px-5 py-3.5 bg-[#0B1120] space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                id="btn-live"
                type="button"
                onClick={() => handleSwitchDashboard('live')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  dashboardMode === 'live'
                    ? 'bg-[#10B981] text-white shadow-md shadow-emerald-950/50 border border-[#10B981]'
                    : 'bg-[#1E293B] text-[#CBD5E1] border border-[#334155] hover:bg-[#273549] hover:text-white'
                }`}
              >
                <Radio
                  className={`w-4 h-4 shrink-0 ${
                    dashboardMode === 'live' ? 'text-white' : 'text-rose-400'
                  }`}
                />
                <span>{t.liveReportsBtn}</span>
              </button>

              <button
                id="btn-hist"
                type="button"
                onClick={() => handleSwitchDashboard('hist')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  dashboardMode === 'hist'
                    ? 'bg-[#10B981] text-white shadow-md shadow-emerald-950/50 border border-[#10B981]'
                    : 'bg-[#1E293B] text-[#CBD5E1] border border-[#334155] hover:bg-[#273549] hover:text-white'
                }`}
              >
                <BarChart3
                  className={`w-4 h-4 shrink-0 ${
                    dashboardMode === 'hist' ? 'text-white' : 'text-[#38BDF8]'
                  }`}
                />
                <span>{t.historicalAnalysisBtn}</span>
              </button>
            </div>

            <p
              id="dashboard-desc"
              className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed"
            >
              {dashboardMode === 'live' ? t.liveReportsDesc : t.historicalAnalysisDesc}
            </p>
          </div>
        )}
      </div>

      {/* Strict 16:9 Responsive Edge-to-Edge Power BI Container (or flex-1 in Full-Screen) */}
      <div
        className={`relative w-full mx-auto rounded-xl overflow-hidden bg-[#0B1120] border border-slate-800 ${
          isFullscreen ? 'flex-1 min-h-0' : 'max-w-[1400px] aspect-video'
        }`}
      >
        {/* Loading Skeleton & Sky-Blue Spinner Behind Iframe */}
        <div
          aria-hidden={isLoaded}
          className={`absolute inset-0 z-0 flex flex-col justify-between p-5 sm:p-6 bg-[#0B1120] transition-opacity duration-500 ${
            isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 opacity-60">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-14 sm:h-16 rounded-lg bg-[#1E293B]/75 border border-[#1E293B] animate-pulse"
              />
            ))}
          </div>

          <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
            <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-[#1E293B]/80 border border-[#38BDF8]/30 shadow-lg shadow-sky-950/40">
              <Loader2 className="w-6 h-6 text-[#38BDF8] animate-spin" />
            </div>
            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-semibold text-white">
                {isAr
                  ? dashboardMode === 'live'
                    ? 'جارٍ تحميل لوحة البلاغات المباشرة...'
                    : 'جارٍ تحميل التحليل التاريخي الشامل...'
                  : dashboardMode === 'live'
                  ? 'Loading Live Citizen Reports Dashboard...'
                  : 'Loading Comprehensive Historical Analysis...'}
              </p>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'الاتصال بخدمة Microsoft Power BI'
                  : 'Connecting to Microsoft Power BI interactive report'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 opacity-50">
            <div className="sm:col-span-7 h-24 sm:h-32 rounded-lg bg-[#1E293B]/70 border border-[#1E293B] animate-pulse" />
            <div className="sm:col-span-5 h-24 sm:h-32 rounded-lg bg-[#1E293B]/70 border border-[#1E293B] animate-pulse" />
          </div>
        </div>

        {/* Edge-to-Edge Embedded Power BI Interactive Iframe */}
        <iframe
          id="pbi-frame"
          title="City Pulse - Power BI Analytics Dashboard"
          src={activeUrl}
          frameBorder="0"
          allowFullScreen
          onLoad={() => setIsLoaded(true)}
          className={`relative z-10 w-full h-full block border-0 transition-opacity duration-500 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </section>
  );
};
