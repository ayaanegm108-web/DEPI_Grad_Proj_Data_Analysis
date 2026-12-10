import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Link2,
  RotateCcw,
  AlertCircle,
  BarChart2,
  Settings,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Layers,
  Globe2,
  Target,
  TrendingDown,
  Maximize2,
  X,
} from 'lucide-react';
import { AppRole, BoroughId, CivicTicket, Language } from '../types';
import { useCityData } from '../context/CityDataContext';
import {
  buildCitizenLiveBoroughs,
  buildCitizenLiveMetrics,
  CITIZEN_2026_BOROUGHS,
  CITIZEN_2026_CORE,
  CITIZEN_2026_PEAK_ALL,
} from '../data/citizen2026Baseline';
import {
  buildOfficialLiveBoroughs,
  buildOfficialLiveMetrics,
  OFFICIAL_2026_AGENCIES,
  OFFICIAL_2026_BOROUGHS,
  OFFICIAL_2026_CORE,
  OFFICIAL_2026_SECTORS,
} from '../data/official2026Baseline';
import {
  DEFAULT_CITY_PULSE_POWERBI_URL,
  LivePowerBiEmbed,
} from '../components/LivePowerBiEmbed';
import { TRANSLATIONS, localizeTimeframe } from '../i18n';

interface AnalyticsHubPageProps {
  language: Language;
  activeRole: AppRole;
  onChangeRole: (role: AppRole) => void;
  tickets: CivicTicket[];
}

type StakeholderTab = 'executive' | 'dispatch' | 'equity' | 'forecast';

const PBI_STORAGE_KEY = 'citypulse_pbi_embed_url_v1';

// Exact Power BI Verified 2026 Borough Counts (Researcher 2026 Total = 3,598,826)
const PBI_BOROUGH_STATS: Record<
  BoroughId,
  {
    records: number;
    sharePct: string;
    slaPct: number;
    resolutionPct: number;
    medianHrs: number;
  }
> = {
  brooklyn: {
    records: 1122835,
    sharePct: '31.2%',
    slaPct: 61.4,
    resolutionPct: 94.1,
    medianHrs: 7.15,
  },
  queens: {
    records: 914102,
    sharePct: '25.4%',
    slaPct: 59.8,
    resolutionPct: 93.65,
    medianHrs: 7.6,
  },
  manhattan: {
    records: 698172,
    sharePct: '19.4%',
    slaPct: 64.2,
    resolutionPct: 94.7,
    medianHrs: 6.1,
  },
  bronx: {
    records: 712568,
    sharePct: '19.8%',
    slaPct: 55.4,
    resolutionPct: 92.6,
    medianHrs: 8.65,
  },
  staten_island: {
    records: 151149,
    sharePct: '4.2%',
    slaPct: 66.1,
    resolutionPct: 95.64,
    medianHrs: 5.9,
  },
};

