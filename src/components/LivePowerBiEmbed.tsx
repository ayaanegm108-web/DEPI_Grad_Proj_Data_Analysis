import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart2,
  BarChart3,
  ExternalLink,
  Info,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n';
import { CITIZEN_2026_CORE } from '../data/citizen2026Baseline';

export type PowerBiDashboardMode = 'live' | 'hist' | 'agency' | 'temporal';

export const POWERBI_DASHBOARDS: Record<
  PowerBiDashboardMode,
  {
    url: string;
    directUrl: string;
    tier: 'citizen' | 'official';
    labelAr: string;
    labelEn: string;
    descAr: string;
    descEn: string;
  }
> = {
  live: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=53be7901702a7c4c9e90&navContentPaneEnabled=false&filterPaneEnabled=false',
    directUrl:
      'https://app.powerbi.com/groups/me/reports/bb4e097f-f447-4f58-ab86-4e659abb9bd0/53be7901702a7c4c9e90?experience=power-bi',
    tier: 'citizen',
    labelAr: 'البلاغات المباشرة (Web Live)',
    labelEn: 'Web Live (Real-Time Feed)',
    descAr:
      'عرض تفاعلي مباشر للبلاغات الواردة حديثاً عبر بوابة المواطنين على الويب.',
    descEn:
      'Live interactive view of newly submitted citizen reports coming from the web portal.',
  },
  hist: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=ad3fe84405ba1fb98a43&navContentPaneEnabled=false&filterPaneEnabled=false',
    directUrl:
      'https://app.powerbi.com/groups/me/reports/bb4e097f-f447-4f58-ab86-4e659abb9bd0/ad3fe84405ba1fb98a43?experience=power-bi',
    tier: 'citizen',
    labelAr: 'النظرة العامة (Overview)',
    labelEn: 'Overview (Historical Dataset)',
    descAr:
      'تحليل البيانات التاريخية الأصلية لمدينة نيويورك (3,598,826 سجل موثق — 3.60M).',
    descEn:
      'Comprehensive historical analysis of original NYC 311 data (3,598,826 / 3.60M Verified Records).',
  },
  agency: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=b87c0a72811a873cbf6d&navContentPaneEnabled=false&filterPaneEnabled=false',
    directUrl:
      'https://app.powerbi.com/groups/me/reports/bb4e097f-f447-4f58-ab86-4e659abb9bd0/b87c0a72811a873cbf6d?experience=power-bi',
    tier: 'official',
    labelAr: 'أداء الجهات ومستوى الخدمة SLA',
    labelEn: 'Agency & SLA Performance',
    descAr:
      'لوحة تنفيذية للمسؤولين: مقارنة أداء الجهات الحكومية، الامتثال لهدف 85% SLA، والبلاغات المتأخرة.',
    descEn:
      'Executive Official View: Agency resolution leaderboard, 85% SLA compliance gauge, and overdue tickets.',
  },
  temporal: {
    url: 'https://app.powerbi.com/reportEmbed?reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0&autoAuth=true&pageName=50291cd32ed17c52f304&navContentPaneEnabled=false&filterPaneEnabled=false',
    directUrl:
      'https://app.powerbi.com/groups/me/reports/bb4e097f-f447-4f58-ab86-4e659abb9bd0/50291cd32ed17c52f304?experience=power-bi',
    tier: 'official',
    labelAr: 'الاتجاهات الزمنية والتنبؤ',
    labelEn: 'Temporal & Trend Analytics',
    descAr:
      'لوحة تنفيذية للمسؤولين: تحليل الذروة الشهرية وأيام الأسبوع وتوزيع البلاغات على الأحياء الخمسة.',
    descEn:
      'Executive Official View: Monthly volume trajectory, day-of-week distribution, and borough breakdown.',
  },
};

export const DEFAULT_CITY_PULSE_POWERBI_URL = POWERBI_DASHBOARDS.live.url;

