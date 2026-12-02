import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Link2,
  RotateCcw,
  AlertCircle,
  BarChart2,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { AppRole, BoroughId, CivicTicket, Language } from '../types';
import { useCityData } from '../context/CityDataContext';
import {
  DEFAULT_CITY_PULSE_POWERBI_URL,
  LivePowerBiEmbed,
} from '../components/LivePowerBiEmbed';
import { TRANSLATIONS } from '../i18n';

interface AnalyticsHubPageProps {
  language: Language;
  activeRole: AppRole;
  onChangeRole: (role: AppRole) => void;
  tickets: CivicTicket[];
}

type StakeholderTab = 'executive' | 'dispatch' | 'equity' | 'forecast';

const PBI_STORAGE_KEY = 'citypulse_pbi_embed_url_v1';

const STAKEHOLDER_TABS: Array<{
  id: StakeholderTab;
  label: string;
  labelAr: string;
  subtitle: string;
  tier: 'official' | 'citizen';
}> = [
  {
    id: 'executive',
    label: 'Executive Overview',
    labelAr: 'الملخص التنفيذي',
    subtitle: 'Official Page 1 · Citywide 311 volume, SLA compliance, and agency resolution mix',
    tier: 'official',
  },
  {
    id: 'dispatch',
    label: 'Field Dispatch & Fleet',
    labelAr: 'العمليات الميدانية والأسطول',
    subtitle: 'Official Page 2 · Crew utilization, travel vs. wrench time, and active hazard queue',
    tier: 'official',
  },
  {
    id: 'forecast',
    label: 'Storm & Seasonal Forecast',
    labelAr: 'توقعات الطوارئ الموسمية',
    subtitle: 'Official Page 3 · 7-day flood catch-basin and downed-wire load projection',
    tier: 'official',
  },
  {
    id: 'equity',
    label: 'Citizen Transparency & Equity',
    labelAr: 'شفافية المواطن والعدالة الجغرافية',
    subtitle: 'Public Transparency Page · Geographic Equity Index parity and neighborhood open data',
    tier: 'citizen',
  },
];