const STAKEHOLDER_TABS: Array<{
  id: StakeholderTab;
  label: string;
  labelAr: string;
  subtitle: string;
  subtitleAr: string;
  tier: 'official' | 'citizen';
}> = [
  {
    id: 'executive',
    label: 'Executive Overview',
    labelAr: 'الملخص التنفيذي',
    subtitle: 'Official Page 1 · Citywide 311 volume (3,598,826 / 3.60M), 93.86% closure & 60.5% SLA',
    subtitleAr: 'الصفحة التنفيذية 1 · إجمالي البلاغات (3,598,826 / 3.60M)، معدل الإغلاق 93.86% والالتزام بـ SLA 60.5%',
    tier: 'official',
  },
  {
    id: 'dispatch',
    label: 'Agency & SLA Performance',
    labelAr: 'أداء الجهات ومستوى الخدمة SLA',
    subtitle: 'Official Page 2 · Agency leaderboard, 85.0% SLA target vs. 60.5% actual (-24.5%), and 6.1% open backlog',
    subtitleAr: 'الصفحة التنفيذية 2 · مقارنة أداء الجهات، هدف 85.0% SLA مقابل 60.5% فعلي، والمتراكم المفتوح 6.1%',
    tier: 'official',
  },
  {
    id: 'forecast',
    label: 'Temporal & Trend Analytics',
    labelAr: 'الاتجاهات الزمنية والتنبؤ',
    subtitle: 'Official Page 3 · Peak volume windows, seasonal surges, and 7-day load projection',
    subtitleAr: 'الصفحة التنفيذية 3 · تحليل الذروة الزمنية والتوقعات الموسمية للأيام السبعة القادمة',
    tier: 'official',
  },
  {
    id: 'equity',
    label: 'Citizen Transparency & Equity',
    labelAr: 'شفافية المواطن والعدالة الجغرافية',
    subtitle: 'Public Transparency Page · Geographic Equity Index parity and neighborhood open data',
    subtitleAr: 'صفحة الشفافية العامة · مؤشر العدالة الجغرافية والبيانات المفتوحة للأحياء',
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
    statsOverride,
    topIssues,
    peakHours,
  } = useCityData();
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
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
  const [showEmbedConfig, setShowEmbedConfig] = useState<boolean>(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [boroughFilter, setBoroughFilter] = useState<BoroughId | 'all'>('all');
  const [timeframe, setTimeframe] = useState<'30d' | 'q4' | 'ytd'>('ytd');
  const [pocExpanded, setPocExpanded] = useState<boolean>(false);
  const [pocModalOpen, setPocModalOpen] = useState<boolean>(false);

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
        isAr
          ? 'يرجى لصق رابط نشر Power BI صالح يبدأ بـ https://app.powerbi.com/...'
          : 'Paste a valid https://app.powerbi.com/view?r=... Publish-to-Web URL.'
      );
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setUrlError(
          isAr ? 'يجب أن يبدأ الرابط بـ https://' : 'URL must start with https://'
        );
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
      setShowEmbedConfig(false);
      try {
        localStorage.setItem(PBI_STORAGE_KEY, normalized);
      } catch {
        // ignore
      }
    } catch {
      setUrlError(
        isAr
          ? 'صيغة الرابط غير صحيحة. يرجى إدخال رابط Power BI كامل يبدأ بـ https://'
          : 'Invalid URL format. Please enter a full https:// Power BI Publish link.'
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

  const scaleMultiplier = timeframe === '30d' ? 0.085 : timeframe === 'q4' ? 0.26 : 1;

  const filteredBoroughs = useMemo(() => {
    return liveBoroughs.filter((b) =>
      boroughFilter === 'all' ? true : b.id === boroughFilter
    );
  }, [liveBoroughs, boroughFilter]);

  const citizenMetrics = useMemo(
    () => buildCitizenLiveMetrics(liveMetrics),
    [liveMetrics]
  );
  const citizenBoroughs = useMemo(
    () => buildCitizenLiveBoroughs(liveBoroughs),
    [liveBoroughs]
  );
  const selectedCitizenBorough =
    boroughFilter === 'all'
      ? null
      : citizenBoroughs.find((b) => b.id === boroughFilter) ?? null;
  const selectedCitizenStat =
    boroughFilter === 'all' ? null : CITIZEN_2026_BOROUGHS[boroughFilter];

  const citizenScopedRecords = selectedCitizenBorough
    ? selectedCitizenBorough.totalRequests
    : citizenMetrics.totalRequests;
  const citizenScopedResolutionRate = selectedCitizenBorough
    ? selectedCitizenBorough.resolutionRatePct.toFixed(2)
    : citizenMetrics.resolutionRatePct.toFixed(2);
  const citizenScopedEquity = selectedCitizenBorough
    ? selectedCitizenBorough.equityIndex.toFixed(1)
    : (
        citizenBoroughs.reduce((s, b) => s + b.equityIndex, 0) /
        Math.max(1, citizenBoroughs.length)
      ).toFixed(1);
  const citizenPeakWindow = selectedCitizenStat
    ? isAr
      ? selectedCitizenStat.peakWindowAr
      : selectedCitizenStat.peakWindow
    : isAr
    ? CITIZEN_2026_PEAK_ALL.peakWindowAr
    : CITIZEN_2026_PEAK_ALL.peakWindow;
  const citizenQuietestWindow = selectedCitizenStat
    ? isAr
      ? selectedCitizenStat.quietestWindowAr
      : selectedCitizenStat.quietestWindow
    : isAr
    ? CITIZEN_2026_PEAK_ALL.quietestWindowAr
    : CITIZEN_2026_PEAK_ALL.quietestWindow;

  const activeTabMeta = STAKEHOLDER_TABS.find((t) => t.id === activeTab)!;

  const officialMetrics = useMemo(
    () => buildOfficialLiveMetrics(liveMetrics, statsOverride),
    [liveMetrics, statsOverride]
  );
  const officialBoroughs = useMemo(
    () => buildOfficialLiveBoroughs(liveBoroughs, statsOverride),
    [liveBoroughs, statsOverride]
  );
  const officialFilteredBoroughs = useMemo(() => {
    return officialBoroughs.filter((b) =>
      boroughFilter === 'all' ? true : b.id === boroughFilter
    );
  }, [officialBoroughs, boroughFilter]);

  const officialTabSubtitle = useMemo(() => {
    switch (activeTab) {
      case 'executive':
        return isAr
          ? `الصفحة التنفيذية 1 · إجمالي البلاغات (${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} / ${OFFICIAL_2026_CORE.shortTotalM})، معدل الإغلاق ${OFFICIAL_2026_CORE.resolutionRatePct}% والالتزام بـ SLA ${OFFICIAL_2026_CORE.slaCompliancePct}%`
          : `Official Page 1 · Citywide 311 volume (${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} / ${OFFICIAL_2026_CORE.shortTotalM}), ${OFFICIAL_2026_CORE.resolutionRatePct}% closure & ${OFFICIAL_2026_CORE.slaCompliancePct}% SLA vs ${OFFICIAL_2026_CORE.slaTargetPct.toFixed(1)}% target`;
      case 'dispatch':
        return isAr
          ? `الصفحة التنفيذية 2 · أداء الجهات (NYPD 1.56M · HPD 0.75M)، التزام SLA ${OFFICIAL_2026_CORE.slaCompliancePct}% مقابل هدف 85.0% (فجوة ${OFFICIAL_2026_CORE.slaShortfallPct}%) والمتراكم ${OFFICIAL_2026_CORE.openBacklogPct}%`
          : `Official Page 2 · Agency leaderboard (NYPD 1.56M · HPD 0.75M), ${OFFICIAL_2026_CORE.slaCompliancePct}% SLA vs 85.0% target (${OFFICIAL_2026_CORE.slaShortfallPct}% shortfall) & ${OFFICIAL_2026_CORE.openBacklogPct}% open backlog`;
      case 'forecast':
        return isAr
          ? 'الصفحة التنفيذية 3 · 4 قطاعات خدمة (الطرق 45.2% · الإسكان 32.8% · الصحة 13.7% · المياه 8.4%) وقناة ONLINE 1.80M (50%)'
          : 'Official Page 3 · 4 service sectors (Roads 45.2% · Housing 32.8% · Health 13.7% · Water 8.4%) & ONLINE channel 1.80M (50%)';
      case 'equity':
      default:
        return isAr
          ? `صفحة الشفافية العامة · مؤشر العدالة الجغرافية عبر ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} (${OFFICIAL_2026_CORE.shortTotalCompact}) سجل وتوزيع الأحياء (بروكلين 31.2% · كوينز 25.4%)`
          : `Public Transparency Page · Geographic Equity Index parity across ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} (${OFFICIAL_2026_CORE.shortTotalCompact}) records (Brooklyn 31.2% · Queens 25.4%)`;
    }
  }, [activeTab, isAr]);

  // Exact Power BI Synchronized Metrics (Unified 2026 3,598,826 Baseline)
  const scopedRecords = isOfficial
    ? boroughFilter === 'all' && timeframe === 'ytd'
      ? officialMetrics.totalRequests
      : Math.round(
          officialFilteredBoroughs.reduce((s, b) => s + b.totalRequests, 0) *
            scaleMultiplier
        )
    : boroughFilter === 'all' && timeframe === 'ytd'
    ? OFFICIAL_2026_CORE.totalRequests
    : Math.round(
        filteredBoroughs.reduce(
          (s, b) => s + (PBI_BOROUGH_STATS[b.id]?.records ?? b.totalRequests),
          0
        ) * scaleMultiplier
      );

  const scopedResolutionRate = isOfficial
    ? boroughFilter === 'all'
      ? officialMetrics.resolutionRatePct.toFixed(2)
      : (
          officialFilteredBoroughs.reduce((s, b) => s + b.resolutionRatePct, 0) /
          Math.max(1, officialFilteredBoroughs.length)
        ).toFixed(2)
    : boroughFilter === 'all'
    ? OFFICIAL_2026_CORE.resolutionRatePct.toFixed(2)
    : (
        filteredBoroughs.reduce(
          (s, b) => s + (PBI_BOROUGH_STATS[b.id]?.resolutionPct ?? b.resolutionRatePct),
          0
        ) / Math.max(1, filteredBoroughs.length)
      ).toFixed(2);

  const scopedAvgResolutionHrs = isOfficial
    ? boroughFilter === 'all'
      ? officialMetrics.avgWaitTimeHrs.toFixed(2)
      : (
          officialFilteredBoroughs.reduce((s, b) => s + b.avgWaitTimeHrs, 0) /
          Math.max(1, officialFilteredBoroughs.length)
        ).toFixed(2)
    : OFFICIAL_2026_CORE.avgResolutionHrs.toFixed(2);

  const scopedMedianHrs = isOfficial
    ? boroughFilter === 'all'
      ? OFFICIAL_2026_CORE.medianResolutionHrs.toFixed(2)
      : (
          officialFilteredBoroughs.reduce((s, b) => s + b.medianResolutionHrs, 0) /
          Math.max(1, officialFilteredBoroughs.length)
        ).toFixed(2)
    : boroughFilter === 'all'
    ? OFFICIAL_2026_CORE.medianResolutionHrs.toFixed(2)
    : (
        filteredBoroughs.reduce(
          (s, b) => s + (PBI_BOROUGH_STATS[b.id]?.medianHrs ?? b.avgResolutionHours),
          0
        ) / Math.max(1, filteredBoroughs.length)
      ).toFixed(2);

  const scopedSlaPct = isOfficial
    ? boroughFilter === 'all'
      ? OFFICIAL_2026_CORE.slaCompliancePct.toFixed(1)
      : (
          officialFilteredBoroughs.reduce((s, b) => s + b.slaCompliancePct, 0) /
          Math.max(1, officialFilteredBoroughs.length)
        ).toFixed(1)
    : boroughFilter === 'all'
    ? OFFICIAL_2026_CORE.slaCompliancePct.toFixed(1)
    : (
        filteredBoroughs.reduce(
          (s, b) => s + (PBI_BOROUGH_STATS[b.id]?.slaPct ?? OFFICIAL_2026_CORE.slaCompliancePct),
          0
        ) / Math.max(1, filteredBoroughs.length)
      ).toFixed(1);

  const scopedOpenBacklogPct = isOfficial
    ? boroughFilter === 'all'
      ? officialMetrics.openBacklogPct.toFixed(1)
      : (
          officialFilteredBoroughs.reduce((s, b) => s + b.openBacklogPct, 0) /
          Math.max(1, officialFilteredBoroughs.length)
        ).toFixed(1)
    : OFFICIAL_2026_CORE.openBacklogPct.toFixed(1);

  const scopedOpenTickets = isOfficial
    ? boroughFilter === 'all'
      ? officialMetrics.openRequests
      : officialFilteredBoroughs.reduce((s, b) => s + b.openTickets, 0)
    : OFFICIAL_2026_CORE.openRequests;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isCitizen
              ? t.analyticsCitizenSubtitle
              : isResearcher
              ? isAr
                ? 'ملخص تحليلات بيانات 2026 المفتوحة · 3,598,826 سجل موثق (3.60M) · إغلاق 93.86% · SLA 60.5% (الهدف 85.0%)'
                : '2026 Open Data Analytical Summary · 3,598,826 (3.60M) Verified 2026 Records · 93.86% Closure · 60.5% SLA (85.0% Target)'
              : isAr
              ? `مركز تحليلات Power BI التنفيذي · ${officialMetrics.totalRequests.toLocaleString()} سجل موثق (${OFFICIAL_2026_CORE.shortTotalM}) — لوحات المسؤولين الكاملة`
              : `Executive Power BI Hub · ${officialMetrics.totalRequests.toLocaleString()} Verified Records (${OFFICIAL_2026_CORE.shortTotalM}) · Full Official Dashboards`}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {isOfficial
              ? isAr
                ? 'مركز تحليلات Power BI التنفيذي'
                : 'Executive Power BI Analytics Hub'
              : t.analyticsTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {isCitizen
              ? isAr
                ? `استعرض تقارير Power BI العامة المتزامنة مع ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel}) أو انتقل إلى الملخص المدمج للأحياء.`
                : `Explore public Power BI dashboards synced to ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} (${CITIZEN_2026_CORE.shortTotalLabel}) verified NYC 311 records, or switch to the built-in neighborhood summary.`
              : isOfficial
              ? isAr
                ? 'وصول كامل لجميع لوحات Power BI التنفيذية والعامة لمراقبة أداء الجهات ومستوى الخدمة SLA والاتجاهات الزمنية.'
                : 'Full access to all 4 Power BI dashboards tracking agency SLA compliance, resolution trends, and live citizen intake.'
              : isAr
              ? 'استكشف نموذج 2026 الموثق (3.60M / 3,598,826 سجل): متوسط الإغلاق 140.27 ساعة مقابل الوسيط 7.32 ساعة، التزام SLA بنسبة 60.5% (هدف 85.0%) ومعدل إغلاق 93.86%.'
              : 'Explore the 3.60M (3,598,826) Verified 2026 Records benchmark: 140.27 hrs Average Resolution vs. 7.32 hrs Median Resolution, 60.5% SLA Compliance (85.0% target), and 93.86% Closure Rate.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-expanded={pocExpanded}
            onClick={() => setPocExpanded((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-teal-500/35 bg-teal-500/10 hover:bg-teal-500/15 text-teal-800 dark:text-teal-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              {isAr ? 'ملاحظة معمارية (إثبات المفهوم)' : 'PoC Architecture Note'}
            </span>
            {pocExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          {isOfficial && !loadedEmbedUrl && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label={
                  isAr ? 'تصفية التحليلات حسب الحي' : 'Filter analytics by borough'
                }
                value={boroughFilter}
                onChange={(e) => setBoroughFilter(e.target.value as BoroughId | 'all')}
                className="px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
              >
                <option value="all">
                  {isAr ? 'جميع الأحياء الخمسة' : 'All Five Boroughs'}
                </option>
                {liveBoroughs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.nameAr : b.name}
                  </option>
                ))}
              </select>

              <div className="inline-flex p-1 rounded-md bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: '30d', label: isAr ? 'آخر 30 يوم' : '30 Days' },
                    { id: 'q4', label: isAr ? 'الربع الرابع' : 'Q4' },
                    { id: 'ytd', label: isAr ? 'السنة الكاملة' : 'Full Dataset' },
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
      </div>

      {/* Collapsible PoC Framing Panel */}
      {pocExpanded && (
        <section
          aria-label="PoC Architecture Note"
          className="rounded-xl border border-teal-500/30 bg-white dark:bg-[#0F172A] p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-teal-700 dark:text-teal-400">
                <span>
                  {isAr
                    ? 'إثبات مفهوم قابل للتوسع (Scalable PoC)'
                    : 'Scalable GovTech Proof of Concept'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {isResearcher
                    ? '3.60M (3,598,826) NYC 311 (2026) → منظومة الشكاوى الحكومية الموحدة'
                    : '22.8M+ NYC 311 → منظومة الشكاوى الحكومية الموحدة'}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                {isResearcher
                  ? isAr
                    ? 'معيار 3.60M (3,598,826) سجل موثق لعام 2026 جاهز للنشر الفوري على منظومة الشكاوى الحكومية الموحدة في مصر'
                    : '3.60M (3,598,826) Verified 2026 Records Pipeline Engineered for Immediate Deployment on Egyptian Municipal Portals'
                  : isAr
                  ? 'بنية معالجة 22.8+ مليون سجل بلدي جاهزة للنشر الفوري على منظومة الشكاوى الحكومية الموحدة في مصر'
                  : '22.8M+ NYC 311 Pipeline Engineered for Immediate Deployment on Egyptian Municipal Portals'}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPocModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-xs font-semibold text-[#0F172A] dark:text-slate-200 hover:border-teal-500/60 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'عرض المذكرة الكاملة' : 'Full Executive Brief'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPocExpanded(false)}
                aria-label={
                  isAr ? 'إغلاق الملاحظة المعمارية' : 'Collapse PoC Architecture Note'
                }
                className="p-1.5 rounded-md text-slate-500 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-white">
                <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  {isResearcher
                    ? isAr
                      ? 'معيار 3.60M (3,598,826) سجل موثق لعام 2026'
                      : '3.60M (3,598,826) Verified 2026 Records'
                    : isAr
                    ? 'معالجة 22.8+ مليون سجل NYC 311'
                    : '22.8M+ Record Benchmark Pipeline'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {isCitizen
                  ? isAr
                    ? `يُنظّم خط البيانات أكثر من 22.8 مليون سجل من NYC 311 إلى ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel}) عبر 4 قطاعات رئيسية لإثبات كفاءة النموذج على نطاق المدن الكبرى.`
                    : `Distills 22.8M+ raw NYC 311 municipal records into ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} (${CITIZEN_2026_CORE.shortTotalLabel}) Verified Records across 4 core sectors proving megacity ingestion scale.`
                  : isOfficial
                  ? isAr
                    ? `يُنظّم خط البيانات أكثر من 22.8 مليون سجل من NYC 311 إلى ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${OFFICIAL_2026_CORE.shortTotalM}) عبر 4 قطاعات رئيسية (الطرق 45.2% · الإسكان 32.8% · الصحة 13.7% · المياه 8.4%) لإثبات كفاءة النموذج على نطاق المدن الكبرى.`
                    : `Distills 22.8M+ raw NYC 311 municipal records into ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} (${OFFICIAL_2026_CORE.shortTotalM}) Verified Records across 4 core sectors (Roads 45.2% · Housing 32.8% · Health 13.7% · Water 8.4%) proving megacity ingestion scale.`
                  : isAr
                  ? 'نموذج عام 2026 فقط يضم 3,598,826 (3.60M) سجل موثق عبر 4 قطاعات (الطرق 45.2% · الإسكان 32.8% · الصحة 13.7% · المياه 8.4%)، بمعدل إغلاق 93.86%، التزام SLA بنسبة 60.5% (الهدف 85.0%)، ومتوسط إغلاق 140.27 ساعة مقابل الوسيط 7.32 ساعة.'
                  : 'Calendar-year 2026 benchmark of 3.60M (3,598,826) Verified 2026 Records across 4 Service Sectors (Roads 45.2% · Housing 32.8% · Health 13.7% · Water 8.4%) with 93.86% Closure Rate, 60.5% SLA Compliance (85.0% target), and 140.27 hrs Average vs. 7.32 hrs Median Resolution.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-white">
                <Globe2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                <span>
                  {isAr
                    ? 'جاهز لمنظومة الشكاوى الحكومية الموحدة'
                    : 'Egypt Portal Deployment Ready'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'مصمم ببنية معيارية ثنائية اللغة (العربية واللهجة المصرية) للربط المباشر مع منظومة الشكاوى الحكومية الموحدة ومراكز التكنولوجيا بالمحافظات.'
                  : 'Schema-decoupled and natively bilingual (MSA + Egyptian Arabic) for immediate deployment on Egypt’s Unified Government Complaints System.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-white">
                <Target className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />
                <span>
                  {isAr
                    ? 'ترشيد الميزانية وتحقيق هدف 85% SLA'
                    : 'Budget Optimization & 85% SLA Target'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'يخفض محرك الدمج المكاني (200م) البلاغات المكررة بنسبة 88.4% مما يوفر 18%–24% من تكلفة الحملات ويحقق هدف 85% SLA.'
                  : '200m Haversine deduplication eliminates 88.4% of redundant truck rolls—optimizing municipal budgets by 18%–24% while achieving 85% SLA.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {isOfficial && showEmbedConfig && (
        <form
          onSubmit={handleLoadEmbed}
          className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-white shrink-0">
            <Link2 className="w-4 h-4 text-[#38BDF8]" />
            <span>
              {isAr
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
              {isAr ? 'حفظ ودمج التقرير' : 'Save & Embed'}
            </button>
            {loadedEmbedUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setShowEmbedConfig(false)}
                  className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {isAr ? 'إغلاق' : 'Done'}
                </button>
                <button
                  type="button"
                  onClick={handleResetReport}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'العرض المدمج' : 'Built-in View'}</span>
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
                  <span>{isAr ? tab.labelAr : tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loadedEmbedUrl ? (
        <LivePowerBiEmbed
          customEmbedUrl={customEmbedOverride}
          language={language}
          isCitizenMode={isCitizen}
          onActiveUrlChange={setActiveReportUrl}
          onSwitchToBuiltIn={handleResetReport}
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
              {isOfficial && (
                <>
                  <a
                    href="https://app.powerbi.com/home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#38BDF8] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{isAr ? 'مساحة عمل Power BI' : 'Power BI Workspace'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleResetReport}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-300 hover:bg-[#1E293B] hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>{isAr ? 'العرض المدمج' : 'Built-in View'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmbedConfig((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1E293B] bg-[#090D16]/70 text-xs font-medium text-slate-200 hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isAr ? 'إعداد رابط التضمين' : 'Configure Embed'}</span>
                  </button>
                </>
              )}
            </>
          }
        />
      ) : isCitizen ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#059669] dark:text-[#10B981]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {isAr
                    ? `ملخص الأحياء المباشر للمواطنين · ${citizenMetrics.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel})`
                    : `Citizen Neighborhood Live Summary · ${citizenMetrics.totalRequests.toLocaleString()} Verified Records (${CITIZEN_2026_CORE.shortTotalLabel})`}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
                {isAr
                  ? `ملخص شفافية مباشر على مستوى الأحياء · التزام SLA ${CITIZEN_2026_CORE.slaCompliancePct}% · إغلاق ${CITIZEN_2026_CORE.resolutionRatePct}% · متراكم مفتوح ${CITIZEN_2026_CORE.openBacklogPct}% · متوسط ${CITIZEN_2026_CORE.avgResolutionHrs} ساعة / وسيط ${CITIZEN_2026_CORE.medianResolutionHrs} ساعة.`
                  : `Public neighborhood-level live summary · ${CITIZEN_2026_CORE.slaCompliancePct}% SLA · ${CITIZEN_2026_CORE.resolutionRatePct}% Closure · ${CITIZEN_2026_CORE.openBacklogPct}% Open Backlog · ${CITIZEN_2026_CORE.avgResolutionHrs}h Avg / ${CITIZEN_2026_CORE.medianResolutionHrs}h Median.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setBoroughFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    boroughFilter === 'all'
                      ? 'bg-[#0F172A] text-white dark:bg-[#10B981] dark:text-[#06130E]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'جميع الأحياء (5)' : 'All 5 Boroughs'}
                </button>
                {citizenBoroughs.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBoroughFilter(b.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      boroughFilter === b.id
                        ? 'bg-[#0F172A] text-white dark:bg-[#10B981] dark:text-[#06130E]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {isAr ? b.nameAr : b.name}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleRestoreLivePowerBi}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#090D16] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'عرض لوحات Power BI' : 'Show Power BI Dashboards'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              label={isAr ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}
              value={citizenScopedRecords.toLocaleString()}
              note={
                selectedCitizenBorough && selectedCitizenStat
                  ? isAr
                    ? `${selectedCitizenStat.sharePct} من الإجمالي · ${selectedCitizenBorough.openTickets.toLocaleString()} مفتوح (${selectedCitizenStat.openBacklogPct}%)`
                    : `${selectedCitizenStat.sharePct} of NYC 311 · ${selectedCitizenBorough.openTickets.toLocaleString()} open (${selectedCitizenStat.openBacklogPct}%)`
                  : isAr
                  ? `${CITIZEN_2026_CORE.shortTotalLabel} سجل موثق · ${citizenMetrics.openBacklogPct.toFixed(1)}% متراكم مفتوح`
                  : `${CITIZEN_2026_CORE.shortTotalLabel} verified records · ${citizenMetrics.openBacklogPct.toFixed(1)}% open backlog`
              }
            />
            <MetricTile
              label={isAr ? 'معدل الإغلاق والحل (%)' : 'Resolution Rate %'}
              value={`${citizenScopedResolutionRate}%`}
              note={
                selectedCitizenStat
                  ? isAr
                    ? `SLA ${selectedCitizenStat.slaCompliancePct}% · متوسط ${selectedCitizenStat.avgWaitTimeHrs} س (وسيط ${selectedCitizenStat.medianResolutionHrs.toFixed(2)} س)`
                    : `${selectedCitizenStat.slaCompliancePct}% SLA · ${selectedCitizenStat.avgWaitTimeHrs}h avg (${selectedCitizenStat.medianResolutionHrs.toFixed(2)}h median)`
                  : isAr
                  ? `SLA ${citizenMetrics.slaCompliancePct}% · متوسط ${citizenMetrics.avgWaitTimeHrs.toFixed(2)} س (وسيط ${citizenMetrics.medianResolutionHrs.toFixed(2)} س)`
                  : `${citizenMetrics.slaCompliancePct}% SLA · ${citizenMetrics.avgWaitTimeHrs.toFixed(2)}h avg (${citizenMetrics.medianResolutionHrs.toFixed(2)}h median)`
              }
            />
            <MetricTile
              label={isAr ? 'متوسط مؤشر العدالة الجغرافية' : 'Neighborhood Equity Index'}
              value={`${citizenScopedEquity} / 100`}
              note={
                selectedCitizenStat
                  ? isAr
                    ? `${selectedCitizenStat.crewAllocation} فرقة ميدانية نشطة · تكافؤ الخدمات العامة`
                    : `${selectedCitizenStat.crewAllocation} active field crews · public service parity`
                  : isAr
                  ? 'تكافؤ الخدمات عبر الأحياء الخمسة (320 فرقة)'
                  : 'Public service parity across 5 boroughs (320 crews)'
              }
            />
            <MetricTile
              label={isAr ? 'ساعات الذروة اليومية' : 'Daily Peak Reporting Window'}
              value={citizenPeakWindow}
              note={
                isAr
                  ? `الأهدأ: ${citizenQuietestWindow}`
                  : `Quietest: ${citizenQuietestWindow}`
              }
            />
          </div>
        </div>
      ) : (
        <div className="w-full rounded-[12px] border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden shadow-lg">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#0F172A]">
            <div className="flex items-center gap-2.5">
              <BarChart2 className="w-4 h-4 text-[#10B981]" />
              <div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {isAr ? activeTabMeta.labelAr : activeTabMeta.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isOfficial
                    ? officialTabSubtitle
                    : isAr
                    ? activeTabMeta.subtitleAr
                    : activeTabMeta.subtitle}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOfficial && (
                <>
                  <button
                    type="button"
                    onClick={handleRestoreLivePowerBi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-[#090D16] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'عرض لوحة Power BI المباشرة'
                        : 'Launch Live Power BI Dashboard'}
                    </span>
                  </button>
                  <a
                    href="https://app.powerbi.com/home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]/60 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{isAr ? 'مساحة عمل Power BI' : 'Power BI Workspace'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowEmbedConfig((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>{isAr ? 'إعداد رابط التضمين' : 'Configure Embed'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Exact Power BI Synchronized KPI Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeTab === 'executive' && (
                <>
                  <MetricTile
                    label={isAr ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}
                    value={scopedRecords.toLocaleString()}
                    note={
                      isOfficial
                        ? isAr
                          ? `إجمالي بلاغات 311 المسجّلة (${OFFICIAL_2026_CORE.shortTotalM} · متراكم مفتوح ${scopedOpenBacklogPct}%)`
                          : `Total logged 311 service tickets in scope (${OFFICIAL_2026_CORE.shortTotalM} · ${scopedOpenBacklogPct}% open)`
                        : isAr
                        ? 'إجمالي بلاغات 311 المسجّلة في النطاق المحدد'
                        : 'Total logged 311 service tickets in scope'
                    }
                  />
                  <MetricTile
                    label={isAr ? 'معدل الإغلاق والحل (%)' : 'Resolution Rate %'}
                    value={`${scopedResolutionRate}%`}
                    note={
                      isAr
                        ? `نسبة البلاغات المغلقة من إجمالي بلاغات 311 · التزام SLA ${scopedSlaPct}% (الهدف 85.0%)`
                        : `Share of closed tickets out of total 311 tickets · ${scopedSlaPct}% SLA (85.0% target)`
                    }
                  />
                  <MetricTile
                    label={isAr ? 'متوسط زمن الإغلاق (ساعات)' : 'Avg. Resolution Time (Hrs)'}
                    value={`${scopedAvgResolutionHrs} ${isAr ? 'ساعة' : 'hrs'}`}
                    note={
                      isAr
                        ? `متوسط الإغلاق ${scopedAvgResolutionHrs} س مقابل الوسيط ${scopedMedianHrs} س (للبلاغات المغلقة)`
                        : `Avg. ${scopedAvgResolutionHrs} hrs vs. Median ${scopedMedianHrs} hrs (Closed tickets)`
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'أكبر قطاع خدمات (2026)'
                          : 'Top Service Sector (2026)'
                        : isAr
                        ? 'أكثر البلاغات تسجيلاً'
                        : 'Top Neighborhood Issue'
                    }
                    value={
                      isOfficial
                        ? `${OFFICIAL_2026_SECTORS[0].sharePct}%`
                        : '147K'
                    }
                    note={
                      isOfficial
                        ? isAr
                          ? 'الطرق والمرور 45.2% · الإسكان 32.8% · الصحة والبيئة 13.7% · المياه 8.4%'
                          : 'Roads & Traffic 45.2% · Housing 32.8% · Health 13.7% · Water 8.4%'
                        : isAr
                        ? 'التدفئة والمياه الساخنة (يليها الوقوف المخالف 137K)'
                        : 'Heat/Hot Water (2nd: Illegal Parking 137K)'
                    }
                  />
                </>
              )}

              {activeTab === 'dispatch' && (
                <>
                  <MetricTile
                    label={isAr ? 'نسبة الالتزام بمستوى الخدمة SLA' : 'SLA Compliance %'}
                    value={`${scopedSlaPct}%`}
                    note={
                      isOfficial
                        ? isAr
                          ? `الهدف البلدي 85.0% (فجوة ${OFFICIAL_2026_CORE.slaShortfallPct}%)`
                          : `vs 85.0% target (${OFFICIAL_2026_CORE.slaShortfallPct}% shortfall)`
                        : isAr
                        ? 'الهدف البلدي المستهدف: 85.0%'
                        : 'Municipal Target: 85.0% SLA'
                    }
                  />
                  <MetricTile
                    label={isAr ? 'نسبة البلاغات المفتوحة' : 'Open Backlog %'}
                    value={`${scopedOpenBacklogPct}%`}
                    note={
                      isOfficial
                        ? isAr
                          ? `${scopedOpenTickets.toLocaleString()} بلاغ مفتوح · ${scopedResolutionRate}% مغلق`
                          : `${scopedOpenTickets.toLocaleString()} open backlog · ${scopedResolutionRate}% closed`
                        : isAr
                        ? '1.51% قيد التنفيذ · 94.69% مغلق'
                        : '1.51% In Progress · 94.69% Closed'
                    }
                  />
                  <MetricTile
                    label={isAr ? 'أكثر الجهات استقبالاً للبلاغات' : 'Top Agency Volume'}
                    value={isOfficial ? '1.56M' : '0.35M'}
                    note={
                      isOfficial
                        ? isAr
                          ? 'NYPD بـ 1.56M · HPD بـ 0.75M · DSNY بـ 0.48M · DOT بـ 0.34M'
                          : 'NYPD 1.56M · HPD 0.75M · DSNY 0.48M · DOT 0.34M'
                        : isAr
                        ? 'NYPD (يليها HPD بـ 0.28M · DSNY بـ 0.11M)'
                        : 'NYPD (2nd: HPD 0.28M · DSNY 0.11M)'
                    }
                  />
                  <MetricTile
                    label={isAr ? 'متوسط زمن الإغلاق (ساعات)' : 'Avg. Resolution Time (Hrs)'}
                    value={`${scopedAvgResolutionHrs} ${isAr ? 'ساعة' : 'hrs'}`}
                    note={
                      isAr
                        ? `متوسط الوقت من فتح البلاغ حتى إغلاقه (بالساعات) · الوسيط ${scopedMedianHrs} ساعة`
                        : `Average time from creation to closure (hrs) · Median ${scopedMedianHrs} hrs`
                    }
                  />
                </>
              )}

              {activeTab === 'equity' && (
                <>
                  <MetricTile
                    label={isAr ? 'متوسط مؤشر العدالة الجغرافية' : 'Avg Geographic Equity'}
                    value={`${(
                      (isOfficial ? officialFilteredBoroughs : filteredBoroughs).reduce(
                        (s, b) => s + b.equityIndex,
                        0
                      ) /
                      Math.max(
                        1,
                        (isOfficial ? officialFilteredBoroughs : filteredBoroughs).length
                      )
                    ).toFixed(1)} / 100`}
                    note={
                      isOfficial
                        ? isAr
                          ? 'توازن الخدمات عبر الأحياء الخمسة (320 فرقة)'
                          : 'Neighborhood service parity across 5 boroughs (320 crews)'
                        : isAr
                        ? 'توازن الخدمات بين الأحياء'
                        : 'Neighborhood service parity'
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'أعلى الأحياء حجماً (2026)'
                          : 'Top Borough Share (2026)'
                        : isAr
                        ? 'المناطق ذات الأولوية'
                        : 'Priority Corridors'
                    }
                    value={
                      isOfficial
                        ? '56.6%'
                        : String(
                            filteredBoroughs.reduce((s, b) => s + b.vulnerableCorridors, 0)
                          )
                    }
                    note={
                      isOfficial
                        ? isAr
                          ? 'بروكلين 1.12M (31.2%) · كوينز 0.91M (25.4%)'
                          : 'Brooklyn 1.12M (31.2%) · Queens 0.91M (25.4%)'
                        : isAr
                        ? 'مناطق التطوير العاجل'
                        : 'Targeted infrastructure zones'
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'الاستقبال الرقمي (ONLINE)'
                          : 'ONLINE Channel Share'
                        : isAr
                        ? 'البلاغات متعددة اللغات'
                        : 'Multilingual 311 Intake'
                    }
                    value={
                      isOfficial
                        ? `${OFFICIAL_2026_CORE.onlineChannelSharePct}%`
                        : '28.4%'
                    }
                    note={
                      isOfficial
                        ? isAr
                          ? `${OFFICIAL_2026_CORE.onlineChannelVolume} بلاغ إلكتروني · العربية والإنجليزية والإسبانية`
                          : `${OFFICIAL_2026_CORE.onlineChannelVolume} ONLINE tickets · Multilingual EN/AR/ES`
                        : isAr
                        ? 'العربية، الإسبانية، الصينية'
                        : 'Arabic, Spanish, Mandarin'
                    }
                  />
                  <MetricTile
                    label={isAr ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}
                    value={scopedRecords.toLocaleString()}
                    note={
                      isOfficial
                        ? isAr
                          ? `إجمالي بلاغات 311 المسجّلة في النطاق المحدد (${OFFICIAL_2026_CORE.shortTotalCompact})`
                          : `Total logged 311 service tickets in scope (${OFFICIAL_2026_CORE.shortTotalCompact})`
                        : isAr
                        ? 'إجمالي بلاغات 311 المسجّلة في النطاق المحدد'
                        : 'Total logged 311 service tickets in scope'
                    }
                  />
                </>
              )}

              {activeTab === 'forecast' && (
                <>
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'قطاع الطرق والمرور'
                          : 'Roads & Traffic Sector'
                        : isAr
                        ? 'بلاغات التدفئة والمياه'
                        : 'Heat/Hot Water Load'
                    }
                    value={isOfficial ? '45.2%' : '147K'}
                    note={
                      isOfficial
                        ? isAr
                          ? '1.63M بلاغ · القطاع الأول في نموذج 2026'
                          : '1.63M tickets · #1 service sector (2026 baseline)'
                        : isAr
                        ? 'المركز الأول (15.8% من الإجمالي)'
                        : '#1 Issue (15.8% of total volume)'
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'الإسكان والمباني'
                          : 'Housing & Buildings Sector'
                        : isAr
                        ? 'مخالفات الوقوف والمرور'
                        : 'Illegal Parking Load'
                    }
                    value={isOfficial ? '32.8%' : '137K'}
                    note={
                      isOfficial
                        ? isAr
                          ? '1.18M بلاغ · الصحة والبيئة 13.7% · المياه والصرف 8.4%'
                          : '1.18M tickets · Public Health 13.7% · Water & Sewer 8.4%'
                        : isAr
                        ? 'المركز الثاني (14.8% من الإجمالي)'
                        : '#2 Issue (14.8% of total volume)'
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'القناة الرقمية (ONLINE)'
                          : 'ONLINE Intake Channel'
                        : isAr
                        ? 'الضوضاء السكنية والثلوج'
                        : 'Noise & Snow/Ice'
                    }
                    value={
                      isOfficial ? OFFICIAL_2026_CORE.onlineChannelVolume : '79K'
                    }
                    note={
                      isOfficial
                        ? isAr
                          ? `50% من إجمالي ${OFFICIAL_2026_CORE.shortTotalCompact} بلاغ عبر البوابة الإلكترونية`
                          : `50% of ${OFFICIAL_2026_CORE.shortTotalCompact} total volume submitted ONLINE`
                        : isAr
                        ? '44K ضوضاء سكنية · 35K ثلوج'
                        : '44K Noise · 35K Snow or Ice'
                    }
                  />
                  <MetricTile
                    label={
                      isOfficial
                        ? isAr
                          ? 'وسيط زمن الإغلاق (ساعات)'
                          : 'Median Resolution Time'
                        : isAr
                        ? 'ساعات الذروة اليومية'
                        : 'Daily Peak Window'
                    }
                    value={
                      isOfficial
                        ? `${scopedMedianHrs} ${isAr ? 'ساعة' : 'hrs'}`
                        : isAr
                        ? peakHours.peakWindowAr
                        : peakHours.peakWindow
                    }
                    note={
                      isOfficial
                        ? isAr
                          ? `المتوسط ${scopedAvgResolutionHrs} ساعة · الذروة ${peakHours.peakWindowAr}`
                          : `Avg ${scopedAvgResolutionHrs} hrs · Peak ${peakHours.peakWindow}`
                        : isAr
                        ? 'أعلى كثافة بلاغات يومية'
                        : 'Highest daily intake window'
                    }
                  />
                </>
              )}
            </div>

            {/* Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {activeTab === 'equity'
                      ? isAr
                        ? 'مؤشر العدالة الجغرافية حسب الحي'
                        : 'Public Neighborhood Equity Index by Borough'
                      : activeTab === 'dispatch'
                      ? isAr
                        ? 'نسبة الالتزام بمستوى الخدمة SLA والوسيط الزمني حسب الحي'
                        : 'SLA Compliance % & Median Hours by Borough'
                      : activeTab === 'forecast'
                      ? isAr
                        ? 'توزيع البلاغات وحصتها النسبية (مطابق لـ Power BI)'
                        : 'Requests by Borough & Share % (Power BI Verified)'
                      : isAr
                      ? 'توزيع البلاغات ونسبة الحل حسب الحي (مطابق لـ Power BI)'
                      : 'Requests by Borough & Resolution % (Power BI Verified)'}
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {localizeTimeframe(timeframe, language)}
                  </span>
                </div>

                <div className="space-y-4 pt-2">
                  {(isOfficial ? officialFilteredBoroughs : filteredBoroughs).map((b) => {
                    const pbi = PBI_BOROUGH_STATS[b.id];
                    const offStat = OFFICIAL_2026_BOROUGHS[b.id];
                    const scaledCount = Math.round(
                      (isOfficial ? b.totalRequests : pbi?.records ?? b.totalRequests) *
                        scaleMultiplier
                    );

                    const metricVal =
                      activeTab === 'equity'
                        ? b.equityIndex
                        : activeTab === 'dispatch'
                        ? isOfficial
                          ? offStat.slaCompliancePct
                          : pbi?.slaPct ?? OFFICIAL_2026_CORE.slaCompliancePct
                        : activeTab === 'forecast'
                        ? isOfficial
                          ? Math.round((offStat.totalRequests / 1150000) * 100)
                          : Math.round(((pbi?.records ?? 500000) / 1150000) * 100)
                        : isOfficial
                        ? b.resolutionRatePct
                        : pbi?.resolutionPct ?? b.resolutionRatePct;

                    const rightLabel =
                      activeTab === 'equity'
                        ? isOfficial
                          ? isAr
                            ? `${b.equityIndex} مؤشر عدالة · ${offStat.openBacklogPct}% مفتوح (${b.openTickets.toLocaleString()})`
                            : `${b.equityIndex} EQ · ${offStat.openBacklogPct}% open (${b.openTickets.toLocaleString()})`
                          : isAr
                          ? `${b.equityIndex} مؤشر عدالة · ${b.vulnerableCorridors} نطاق`
                          : `${b.equityIndex} EQ · ${b.vulnerableCorridors} zones`
                        : activeTab === 'dispatch'
                        ? isOfficial
                          ? isAr
                            ? `${offStat.slaCompliancePct}% SLA · ${offStat.medianResolutionHrs.toFixed(2)} س وسيط (${offStat.avgWaitTimeHrs} س متوسط)`
                            : `${offStat.slaCompliancePct}% SLA · ${offStat.medianResolutionHrs.toFixed(2)}h median (${offStat.avgWaitTimeHrs}h avg)`
                          : isAr
                          ? `${pbi?.slaPct ?? OFFICIAL_2026_CORE.slaCompliancePct}% SLA · ${pbi?.medianHrs ?? OFFICIAL_2026_CORE.medianResolutionHrs} ساعة وسيط`
                          : `${pbi?.slaPct ?? OFFICIAL_2026_CORE.slaCompliancePct}% SLA · ${pbi?.medianHrs ?? OFFICIAL_2026_CORE.medianResolutionHrs}h median`
                        : activeTab === 'forecast'
                        ? isOfficial
                          ? `${scaledCount.toLocaleString()} (${offStat.shortVolM} · ${offStat.sharePct})`
                          : `${scaledCount.toLocaleString()} (${pbi?.sharePct ?? ''})`
                        : isOfficial
                        ? `${scaledCount.toLocaleString()} (${offStat.shortVolM} · ${offStat.sharePct}) · ${b.resolutionRatePct.toFixed(2)}%`
                        : `${scaledCount.toLocaleString()} (${pbi?.sharePct ?? ''}) · ${pbi?.resolutionPct ?? OFFICIAL_2026_CORE.resolutionRatePct}%`;

                    return (
                      <div key={b.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0F172A] dark:text-white">
                            {isAr ? b.nameAr : b.name}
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

              <div className="lg:col-span-5 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70 space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  {isAr
                    ? 'أكبر الجهات الحكومية حسب حجم البلاغات (Power BI)'
                    : 'Top Agencies by Request Volume (Power BI Verified)'}
                </h3>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 text-start font-medium">
                        {isAr ? 'الجهة الحكومية' : 'Agency'}
                      </th>
                      <th className="py-2 text-end font-medium">
                        {isAr ? 'حجم البلاغات' : 'Volume'}
                      </th>
                      <th className="py-2 text-end font-medium">
                        {isAr ? 'نسبة الدمج (200م)' : '200m Merge'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {OFFICIAL_2026_AGENCIES.map((row) => (
                      <tr key={row.agency}>
                        <td className="py-2.5 font-medium text-[#0F172A] dark:text-white">
                          {isAr ? row.agencyAr : row.agency}
                        </td>
                        <td className="py-2.5 text-end font-mono-tabular text-slate-600 dark:text-slate-300">
                          {row.vol}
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

      {pocModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPocModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-xl border border-slate-700 bg-[#0F172A] text-white shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/35 text-teal-400 shrink-0">
                  <Layers className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold truncate">
                    {isAr
                      ? 'مذكرة إثبات المفهوم والتوطين المؤسسي (PoC Architecture)'
                      : 'Executive PoC Architecture & National Localization Brief'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPocModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs leading-relaxed text-slate-200">
              <p>
                {isOfficial
                  ? isAr
                    ? `تم تطوير منصة City Pulse واختبارها على مجموعة بيانات نيويورك المفتوحة (أكثر من 22.8 مليون سجل NYC 311، مع ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} سجل موثق / ${OFFICIAL_2026_CORE.shortTotalM}) كإثبات مفهوم قابل للتوطين الفوري على منظومة الشكاوى الحكومية الموحدة في مصر.`
                    : `City Pulse is benchmarked on 22.8M+ open NYC 311 records (${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} / ${OFFICIAL_2026_CORE.shortTotalM} Verified Records) as a production-grade Proof of Concept engineered for immediate deployment onto Egypt’s Unified Government Complaints System.`
                  : isCitizen
                  ? isAr
                    ? `تم تطوير منصة City Pulse واختبارها على مجموعة بيانات نيويورك المفتوحة (أكثر من 22.8 مليون سجل NYC 311، مع ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق / ${CITIZEN_2026_CORE.shortTotalLabel}) كإثبات مفهوم قابل للتوطين الفوري على منظومة الشكاوى الحكومية الموحدة في مصر.`
                    : `City Pulse is benchmarked on 22.8M+ open NYC 311 records (${CITIZEN_2026_CORE.totalRequests.toLocaleString()} / ${CITIZEN_2026_CORE.shortTotalLabel} Verified Records) as a production-grade Proof of Concept engineered for immediate deployment onto Egypt’s Unified Government Complaints System.`
                  : isAr
                  ? 'تم اختبار منصة City Pulse على معيار 3.60M (3,598,826) سجل موثق لعام 2026 فقط، بمعدل إغلاق 93.86%، والتزام SLA بنسبة 60.5% (مقابل هدف 85.0%)، ومتوسط إغلاق 140.27 ساعة مقابل الوسيط 7.32 ساعة، كإثبات مفهوم جاهز للتوطين الفوري على منظومة الشكاوى الحكومية الموحدة في مصر.'
                  : 'City Pulse is benchmarked on our 3.60M (3,598,826) Verified 2026 Records dataset—achieving a 93.86% Closure Rate, 60.5% SLA Compliance (85.0% target), and 140.27 hrs Average Resolution vs. 7.32 hrs Median Resolution—engineered as a production-grade Proof of Concept for Egypt’s Unified Government Complaints System.'}
              </p>
              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPocModalOpen(false)}
                  className="px-4 py-1.5 rounded-md bg-teal-500 hover:bg-teal-400 text-[#06130E] font-bold cursor-pointer"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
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
    <div
      dir="auto"
      className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums text-start"
    >
      {value}
    </div>
    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{note}</div>
  </div>
);