interface LivePowerBiEmbedProps {
  customEmbedUrl?: string | null;
  language?: Language;
  isCitizenMode?: boolean;
  headerActions?: React.ReactNode;
  onActiveUrlChange?: (url: string) => void;
  onSwitchToBuiltIn?: () => void;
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
  onSwitchToBuiltIn,
}) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const [dashboardMode, setDashboardMode] = useState<PowerBiDashboardMode>('live');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const embedSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isCitizenMode && (dashboardMode === 'agency' || dashboardMode === 'temporal')) {
      setDashboardMode('live');
    }
  }, [isCitizenMode, dashboardMode]);

  const isCustomOverride =
    Boolean(customEmbedUrl) &&
    !Object.values(POWERBI_DASHBOARDS).some((d) => d.url === customEmbedUrl);

  const activeDashboard = POWERBI_DASHBOARDS[dashboardMode];
  const activeUrl = ensureEdgeToEdgePowerBiUrl(
    isCustomOverride && customEmbedUrl ? customEmbedUrl : activeDashboard.url
  );

  useEffect(() => {
    setIsLoaded(false);
    onActiveUrlChange?.(activeDashboard.directUrl || activeUrl);
  }, [activeUrl, activeDashboard.directUrl, onActiveUrlChange]);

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
        // fallback
      }
    }
    setIsFullscreen(true);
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
      <div className="w-full rounded-xl bg-[#0F172A] border border-slate-800 shadow-lg shadow-slate-950/25 overflow-hidden shrink-0">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#0F172A] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1E293B]/90 border border-[#38BDF8]/25 text-[#38BDF8] shrink-0">
                <BarChart2 className="w-4 h-4" />
              </span>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  {isCitizenMode
                    ? isAr
                      ? 'لوحات شفافية المواطن (City Pulse)'
                      : 'Citizen Transparency Dashboards'
                    : isAr
                    ? 'لوحة تحليلات City Pulse التنفيذية (4 صفحات)'
                    : 'Executive City Pulse Analytics (4 Dashboards)'}
                </h2>
              </div>
            </div>

            {!isCitizenMode && (
              <div className="inline-flex items-start sm:items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1E293B]/70 border border-[#38BDF8]/20 text-[11px] leading-snug text-slate-300">
                <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  {isAr
                    ? 'متاح للمسؤولين: جميع لوحات Power BI الأربعة (التنفيذية + العامة).'
                    : 'Official Workspace: All 4 Power BI dashboards unlocked.'}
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

        {!isCustomOverride && (
          <div className="px-4 sm:px-5 py-3.5 bg-[#0B1120] space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                id="btn-live"
                type="button"
                onClick={() => setDashboardMode('live')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
                onClick={() => setDashboardMode('hist')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
                <span>
                  {isCitizenMode
                    ? isAr
                      ? `النظرة العامة (${CITIZEN_2026_CORE.shortTotalLabel} سجل)`
                      : `Overview (${CITIZEN_2026_CORE.shortTotalLabel} Records)`
                    : t.historicalAnalysisBtn}
                </span>
              </button>

              {!isCitizenMode && (
                <button
                  id="btn-agency"
                  type="button"
                  onClick={() => setDashboardMode('agency')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    dashboardMode === 'agency'
                      ? 'bg-[#0284C7] text-white shadow-md shadow-sky-950/50 border border-[#38BDF8]'
                      : 'bg-[#1E293B] text-[#CBD5E1] border border-[#334155] hover:bg-[#273549] hover:text-white'
                  }`}
                >
                  <ShieldAlert
                    className={`w-4 h-4 shrink-0 ${
                      dashboardMode === 'agency' ? 'text-white' : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {isAr
                      ? POWERBI_DASHBOARDS.agency.labelAr
                      : POWERBI_DASHBOARDS.agency.labelEn}
                  </span>
                </button>
              )}

              {!isCitizenMode && (
                <button
                  id="btn-temporal"
                  type="button"
                  onClick={() => setDashboardMode('temporal')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    dashboardMode === 'temporal'
                      ? 'bg-[#0284C7] text-white shadow-md shadow-sky-950/50 border border-[#38BDF8]'
                      : 'bg-[#1E293B] text-[#CBD5E1] border border-[#334155] hover:bg-[#273549] hover:text-white'
                  }`}
                >
                  <Activity
                    className={`w-4 h-4 shrink-0 ${
                      dashboardMode === 'temporal' ? 'text-white' : 'text-teal-400'
                    }`}
                  />
                  <span>
                    {isAr
                      ? POWERBI_DASHBOARDS.temporal.labelAr
                      : POWERBI_DASHBOARDS.temporal.labelEn}
                  </span>
                </button>
              )}
            </div>

            <p
              id="dashboard-desc"
              className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed"
            >
              {dashboardMode === 'live'
                ? t.liveReportsDesc
                : dashboardMode === 'hist'
                ? isCitizenMode
                  ? isAr
                    ? `تحليل شامل لبيانات نيويورك 311 (${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق · ${CITIZEN_2026_CORE.slaCompliancePct}% SLA · ${CITIZEN_2026_CORE.resolutionRatePct}% إغلاق).`
                    : `Comprehensive historical analysis of NYC 311 data (${CITIZEN_2026_CORE.totalRequests.toLocaleString()} Verified Records · ${CITIZEN_2026_CORE.slaCompliancePct}% SLA · ${CITIZEN_2026_CORE.resolutionRatePct}% Closure).`
                  : t.historicalAnalysisDesc
                : isAr
                ? activeDashboard.descAr
                : activeDashboard.descEn}
            </p>
          </div>
        )}
      </div>

      <div
        className={`relative w-full mx-auto rounded-xl overflow-hidden bg-[#0B1120] border border-slate-800 ${
          isFullscreen ? 'flex-1 min-h-0' : 'max-w-[1400px] aspect-video'
        }`}
      >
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
                  ? `جارٍ تحميل ${activeDashboard.labelAr}...`
                  : `Loading ${activeDashboard.labelEn}...`}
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

      {/* Resilient Source Attribution & Embed Access Guidance */}
      <div className="w-full max-w-[1400px] mx-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <Info className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-[#0F172A] dark:text-white">
              {isCitizenMode
                ? isAr
                  ? `المصدر: Microsoft Power BI · ${activeDashboard.labelAr} · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel})`
                  : `Source: Microsoft Power BI · ${activeDashboard.labelEn} · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} Verified Records (${CITIZEN_2026_CORE.shortTotalLabel})`
                : isAr
                ? `المصدر: Microsoft Power BI · ${activeDashboard.labelAr} · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel})`
                : `Source: Microsoft Power BI · ${activeDashboard.labelEn} · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} Verified Records (${CITIZEN_2026_CORE.shortTotalLabel})`}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? 'إذا طلب المتصفح تسجيل الدخول إلى Microsoft أو كانت ملفات الارتباط مقيّدة للعرض المضمّن، يمكنك فتح التقرير مباشرة في Power BI أو التبديل إلى الملخص المدمج المتزامن.'
                : 'If Microsoft sign-in or browser privacy settings restrict the embedded frame, open this report directly in Power BI or switch to the synced built-in summary.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={activeDashboard.directUrl || activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.openFullReport}</span>
          </a>
          {onSwitchToBuiltIn && (
            <button
              type="button"
              onClick={onSwitchToBuiltIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#10B981]" />
              <span>
                {isAr ? 'الملخص المدمج المتزامن' : 'Synced Built-in Summary'}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};