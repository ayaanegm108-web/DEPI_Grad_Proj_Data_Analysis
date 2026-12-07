import React, { useEffect, useMemo, useState } from 'react';
import {
  Sliders,
  Users,
  RotateCcw,
  ArrowUpRight,
  CheckCircle2,
  FileDown,
  ShieldCheck,
  Gamepad2,
  Building2,
  Activity,
  Clock,
  AlertTriangle,
  Layers,
  Filter,
} from 'lucide-react';
import {
  AppRole,
  BoroughId,
  CivicTicket,
  IncidentCategory,
  Language,
  PageId,
  PersonaRole,
} from '../types';
import {
  CATEGORY_META,
  PERSONA_PROFILES,
} from '../data/nycData';
import { useCityData } from '../context/CityDataContext';
import { CityExplorerGoogleMap } from '../components/CityExplorerGoogleMap';
import { downloadExecutiveBoroughPdf } from '../utils/generateBoroughReportPdf';
import { TRANSLATIONS } from '../i18n';
import { ProximitySafetyRadarBanner } from '../components/ProximitySafetyRadarBanner';

interface CityExplorerPageProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey: boolean;
  activeRole: AppRole;
  onChangeRole: (role: AppRole) => void;
  tickets: CivicTicket[];
  onNavigate: (page: PageId, subTab?: 'report' | 'academy') => void;
}