export const AnalyticsHubPage: React.FC<AnalyticsHubPageProps> = ({
  language,
  activeRole,
  onChangeRole,
  tickets,
}) => {
  const {
    boroughs: liveBoroughs,
    metrics: liveMetrics,
    topIssues,
    peakHours,
  } = useCityData();
  const t = TRANSLATIONS[language];
  const isCitizen = activeRole === 'citizen';
  const isOfficial = activeRole === 'official';
  const isResearcher = activeRole === 'researcher';

  const [activeTab, setActiveTab] = useState<StakeholderTab>(
    activeRole === 'citizen' ? 'equity' : 'executive'
  );

  const [loadedEmbedUrl, setLoadedEmbedUrl] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(PBI_STORAGE_KEY);
      if (saved === 'builtin') return null;
      return saved && saved.startsWith('http')
        ? saved
        : DEFAULT_CITY_PULSE_POWERBI_URL;
    } catch {
      return DEFAULT_CITY_PULSE_POWERBI_URL;
    }
  });
  const [customEmbedOverride, setCustomEmbedOverride] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(PBI_STORAGE_KEY);
      if (!saved || saved === 'builtin' || !saved.startsWith('http')) return null;
      // Ignore legacy default URL without pageName so the new Live/Historical switcher displays by default
      if (saved.includes('reportId=bb4e097f-f447-4f58-ab86-4e659abb9bd0')) {
        return null;
      }
      return saved;
    } catch {
      return null;
    }
  });
  const [activeReportUrl, setActiveReportUrl] = useState<string>(
    DEFAULT_CITY_PULSE_POWERBI_URL
  );
  const [powerBiInput, setPowerBiInput] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(PBI_STORAGE_KEY);
      return saved && saved.startsWith('http')
        ? saved
        : DEFAULT_CITY_PULSE_POWERBI_URL;
    } catch {
      return DEFAULT_CITY_PULSE_POWERBI_URL;
    }
  });
  // Auto-hide URL bar whenever a Power BI Embed URL is active
  const [showEmbedConfig, setShowEmbedConfig] = useState<boolean>(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [boroughFilter, setBoroughFilter] = useState<BoroughId | 'all'>('all');
  const [timeframe, setTimeframe] = useState<'30d' | 'q4' | 'ytd'>('ytd');

  // If user switches to Citizen role, smoothly switch to the Citizen Transparency page
  useEffect(() => {
    if (activeRole === 'citizen' && activeTab !== 'equity') {
      setActiveTab('equity');
    }
  }, [activeRole, activeTab]);

  const handleLoadEmbed = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = powerBiInput.trim();
    if (!trimmed) {
      setUrlError(
        'Paste a valid https://app.powerbi.com/view?r=... Publish-to-Web URL.'
      );
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setUrlError('URL must start with https://');
        return;
      }
      if (parsed.hostname.includes('powerbi.com')) {
        if (!parsed.searchParams.has('navContentPaneEnabled')) {
          parsed.searchParams.set('navContentPaneEnabled', 'false');
        }
        if (!parsed.searchParams.has('filterPaneEnabled')) {
          parsed.searchParams.set('filterPaneEnabled', 'false');
        }
      }
      const normalized = parsed.toString();
      setUrlError(null);
      setLoadedEmbedUrl(normalized);
      setCustomEmbedOverride(normalized);
      setShowEmbedConfig(false); // Immediately hide URL input bar for seamless 16:9 render
      try {
        localStorage.setItem(PBI_STORAGE_KEY, normalized);
      } catch {
        // ignore storage quota errors
      }
    } catch {
      setUrlError(
        'Invalid URL format. Please enter a full https:// Power BI Publish link.'
      );
    }
  };

  const handleResetReport = () => {
    setLoadedEmbedUrl(null);
    setCustomEmbedOverride(null);
    setUrlError(null);
    setShowEmbedConfig(false);
    try {
      localStorage.setItem(PBI_STORAGE_KEY, 'builtin');
    } catch {
      // ignore
    }
  };

  const handleRestoreLivePowerBi = () => {
    setLoadedEmbedUrl(DEFAULT_CITY_PULSE_POWERBI_URL);
    setCustomEmbedOverride(null);
    setPowerBiInput(DEFAULT_CITY_PULSE_POWERBI_URL);
    setUrlError(null);
    setShowEmbedConfig(false);
    try {
      localStorage.removeItem(PBI_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const scaleMultiplier = timeframe === '30d' ? 0.11 : timeframe === 'q4' ? 0.28 : 1;

  const filteredBoroughs = useMemo(() => {
    return liveBoroughs.filter((b) =>
      boroughFilter === 'all' ? true : b.id === boroughFilter
    );
  }, [liveBoroughs, boroughFilter]);

  const activeTabMeta = STAKEHOLDER_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isCitizen
              ? t.analyticsCitizenSubtitle
              : isResearcher
              ? language === 'ar'
                ? 'العرض التحليلي المدمج لـ Power BI · 1.23M+ سجل NYC 311'
                : 'Embedded Analytical Power BI View · 1.23M+ Cleaned NYC 311 Corpus'
              : language === 'ar'
              ? 'مركز تحليلات Power BI التنفيذي · وضع ملء الشاشة وإعداد الروابط'
              : 'Executive Power BI Hub · Full-Screen Mode & Live Link Configuration'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {t.analyticsTitle}
          </h1>
        </div>

        {/* Slicers (Official Built-in View only; hidden when clean Power BI embed is active) */}
        {isOfficial && !loadedEmbedUrl && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter analytics by borough"
              value={boroughFilter}
              onChange={(e) => setBoroughFilter(e.target.value as BoroughId | 'all')}
              className="px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
            >
              <option value="all">All Five Boroughs</option>
              {liveBoroughs.map((b) => (
                <option key={b.id} value={b.id}>
                  {language === 'ar' ? b.nameAr : b.name}
                </option>
              ))}
            </select>

            <div className="inline-flex p-1 rounded-md bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: '30d', label: '30 Days' },
                  { id: 'q4', label: 'Q4 2026' },
                  { id: 'ytd', label: 'Full Year 2026' },
                ] as const
              ).map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    timeframe === tf.id
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Power BI Publish-to-Web URL Config Bar (Officials & Researchers only) */}
      {!isCitizen && showEmbedConfig && (
        <form
          onSubmit={handleLoadEmbed}
          className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-white shrink-0">
            <Link2 className="w-4 h-4 text-[#38BDF8]" />
            <span>
              {language === 'ar'
                ? 'ربط رابط نشر Power BI (Publish-to-Web)'
                : 'Connect Power BI Publish-to-Web URL'}
            </span>
          </div>
          <input
            type="url"
            value={powerBiInput}
            onChange={(e) => setPowerBiInput(e.target.value)}
            placeholder="https://app.powerbi.com/view?r=eyJrIjoi..."
            className="flex-1 px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              style={{ backgroundColor: 'var(--cp-accent)' }}
              className="px-4 py-2 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              {language === 'ar' ? 'حفظ ودمج التقرير' : 'Save & Embed'}
            </button>
            {loadedEmbedUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setShowEmbedConfig(false)}
                  className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {language === 'ar' ? 'إغلاق' : 'Done'}
                </button>
                <button
                  type="button"
                  onClick={handleResetReport}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'العرض المدمج' : 'Built-in View'}</span>
                </button>
              </>
            )}
          </div>
        </form>
      )}

      {urlError && (
        <div className="p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{urlError}</span>
        </div>
      )}

      {/* Stakeholder View Tabs (Shown only when Official switches to Built-in analytical fallback) */}
      {isOfficial && !loadedEmbedUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800">
            {STAKEHOLDER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm cursor-pointer'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white cursor-pointer'
                  }`}
                >
                  {tab.tier === 'citizen' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                  ) : null}
                  <span>{language === 'ar' ? tab.labelAr : tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Strict 16:9 Responsive Edge-to-Edge Live / Historical Power BI Container */}
      {isCitizen || loadedEmbedUrl ? (
        <LivePowerBiEmbed
          customEmbedUrl={isCitizen ? null : customEmbedOverride}
          language={language}
          isCitizenMode={isCitizen}
          onActiveUrlChange={setActiveReportUrl}
          headerActions={
            <>
              <a
                href={activeReportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#38BDF8] hover:bg-[#1E293B] transition-colors"
              >
                <span>{t.openFullReport}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {!isCitizen && activeRole === 'official' && (
                <a
                  href="https://app.powerbi.com/home"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#38BDF8] transition-colors"
                  title={
                    language === 'ar'
                      ? 'فتح مساحة عمل Power BI الكاملة للمسؤولين الحكوميين'
                      : 'Open full Microsoft Power BI Workspace (Officials)'
                  }
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>
                    {language === 'ar' ? 'مساحة عمل Power BI' : 'Power BI Workspace'}
                  </span>
                </a>
              )}
              {!isCitizen && (
                <button
                  type="button"
                  onClick={handleResetReport}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-300 hover:bg-[#1E293B] hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>{language === 'ar' ? 'العرض المدمج' : 'Built-in View'}</span>
                </button>
              )}
              {!isCitizen && (
                <button
                  type="button"
                  onClick={() => setShowEmbedConfig((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-200 hover:bg-[#1E293B] transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {language === 'ar' ? 'إعداد رابط التضمين' : 'Configure Embed'}
                  </span>
                </button>
              )}
            </>
          }
        />
      ) : (
        <div className="w-full rounded-[12px] border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden shadow-lg">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#0F172A]">
            <div className="flex items-center gap-2.5">
              <BarChart2 className="w-4 h-4 text-[#10B981]" />
              <div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {language === 'ar' ? activeTabMeta.labelAr : activeTabMeta.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {activeTabMeta.subtitle}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreLivePowerBi}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-[#090D16] text-xs font-semibold transition-colors cursor-pointer"
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>
                  {language === 'ar'
                    ? 'عرض لوحة Power BI المباشرة'
                    : 'Launch Live Power BI Dashboard'}
                </span>
              </button>
              {activeRole === 'official' && (
                <a
                  href="https://app.powerbi.com/home"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>
                    {language === 'ar' ? 'مساحة عمل Power BI' : 'Power BI Workspace'}
                  </span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowEmbedConfig((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>
                  {language === 'ar' ? 'إعداد رابط التضمين' : 'Configure Embed'}
                </span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Top Metric Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeTab === 'executive' && (
                <>
                  <MetricTile
                    label="Total 311 Requests"
                    value={Math.round(
                      filteredBoroughs.reduce((s, b) => s + b.totalRequests, 0) *
                        scaleMultiplier
                    ).toLocaleString()}
                    note={`Live CityDataContext (${liveMetrics.newlySubmittedCount} new)`}
                  />
                  <MetricTile
                    label="Resolution Rate"
                    value={`${(
                      filteredBoroughs.reduce((s, b) => s + b.resolutionRatePct, 0) /
                      filteredBoroughs.length
                    ).toFixed(1)}%`}
                    note="Closed: 94.79% citywide"
                  />
                  <MetricTile
                    label="Average Wait Time"
                    value={`${(
                      filteredBoroughs.reduce((s, b) => s + b.avgWaitTimeHrs, 0) /
                      filteredBoroughs.length
                    ).toFixed(2)} hrs`}
                    note={`Peak: ${peakHours.peakWindow}`}
                  />
                  <MetricTile
                    label="Top Reported Issue"
                    value={topIssues[0]?.shortCount ?? '96K'}
                    note={topIssues[0]?.complaintType ?? 'Illegal Parking'}
                  />
                </>
              )}

              {activeTab === 'dispatch' && (
                <>
                  <MetricTile
                    label="Active Field Crews"
                    value={String(
                      filteredBoroughs.reduce((s, b) => s + b.crewAllocation, 0)
                    )}
                    note="DOT · DEP · FDNY · ConEd"
                  />
                  <MetricTile
                    label="Wrench vs. Travel Ratio"
                    value="74.6%"
                    note="+9.2% from 200m batching"
                  />
                  <MetricTile
                    label="Critical Field Queue"
                    value={String(
                      tickets.filter((t) => t.severity === 'Critical').length
                    )}
                    note="Immediate hazard dispatch"
                  />
                  <MetricTile
                    label="Fleet Readiness"
                    value="96.8%"
                    note="Winter storm prep active"
                  />
                </>
              )}

              {activeTab === 'equity' && (
                <>
                  <MetricTile
                    label="Avg Equity Index"
                    value={`${(
                      filteredBoroughs.reduce((s, b) => s + b.equityIndex, 0) /
                      filteredBoroughs.length
                    ).toFixed(1)} / 100`}
                    note="Public neighborhood parity score"
                  />
                  <MetricTile
                    label="Vulnerable Corridors"
                    value={String(
                      filteredBoroughs.reduce((s, b) => s + b.vulnerableCorridors, 0)
                    )}
                    note="Priority investment zones"
                  />
                  <MetricTile
                    label="Non-English 311 Access"
                    value="28.4%"
                    note="Spanish, Arabic, Mandarin, Bengali"
                  />
                  <MetricTile
                    label="Records Audited"
                    value={liveMetrics.totalRequests.toLocaleString()}
                    note="Live synced civic dataset"
                  />
                </>
              )}

              {activeTab === 'forecast' && (
                <>
                  <MetricTile
                    label="7-Day Rain Surge Risk"
                    value="+24.0%"
                    note="Catch basin & manhole load"
                  />
                  <MetricTile
                    label="Downed Wire Probability"
                    value="Elevated"
                    note="Queens & Staten Island feeders"
                  />
                  <MetricTile
                    label="Pre-Positioned Cones"
                    value="1,420 units"
                    note="Depot staging complete"
                  />
                  <MetricTile
                    label="Projected Surge Overtime"
                    value="$3.8M"
                    note="Within Q4 reserve"
                  />
                </>
              )}
            </div>

            {/* Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Bar Distribution Chart */}
              <div className="lg:col-span-7 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {activeTab === 'equity'
                      ? 'Public Neighborhood Equity Index vs. Vulnerable Corridors'
                      : activeTab === 'dispatch'
                      ? 'Crew Allocation & Resolution Hours by Borough'
                      : activeTab === 'forecast'
                      ? '7-Day Projected Storm Incident Load by Borough'
                      : '311 Request Load & SLA Compliance by Borough'}
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {timeframe.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-4 pt-2">
                  {filteredBoroughs.map((b) => {
                    const metricVal =
                      activeTab === 'equity'
                        ? b.equityIndex
                        : activeTab === 'dispatch'
                        ? Math.round((b.crewAllocation / 70) * 100)
                        : activeTab === 'forecast'
                        ? Math.min(100, Math.round(b.vulnerableCorridors * 2.8))
                        : b.slaCompliancePct;

                    const rightLabel =
                      activeTab === 'equity'
                        ? `${b.equityIndex} EQ · ${b.vulnerableCorridors} corridors`
                        : activeTab === 'dispatch'
                        ? `${b.crewAllocation} crews · ${b.avgResolutionHours}h SLA`
                        : activeTab === 'forecast'
                        ? `+${Math.round(b.vulnerableCorridors * 1.3)}% storm load`
                        : `${Math.round(b.openTickets * scaleMultiplier).toLocaleString()} tickets · ${b.slaCompliancePct}% SLA`;

                    return (
                      <div key={b.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0F172A] dark:text-white">
                            {language === 'ar' ? b.nameAr : b.name}
                          </span>
                          <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                            {rightLabel}
                          </span>
                        </div>
                        <div className="w-full h-3 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded transition-all duration-300"
                            style={{
                              width: `${Math.min(100, metricVal)}%`,
                              backgroundColor: 'var(--cp-accent)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Agency & Category Breakdown Table */}
              <div className="lg:col-span-5 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70 space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Agency Response SLA Matrix
                </h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 text-start font-medium">Agency</th>
                      <th className="py-2 text-end font-medium">Median SLA</th>
                      <th className="py-2 text-end font-medium">200m Merge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {[
                      { agency: 'FDNY HazMat / Fire', sla: '1.8 hrs', merge: '91%' },
                      { agency: 'ConEdison Electrical', sla: '3.4 hrs', merge: '89%' },
                      { agency: 'NYC DEP Sewer Ops', sla: '4.6 hrs', merge: '87%' },
                      { agency: 'NYC DOT Lighting', sla: '6.2 hrs', merge: '84%' },
                      { agency: 'NYPD / DEP Acoustic', sla: '5.5 hrs', merge: '79%' },
                    ].map((row) => (
                      <tr key={row.agency}>
                        <td className="py-2.5 font-medium text-[#0F172A] dark:text-white">
                          {row.agency}
                        </td>
                        <td className="py-2.5 text-end font-mono-tabular text-slate-600 dark:text-slate-300">
                          {row.sla}
                        </td>
                        <td className="py-2.5 text-end font-mono-tabular font-semibold text-[#059669] dark:text-[#10B981]">
                          {row.merge}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MetricTile: React.FC<{ label: string; value: string; note: string }> = ({
  label,
  value,
  note,
}) => (
  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#090D16]/70">
    <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    <div className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
      {value}
    </div>
    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{note}</div>
  </div>
);