export const CityExplorerPage: React.FC<CityExplorerPageProps> = ({
  language,
  darkMode,
  hasMapsKey,
  activeRole,
  onChangeRole,
  tickets,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const {
    boroughs: liveBoroughs,
    metrics: liveMetrics,
    getFilteredKpis,
    focusedHazardTicketId,
    setFocusedHazardTicketId,
  } = useCityData();
  const isOfficialOrResearcher =
    activeRole === 'official' || activeRole === 'researcher';

  const [persona, setPersona] = useState<PersonaRole>(
    activeRole === 'citizen'
      ? 'citizen'
      : activeRole === 'researcher'
      ? 'analyst'
      : 'dispatch'
  );
  const [mapBoroughFilter, setMapBoroughFilter] = useState<BoroughId | 'all'>('all');
  const [focusedBorough, setFocusedBorough] = useState<BoroughId>('queens');
  const [categoryFilter, setCategoryFilter] = useState<IncidentCategory | 'all'>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets[0]?.id ?? null
  );
  const [pdfDownloadNotice, setPdfDownloadNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!focusedHazardTicketId) return;
    const match = tickets.find((tk) => tk.id === focusedHazardTicketId);
    if (match) {
      setMapBoroughFilter('all');
      setCategoryFilter('all');
      setFocusedBorough(match.borough);
      setSelectedTicketId(match.id);
    }
    setFocusedHazardTicketId(null);
  }, [focusedHazardTicketId, tickets, setFocusedHazardTicketId]);

  // Real-time What-If Resource & SLA Simulator (Government Official & Researcher only)
  const [totalCrews, setTotalCrews] = useState<number>(242);
  const [overtimeBudgetM, setOvertimeBudgetM] = useState<number>(14.5);
  const [preventiveSharePct, setPreventiveSharePct] = useState<number>(32);
  const [equityBoostWeight, setEquityBoostWeight] = useState<number>(60);

  const handleResetSimulation = () => {
    setTotalCrews(242);
    setOvertimeBudgetM(14.5);
    setPreventiveSharePct(32);
    setEquityBoostWeight(60);
  };

  const simulatedBoroughs = useMemo(() => {
    const baselineCrews = 242;
    const crewRatio = isOfficialOrResearcher ? totalCrews / baselineCrews : 1;
    const budgetFactor = isOfficialOrResearcher
      ? 1 + (overtimeBudgetM - 14.5) * 0.015
      : 1;
    const preventiveFactor = isOfficialOrResearcher
      ? 1 + (preventiveSharePct - 32) * 0.004
      : 1;

    return liveBoroughs.map((b) => {
      const vulnerabilityBonus = isOfficialOrResearcher
        ? b.equityIndex < 92
          ? (equityBoostWeight / 100) * 0.14
          : (equityBoostWeight / 100) * 0.03
        : 0;

      const effectiveCapacity = crewRatio * budgetFactor * (1 + vulnerabilityBonus);
      const projectedCrews = Math.max(
        10,
        Math.round(b.crewAllocation * effectiveCapacity)
      );
      const projectedResolution = Math.max(
        2.1,
        Number(
          (b.avgResolutionHours / (effectiveCapacity * preventiveFactor)).toFixed(1)
        )
      );
      const equityGain = isOfficialOrResearcher
        ? (crewRatio - 1) * 6 +
          (preventiveSharePct - 32) * 0.12 +
          (b.equityIndex < 92 ? (equityBoostWeight - 50) * 0.08 : 0)
        : 0;

      const projectedEquity = Math.min(
        99.5,
        Math.max(76, Number((b.equityIndex + equityGain).toFixed(1)))
      );

      return {
        ...b,
        projectedCrews,
        projectedResolution,
        projectedEquity,
        projectedBacklogDays: Math.max(
          1.2,
          Number(((b.openTickets / (projectedCrews * 145)) / preventiveFactor).toFixed(1))
        ),
      };
    });
  }, [
    liveBoroughs,
    isOfficialOrResearcher,
    totalCrews,
    overtimeBudgetM,
    preventiveSharePct,
    equityBoostWeight,
  ]);

  const activeBorough =
    simulatedBoroughs.find((b) => b.id === focusedBorough) ?? simulatedBoroughs[0];

  const citywideSummary = useMemo(() => {
    const avgRes =
      simulatedBoroughs.reduce((acc, b) => acc + b.projectedResolution, 0) /
      simulatedBoroughs.length;
    const avgEq =
      simulatedBoroughs.reduce((acc, b) => acc + b.projectedEquity, 0) /
      simulatedBoroughs.length;
    const avgBacklog =
      simulatedBoroughs.reduce((acc, b) => acc + b.projectedBacklogDays, 0) /
      simulatedBoroughs.length;
    const annualSavingsM = Number(
      (
        (preventiveSharePct - 20) * 0.42 +
        (totalCrews > 240 ? (totalCrews - 240) * 0.05 : 0) -
        Math.max(0, overtimeBudgetM - 18) * 0.35
      ).toFixed(1)
    );
    return {
      avgRes: avgRes.toFixed(1),
      avgEq: avgEq.toFixed(1),
      avgBacklog: avgBacklog.toFixed(1),
      annualSavingsM: Math.max(1.2, annualSavingsM).toFixed(1),
    };
  }, [simulatedBoroughs, preventiveSharePct, totalCrews, overtimeBudgetM]);

  const visibleTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchesBorough =
        mapBoroughFilter === 'all' ? true : t.borough === mapBoroughFilter;
      const matchesCategory =
        categoryFilter === 'all' ? true : t.category === categoryFilter;
      return matchesBorough && matchesCategory;
    });
  }, [tickets, mapBoroughFilter, categoryFilter]);

  // Dynamic real-time KPIs driven by active Borough × Category filters + live citizen reports + official closures
  const filteredKpis = useMemo(
    () => getFilteredKpis(mapBoroughFilter, categoryFilter),
    [getFilteredKpis, mapBoroughFilter, categoryFilter]
  );

  const activeBoroughLabel = useMemo(() => {
    if (mapBoroughFilter === 'all') {
      return language === 'ar' ? 'جميع الأحياء الخمسة' : 'All 5 NYC Boroughs';
    }
    const found = liveBoroughs.find((b) => b.id === mapBoroughFilter);
    return found ? (language === 'ar' ? found.nameAr : found.name) : mapBoroughFilter;
  }, [mapBoroughFilter, liveBoroughs, language]);

  const activeCategoryLabel = useMemo(() => {
    if (categoryFilter === 'all') {
      return language === 'ar' ? 'كل تصنيفات 311' : 'All 311 Categories';
    }
    return language === 'ar'
      ? CATEGORY_META[categoryFilter].labelAr
      : CATEGORY_META[categoryFilter].label;
  }, [categoryFilter, language]);

  const hasActiveFilter = mapBoroughFilter !== 'all' || categoryFilter !== 'all';

  const selectedTicket =
    visibleTickets.find((t) => t.id === selectedTicketId) ?? visibleTickets[0] ?? null;

  const effectivePersonaKey: PersonaRole = isOfficialOrResearcher
    ? persona
    : 'citizen';
  const activePersona = PERSONA_PROFILES[effectivePersonaKey];

  const handleSelectBoroughTab = (next: BoroughId | 'all') => {
    setMapBoroughFilter(next);
    if (next !== 'all') {
      setFocusedBorough(next);
      const firstInBorough = tickets.find(
        (t) =>
          t.borough === next &&
          (categoryFilter === 'all' || t.category === categoryFilter)
      );
      if (firstInBorough) {
        setSelectedTicketId(firstInBorough.id);
      }
    }
  };

  const handleGenerateBoroughPdf = () => {
    const boroughTickets = tickets.filter((t) => t.borough === activeBorough.id);
    const fileName = downloadExecutiveBoroughPdf(activeBorough, boroughTickets, {
      totalCrews,
      overtimeBudgetM,
      preventiveSharePct,
      equityBoostWeight,
      roleLabel:
        activeRole === 'official'
          ? 'Government Official / Policy Director'
          : 'Data Researcher / Urban Analyst',
    });
    setPdfDownloadNotice(
      language === 'ar'
        ? `تم تصدير التقرير التنفيذي للحي بنجاح: ${fileName}`
        : `Downloaded official Executive Borough Report: ${fileName}`
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* 200m Proximity Safety Radar (Citizen View) */}
      {activeRole === 'citizen' && (
        <ProximitySafetyRadarBanner
          language={language}
          tickets={tickets}
          onViewHazardOnMap={(hazardTicket) => {
            setMapBoroughFilter('all');
            setCategoryFilter('all');
            setFocusedBorough(hazardTicket.borough);
            setSelectedTicketId(hazardTicket.id);
          }}
        />
      )}

      {/* Page Header + Role-Aware Perspective Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {language === 'ar'
              ? `بوابة نيويورك 311 · ${filteredKpis.totalRequests.toLocaleString()} سجل موثق · ${activeBoroughLabel}${
                  categoryFilter !== 'all' ? ` · ${activeCategoryLabel}` : ''
                } · نسبة الحل ${filteredKpis.resolutionRatePct.toFixed(1)}%`
              : `NYC 311 Operations · ${filteredKpis.totalRequests.toLocaleString()} Verified Records · ${activeBoroughLabel}${
                  categoryFilter !== 'all' ? ` · ${activeCategoryLabel}` : ''
                } · ${filteredKpis.resolutionRatePct.toFixed(1)}% Resolution`}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {activeRole === 'official'
              ? language === 'ar'
                ? 'الرئيسية والمؤشرات التنفيذية للأحياء'
                : 'Executive Overview & Five-Borough Operations'
              : t.explorerCitizenTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {activeRole === 'official'
              ? language === 'ar'
                ? 'راقب مؤشرات الأحياء الخمسة، واستكشف البلاغات على الخريطة التفاعلية، وحاكِ توزيع الفرق الميدانية ووقت الاستجابة.'
                : 'Monitor five-borough KPIs, inspect live 311 hotspots on the interactive map, and model crew allocation impact.'
              : language === 'ar'
              ? 'استكشف بلاغات 311 المفتوحة في أحياء نيويورك الخمسة وتعرّف على مؤشرات الشفافية ومستوى الخدمة في حيّك.'
              : 'Browse active 311 street reports across all five NYC boroughs and inspect neighborhood response transparency.'}
          </p>
        </div>

        {/* Role-aware perspective switcher: Official sees executive lenses only; Citizen sees public resident lens */}
        {isOfficialOrResearcher ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0F1624] rounded-lg border border-slate-200 dark:border-slate-800">
              {(['mayor', 'dispatch', 'analyst'] as PersonaRole[]).map((role) => {
                const p = PERSONA_PROFILES[role];
                const active = persona === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setPersona(role)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {language === 'ar' ? p.titleAr : p.title}
                  </button>
                );
              })}
            </div>
            {activeRole === 'official' && (
              <button
                type="button"
                onClick={() => onNavigate('official_dispatch')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-[#06130E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {language === 'ar'
                    ? 'إدارة البلاغات الحية'
                    : 'Live Dispatch & Triage'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-medium">
              {language === 'ar'
                ? 'وضع المواطن: الشفافية العامة للأحياء'
                : 'Citizen View · Public Neighborhood Transparency'}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Executive Filter Bar + Dynamically Recalculated KPI Cards (Government Official) */}
      {activeRole === 'official' && (
        <div className="space-y-4">
          {/* Synchronized Borough & Complaint Category Controls */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 me-1">
                <Filter className="w-3.5 h-3.5 text-[#10B981]" />
                <span>{language === 'ar' ? 'تصفية الأحياء:' : 'Borough:'}</span>
              </span>
              <button
                type="button"
                onClick={() => handleSelectBoroughTab('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  mapBoroughFilter === 'all'
                    ? 'bg-[#10B981] text-[#06130E] border-[#10B981]'
                    : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {language === 'ar' ? 'جميع الأحياء' : 'All Boroughs'}
              </button>
              {liveBoroughs.map((b) => {
                const active = mapBoroughFilter === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBoroughTab(b.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#10B981] text-[#06130E] border-[#10B981]'
                        : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {language === 'ar' ? b.nameAr : b.name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={
                  language === 'ar'
                    ? 'تصفية المؤشرات حسب نوع البلاغ'
                    : 'Filter KPIs by complaint category'
                }
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as IncidentCategory | 'all')
                }
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white cursor-pointer"
              >
                <option value="all">
                  {language === 'ar'
                    ? 'كل تصنيفات البلاغات (311)'
                    : 'All Complaint Categories'}
                </option>
                <option value="noise_complaint">
                  {language === 'ar' ? 'الضوضاء' : 'Noise Complaints'}
                </option>
                <option value="illegal_parking">
                  {language === 'ar'
                    ? 'وقوف السيارات المخالف'
                    : 'Illegal Parking & Driveway'}
                </option>
                <option value="housing_heat">
                  {language === 'ar'
                    ? 'التدفئة والمياه الساخنة'
                    : 'Heat & Hot Water'}
                </option>
                <option value="street_infrastructure">
                  {language === 'ar'
                    ? 'الطرق والأرصفة'
                    : 'Streets & Infrastructure'}
                </option>
                <option value="sanitation">
                  {language === 'ar'
                    ? 'النظافة والصرف'
                    : 'Sanitation & Drainage'}
                </option>
                <option value="electrical_wire">
                  {language === 'ar'
                    ? CATEGORY_META.electrical_wire.labelAr
                    : CATEGORY_META.electrical_wire.label}
                </option>
                <option value="fire_smoke">
                  {language === 'ar'
                    ? CATEGORY_META.fire_smoke.labelAr
                    : CATEGORY_META.fire_smoke.label}
                </option>
                <option value="gas_leak">
                  {language === 'ar'
                    ? CATEGORY_META.gas_leak.labelAr
                    : CATEGORY_META.gas_leak.label}
                </option>
                <option value="flooded_manhole">
                  {language === 'ar'
                    ? CATEGORY_META.flooded_manhole.labelAr
                    : CATEGORY_META.flooded_manhole.label}
                </option>
                <option value="park_hazards">
                  {language === 'ar'
                    ? CATEGORY_META.park_hazards.labelAr
                    : CATEGORY_META.park_hazards.label}
                </option>
                <option value="taxi_tlc">
                  {language === 'ar'
                    ? CATEGORY_META.taxi_tlc.labelAr
                    : CATEGORY_META.taxi_tlc.label}
                </option>
              </select>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setMapBoroughFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{language === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                </button>
              )}
            </div>
          </div>

          {/* 4 Reactive Executive KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] transition-colors">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{language === 'ar' ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}</span>
                <Activity className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
                {filteredKpis.totalRequests.toLocaleString()}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {language === 'ar'
                  ? 'إجمالي بلاغات 311 المسجّلة في النطاق المحدد'
                  : 'Total logged 311 service tickets in scope'}
              </p>
              <div className="mt-1 text-[11px] text-[#059669] dark:text-[#10B981] font-mono-tabular flex items-center justify-between gap-2">
                <span>
                  +{filteredKpis.newlySubmittedCount}{' '}
                  {language === 'ar' ? 'بلاغ حي جديد' : 'live session reports'}
                </span>
                {hasActiveFilter && (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {activeBoroughLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] transition-colors">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{language === 'ar' ? 'معدل الإغلاق والحل (%)' : 'Resolution Rate %'}</span>
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#059669] dark:text-[#10B981]">
                {filteredKpis.resolutionRatePct.toFixed(
                  filteredKpis.liveResolvedCount > 0 || filteredKpis.newlySubmittedCount > 0
                    ? 2
                    : 1
                )}
                %
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {language === 'ar'
                  ? 'نسبة البلاغات المغلقة من إجمالي بلاغات 311'
                  : 'Share of closed tickets out of total 311 tickets'}
              </p>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                {filteredKpis.liveResolvedCount > 0
                  ? language === 'ar'
                    ? `+${filteredKpis.liveResolvedCount} بلاغ أُغلق حياً الآن`
                    : `+${filteredKpis.liveResolvedCount} closed live in dispatch`
                  : language === 'ar'
                  ? `معيار ${activeBoroughLabel}`
                  : `${activeBoroughLabel} SLA benchmark`}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] transition-colors">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {language === 'ar'
                    ? 'متوسط زمن الإغلاق (ساعات)'
                    : 'Avg. Resolution Time (Hrs)'}
                </span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0284C7] dark:text-[#38BDF8]">
                {filteredKpis.avgWaitTimeHrs.toFixed(1)}{' '}
                {language === 'ar' ? 'ساعة' : 'hrs'}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {language === 'ar'
                  ? 'متوسط الوقت من فتح البلاغ حتى إغلاقه (بالساعات)'
                  : 'Average time from creation to closure (hrs)'}
              </p>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                {language === 'ar' ? 'المحاكاة:' : 'Simulated:'}{' '}
                {mapBoroughFilter === 'all'
                  ? citywideSummary.avgRes
                  : activeBorough.projectedResolution}{' '}
                {language === 'ar' ? 'ساعة' : 'hrs'}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] transition-colors">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{language === 'ar' ? 'طابور الطوارئ الحرج' : 'Critical Active Queue'}</span>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono-tabular text-rose-600 dark:text-rose-400">
                {filteredKpis.criticalActiveCount}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                {hasActiveFilter
                  ? language === 'ar'
                    ? `${visibleTickets.length} بلاغ نشط ضمن التصفية`
                    : `${visibleTickets.length} live pins in filter`
                  : `${totalCrews} ${language === 'ar' ? 'فرقة ميدانية نشطة' : 'field crews modeled'}`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Executive Brief (Dynamically Reflects Active Filter & Live Telemetry) */}
      <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span>
              {language === 'ar'
                ? persona === 'mayor'
                  ? 'مكتب العمليات البلدية'
                  : persona === 'dispatch'
                  ? 'غرفة التوجيه المشتركة (NYPD · DSNY · DOT · FDNY · DEP)'
                  : persona === 'analyst'
                  ? 'مجلس خدمات الحي المحلي'
                  : 'بوابة المواطن وأكاديمية السلامة'
                : activePersona.department}{' '}
              · {activeBoroughLabel}
              {categoryFilter !== 'all' ? ` · ${activeCategoryLabel}` : ''}
            </span>
            {liveMetrics.newlySubmittedCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[#059669] dark:text-[#10B981] font-mono-tabular text-[10px] font-semibold">
                +{liveMetrics.newlySubmittedCount}{' '}
                {language === 'ar' ? 'بلاغ حي' : 'live'}
              </span>
            )}
          </div>
          <p className="text-sm text-[#0F172A] dark:text-slate-100 leading-relaxed">
            {hasActiveFilter
              ? language === 'ar'
                ? `عرض تفاعلي مفلتر لـ ${activeBoroughLabel} (${activeCategoryLabel}): إجمالي ${filteredKpis.totalRequests.toLocaleString()} بلاغ موثق بنسبة إغلاق ${filteredKpis.resolutionRatePct.toFixed(
                    1
                  )}% ومتوسط انتظار ${filteredKpis.avgWaitTimeHrs.toFixed(
                    1
                  )} ساعة، مع ${filteredKpis.criticalActiveCount} حالة حرجة نشطة على الخريطة.`
                : `Active executive slice for ${activeBoroughLabel} (${activeCategoryLabel}): ${filteredKpis.totalRequests.toLocaleString()} verified records at ${filteredKpis.resolutionRatePct.toFixed(
                    1
                  )}% closure rate, ${filteredKpis.avgWaitTimeHrs.toFixed(
                    1
                  )}h average wait, and ${filteredKpis.criticalActiveCount} active critical alerts.`
              : language === 'ar'
              ? activePersona.priorityBriefAr
              : activePersona.priorityBrief}
          </p>
        </div>
        <div className="shrink-0 text-start md:text-end">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {hasActiveFilter
              ? language === 'ar'
                ? 'حجم الشريحة المفلترة'
                : 'Filtered Slice Volume'
              : language === 'ar'
              ? 'المعيار الأساسي'
              : 'Primary Benchmark'}
          </div>
          <div className="text-base font-bold text-[#0F172A] dark:text-white font-mono-tabular">
            {hasActiveFilter
              ? `${filteredKpis.totalRequests.toLocaleString()} · ${filteredKpis.resolutionRatePct.toFixed(1)}%`
              : `${liveMetrics.totalRequests.toLocaleString()} · ${liveMetrics.resolutionRatePct.toFixed(1)}%`}
          </div>
        </div>
      </div>

      {/* Main Split: Interactive 5-Borough Google Map + Role-Gated Right Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive 5-Borough NYC Google Map */}
        <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  {language === 'ar'
                    ? 'خريطة نيويورك التفاعلية لبلاغات 311'
                    : 'Interactive 5-Borough NYC 311 Hotspot Map'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? 'اختر أي حي أو نقطة بلاغ 311 لعرض تحليل الذكاء الاصطناعي للمنطقة ومعالم الطوارئ'
                    : 'Filter by borough or 311 category and click any pin for live AI Neighborhood Hotspot & Emergency Briefs'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={
                    language === 'ar'
                      ? 'تصفية طبقة البلاغات على الخريطة'
                      : 'Filter incident layer'
                  }
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as IncidentCategory | 'all')
                  }
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                >
                  <option value="all">
                    {language === 'ar'
                      ? `جميع فئات 311 (${visibleTickets.length})`
                      : `All 311 Categories (${visibleTickets.length})`}
                  </option>
                  {(Object.keys(CATEGORY_META) as IncidentCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {language === 'ar'
                        ? CATEGORY_META[cat].labelAr
                        : CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>

                {activeRole === 'citizen' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('citizen', 'report')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{language === 'ar' ? 'تقديم بلاغ' : 'Report Pin'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Live 5-Borough Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectBoroughTab('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                  mapBoroughFilter === 'all'
                    ? 'bg-[#10B981] text-white border-[#10B981]'
                    : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {language === 'ar' ? 'جميع الأحياء (5)' : 'All 5 Boroughs'}
              </button>
              {liveBoroughs.map((b) => {
                const active = mapBoroughFilter === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBoroughTab(b.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#10B981] text-white border-[#10B981]'
                        : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {language === 'ar' ? b.nameAr : b.name} ({b.totalRequests.toLocaleString()})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4">
            <CityExplorerGoogleMap
              language={language}
              darkMode={darkMode}
              hasMapsKey={hasMapsKey}
              selectedBorough={mapBoroughFilter}
              tickets={visibleTickets}
              selectedTicket={selectedTicket}
              onSelectTicket={(ticket) => setSelectedTicketId(ticket.id)}
              onSelectBorough={(borough) => setFocusedBorough(borough)}
            />
          </div>
        </div>

        {/* Right Column: Selected District Telemetry + Role-Specific Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Selected Borough Readout */}
          <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? 'بيانات الحي المحدد'
                    : 'Selected Borough Telemetry'}
                </div>
                <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                  {language === 'ar' ? activeBorough.nameAr : activeBorough.name} (
                  {activeBorough.code})
                </h2>
              </div>
              <div className="text-end">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'مؤشر العدالة' : 'Equity Index'}
                </div>
                <div
                  className="text-2xl font-bold tabular-nums"
                  style={{ color: 'var(--cp-accent)' }}
                >
                  {activeBorough.projectedEquity} / 100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}
                </div>
                <div className="mt-1 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
                  {activeBorough.totalRequests.toLocaleString()}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {language === 'ar'
                    ? 'إجمالي بلاغات 311 المسجّلة في النطاق المحدد'
                    : 'Total logged 311 service tickets in scope'}
                </p>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'معدل الإغلاق والحل (%)' : 'Resolution Rate %'}
                </div>
                <div className="mt-1 text-lg font-bold text-[#10B981] tabular-nums">
                  {activeBorough.resolutionRatePct.toFixed(1)}%
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {language === 'ar'
                    ? 'نسبة البلاغات المغلقة من إجمالي بلاغات 311'
                    : 'Share of closed tickets out of total 311 tickets'}
                </p>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? 'متوسط زمن الإغلاق (ساعات)'
                    : 'Avg. Resolution Time (Hrs)'}
                </div>
                <div className="mt-1 text-lg font-bold text-[#38BDF8] tabular-nums">
                  {activeBorough.avgWaitTimeHrs}{' '}
                  {language === 'ar' ? 'ساعة' : 'hrs'}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {language === 'ar'
                    ? 'متوسط الوقت من فتح البلاغ حتى إغلاقه (بالساعات)'
                    : 'Average time from creation to closure (hrs)'}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              {language === 'ar' ? 'أبرز شكوى في الحي: ' : 'Top 311 Corridor Driver: '}
              <span className="font-semibold text-[#0F172A] dark:text-white">
                {language === 'ar' ? activeBorough.topIssueAr : activeBorough.topIssue}
              </span>
            </div>
          </div>

          {isOfficialOrResearcher ? (
            <>
              {/* Generate Executive Borough PDF Report Card (Official & Researcher) */}
              <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                      {language === 'ar'
                        ? 'مستند رسمي جاهز للاجتماعات التنفيذية'
                        : 'Executive Briefing Document · Official Export'}
                    </div>
                    <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                      {language === 'ar'
                        ? 'تقرير تنفيذي للحي (PDF)'
                        : 'Generate Executive Borough PDF Report'}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {language === 'ar'
                        ? `يُصدّر ملخصاً رسمياً لأهم شكاوى 311 وأوقات استجابة SLA وعبء عمل الوكالات لحي ${activeBorough.nameAr}.`
                        : `Exports an official summary of top 311 complaints, SLA resolution times, geographic equity, and agency workload for ${activeBorough.name}.`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateBoroughPdf}
                  style={{ backgroundColor: 'var(--cp-accent)' }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>
                    {language === 'ar'
                      ? `تصدير التقرير التنفيذي لحي ${activeBorough.nameAr} (PDF)`
                      : `Export ${activeBorough.name} Executive PDF Report`}
                  </span>
                </button>

                {pdfDownloadNotice && (
                  <div className="p-3 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#10B981]" />
                    <span className="truncate">{pdfDownloadNotice}</span>
                  </div>
                )}
              </div>

              {/* What-If Resource & SLA Simulator (Strictly Official & Researcher Only) */}
              <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-[#10B981]" />
                      <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                        {language === 'ar'
                          ? 'محاكي الموارد ووقت الاستجابة (ماذا لو)'
                          : 'What-If Resource & SLA Simulator'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetSimulation}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'ar'
                      ? 'حرّك المنزلقات لاختبار أثر عدد الفرق والميزانية والعدالة الجغرافية على سرعة الحل وجدول الأحياء أدناه.'
                      : 'Adjust staffing, budget, and equity sliders to preview projected SLA speed and borough crew allocations below.'}
                  </p>
                </div>

                {/* Slider 1: Field Crew Allocation */}
                <div>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">
                      {language === 'ar'
                        ? 'إجمالي الفرق الميدانية بالمدينة'
                        : 'Citywide Field Crews'}
                    </span>
                    <span className="font-mono-tabular text-[#0F172A] dark:text-white font-semibold">
                      {totalCrews} {language === 'ar' ? 'فرقة' : 'crews'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={140}
                    max={360}
                    step={2}
                    value={totalCrews}
                    onChange={(e) => setTotalCrews(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Slider 2: Overtime & Surge Budget */}
                <div>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">
                      {language === 'ar'
                        ? 'ميزانية الطوارئ والعمل الإضافي الفصلية'
                        : 'Quarterly Surge & Overtime Budget'}
                    </span>
                    <span className="font-mono-tabular text-[#0F172A] dark:text-white font-semibold">
                      ${overtimeBudgetM.toFixed(1)}M
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={30}
                    step={0.5}
                    value={overtimeBudgetM}
                    onChange={(e) => setOvertimeBudgetM(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Slider 3: Preventive Inspection Share */}
                <div>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">
                      {language === 'ar'
                        ? 'نسبة الفحوصات الوقائية للبنية التحتية'
                        : 'Preventive Infrastructure Share'}
                    </span>
                    <span className="font-mono-tabular text-[#0F172A] dark:text-white font-semibold">
                      {preventiveSharePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={70}
                    step={2}
                    value={preventiveSharePct}
                    onChange={(e) => setPreventiveSharePct(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Slider 4: Vulnerable Corridor Equity Priority */}
                <div>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">
                      {language === 'ar'
                        ? 'وزن الأولوية للمناطق الأكثر احتياجاً'
                        : 'Vulnerable Corridor Equity Weight'}
                    </span>
                    <span className="font-mono-tabular text-[#0F172A] dark:text-white font-semibold">
                      {equityBoostWeight}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={equityBoostWeight}
                    onChange={(e) => setEquityBoostWeight(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {/* Projected Citywide Outcome Row */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-4">
                  <div className="p-3 rounded bg-slate-50 dark:bg-[#090D16]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === 'ar'
                        ? 'متوسط وقت الحل بالمدينة'
                        : 'Avg Citywide Resolution'}
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
                      {citywideSummary.avgRes}{' '}
                      {language === 'ar' ? 'ساعة' : 'hrs'}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-slate-50 dark:bg-[#090D16]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === 'ar'
                        ? 'مؤشر العدالة المتوقع'
                        : 'Projected Equity Index'}
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
                      {citywideSummary.avgEq} / 100
                    </div>
                  </div>
                  <div className="p-3 rounded bg-slate-50 dark:bg-[#090D16]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === 'ar'
                        ? 'مدة تصفية التراكم'
                        : 'Backlog Clearance'}
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
                      {citywideSummary.avgBacklog}{' '}
                      {language === 'ar' ? 'أيام' : 'days'}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-slate-50 dark:bg-[#090D16]">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === 'ar'
                        ? 'الوفر السنوي المتوقع'
                        : 'Annual Cost Avoidance'}
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#059669] dark:text-[#10B981] tabular-nums">
                      ${citywideSummary.annualSavingsM}M
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Citizen Public Transparency & Action Card (What-If Budget Simulator Completely Hidden) */
            <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-5">
              <div className="flex items-center gap-2 text-[#10B981]">
                <ShieldCheck className="w-5 h-5" />
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                  {language === 'ar'
                    ? 'دليل المواطن والسلامة في الحي'
                    : 'Citizen Neighborhood Safety & Transparency'}
                </h2>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'ar'
                  ? `بصفتك مواطناً مقيماً في نيويورك، يمكنك متابعة البلاغات العامة في حي ${activeBorough.nameAr}، وتقديم بلاغ جديد مع إيصال PDF فوري، أو التدرب عبر أكاديمية السلامة ثلاثية الأبعاد ذات الـ 12 مستوى.`
                  : `As an NYC Resident, you can inspect public 311 hotspots in ${activeBorough.name}, file a street hazard report with an instant PDF receipt, or train in our 12-level 3D Safety Academy.`}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-md bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'نسبة الالتزام بـ SLA' : 'Public SLA Rate'}
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#059669] dark:text-[#10B981] tabular-nums">
                    {activeBorough.slaCompliancePct}%
                  </div>
                </div>
                <div className="p-3 rounded-md bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'البلاغات النشطة على الخريطة' : 'Live Map Hotspots'}
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
                    {visibleTickets.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('citizen', 'report')}
                  style={{ backgroundColor: 'var(--cp-accent)' }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  <span>
                    {language === 'ar'
                      ? 'تقديم بلاغ 311 جديد في هذا الحي'
                      : 'Submit a New 311 Incident Report'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('citizen', 'academy')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4 text-[#38BDF8]" />
                  <span>
                    {language === 'ar'
                      ? 'دخول أكاديمية السلامة ثلاثية الأبعاد (12 مستوى)'
                      : 'Launch 12-Level 3D Safety Academy'}
                  </span>
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {language === 'ar'
                    ? 'هل أنت مسؤول حكومي؟'
                    : 'Municipal official or policy analyst?'}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeRole('official')}
                  className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  <Building2 className="w-3 h-3" />
                  <span>
                    {language === 'ar' ? 'تبديل إلى مسؤول حكومي' : 'Switch to Official'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Geographic Equity Index Table */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                {t.equityTableTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isOfficialOrResearcher
                  ? language === 'ar'
                    ? 'نموذج حي يعيد احتساب توزيع الفرق والمناطق ذات الأولوية ومستوى الخدمة SLA تلقائياً عند تعديل المحاكي.'
                    : 'Live model recalculating crew coverage, vulnerable corridors, and projected SLA compliance.'
                  : language === 'ar'
                  ? 'جدول شفافية عام للأحياء الخمسة يوضح البلاغات المفتوحة ومعدلات الحل ومتوسط الانتظار.'
                  : 'Public five-borough transparency table showing open 311 queues and resolution benchmarks.'}
              </p>
            </div>
          </div>
          {isOfficialOrResearcher && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#059669] dark:text-[#10B981] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'متزامن مع منزلقات المحاكي'
                  : 'Synced with What-If Sliders'}
              </span>
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start">
                  {language === 'ar' ? 'الحي' : 'Borough'}
                </th>
                <th className="py-3 px-4 text-end">
                  {language === 'ar' ? 'إجمالي بلاغات 311' : 'Total 311 Requests'}
                </th>
                <th className="py-3 px-4 text-end">
                  {language === 'ar' ? 'البلاغات المفتوحة' : 'Open Tickets'}
                </th>
                <th className="py-3 px-4 text-end">
                  {language === 'ar' ? 'معدل الحل' : 'Resolution Rate'}
                </th>
                <th className="py-3 px-4 text-end">
                  {language === 'ar' ? 'متوسط الانتظار' : 'Avg Wait Time'}
                </th>
                <th className="py-3 px-4 text-end">
                  {isOfficialOrResearcher
                    ? language === 'ar'
                      ? 'الفرق المتوقعة'
                      : 'Projected Crews'
                    : language === 'ar'
                    ? 'الفرق الميدانية'
                    : 'Field Crews'}
                </th>
                <th className="py-3 px-4 text-start w-56">
                  {language === 'ar'
                    ? 'مؤشر العدالة الجغرافية'
                    : 'Geographic Equity Index'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {simulatedBoroughs.map((b) => {
                const isSelected = b.id === focusedBorough;
                return (
                  <tr
                    key={b.id}
                    onClick={() => handleSelectBoroughTab(b.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] dark:text-white">
                      {language === 'ar' ? b.nameAr : b.name}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                      {b.totalRequests.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono-tabular text-slate-600 dark:text-slate-300">
                      {b.openTickets.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono-tabular font-semibold text-[#10B981]">
                      {b.resolutionRatePct.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono-tabular text-slate-600 dark:text-slate-300">
                      {b.avgWaitTimeHrs} {language === 'ar' ? 'ساعة' : 'hrs'}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono-tabular text-[#0F172A] dark:text-white font-semibold">
                      {b.projectedCrews}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${b.projectedEquity}%`,
                              backgroundColor: 'var(--cp-accent)',
                            }}
                          />
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-[#0F172A] dark:text-white w-10 text-end">
                          {b.projectedEquity}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
