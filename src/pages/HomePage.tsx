import React, { useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Building2,
  Database,
  CheckCircle2,
  Gamepad2,
  PlusCircle,
  MapPin,
  Clock,
  CheckCircle,
  AlertTriangle,
  Activity,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { AppRole, Language, PageId, ThemeSettings } from '../types';
import { useCityData } from '../context/CityDataContext';
import {
  buildCitizenLiveMetrics,
  CITIZEN_2026_CORE,
} from '../data/citizen2026Baseline';
import { TRANSLATIONS, localizeSeverity, localizeStatus } from '../i18n';
import { CityPulseLogo } from '../components/CityPulseLogo';
import { ProximitySafetyRadarBanner } from '../components/ProximitySafetyRadarBanner';

interface HomePageProps {
  language: Language;
  theme: ThemeSettings;
  activeRole: AppRole;
  onSelectRole: (
    role: AppRole,
    targetPage: PageId,
    subTab?: 'report' | 'academy'
  ) => void;
  onNavigate: (page: PageId, subTab?: 'report' | 'academy') => void;
}

const ROLE_CARDS: Array<{
  id: AppRole;
  label: string;
  labelAr: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  targetPage: PageId;
  subTab?: 'report' | 'academy';
  cta: string;
  ctaAr: string;
  accentHex: string;
  highlights: string[];
  highlightsAr: string[];
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}> = [
  {
    id: 'citizen',
    label: '01 · Citizen',
    labelAr: '01 · مواطن',
    title: 'Citizen / NYC Resident',
    titleAr: 'مواطن / مقيم في نيويورك',
    description:
      'File geolocated 311 hazard tickets with instant PDF receipts, inspect public neighborhood safety, and play the 12-Level Safety Academy.',
    descriptionAr:
      'أبلغ عن مخاطر 311 مع إيصال PDF فوري، واستعرض شفافية الحي، وتدرّب داخل أكاديمية السلامة ذات الـ 12 مستوى.',
    targetPage: 'citizen',
    subTab: 'report',
    cta: 'Enter as Citizen',
    ctaAr: 'الدخول كمواطن',
    accentHex: '#10B981',
    highlights: [
      '311 Reporting & PDF Summary Receipts',
      '12-Level Native 3D Safety Academy (Tab B)',
      'Public Neighborhood Transparency Map',
    ],
    highlightsAr: [
      'بلاغات 311 وتنزيل ملخص PDF فوري',
      'أكاديمية السلامة ثلاثية الأبعاد (12 مستوى)',
      'خريطة الشفافية العامة للحي',
    ],
    icon: ShieldCheck,
  },
  {
    id: 'official',
    label: '02 · Official',
    labelAr: '02 · مسؤول حكومي',
    title: 'Government Official / Mayor',
    titleAr: 'مسؤول حكومي / صانع قرار',
    description:
      'Run What-If crew & SLA budget simulations, generate Executive Borough PDF Briefs, and oversee all 4 Power BI command views.',
    descriptionAr:
      'شغّل محاكي الموارد ووقت الاستجابة، وأصدر التقارير التنفيذية للأحياء بصيغة PDF، وتابع لوحات Power BI الكاملة.',
    targetPage: 'explorer',
    cta: 'Enter as Official',
    ctaAr: 'الدخول كمسؤول حكومي',
    accentHex: '#38BDF8',
    highlights: [
      'What-If Resource & SLA Simulator',
      'Executive Borough PDF Brief Generator',
      'Field Dispatch & 4-Page Power BI Hub',
    ],
    highlightsAr: [
      'محاكي الموارد ووقت الاستجابة (What-If)',
      'تصدير التقرير التنفيذي للحي (PDF)',
      'العمليات الميدانية ومركز Power BI الكامل',
    ],
    icon: Building2,
  },
  {
    id: 'researcher',
    label: '03 · Researcher',
    labelAr: '03 · باحث بيانات',
    title: 'Data Researcher / Analyst',
    titleAr: 'باحث ومحلل بيانات',
    description:
      'Inspect the 3,598,826 (3.60M) Verified Records NYC 311 schema, export clean CSV datasets, explore longitudinal trends, and query AI Copilot insights.',
    descriptionAr:
      'استكشف مخطط 3,598,826 سجل موثق (3.60M)، وصدّر بيانات CSV النظيفة، وحلّلها عبر المساعد الذكي.',
    targetPage: 'analytics',
    cta: 'Enter as Researcher',
    ctaAr: 'الدخول كباحث بيانات',
    accentHex: '#10B981',
    highlights: [
      '3,598,826 (3.60M) Verified Records NYC 311 Schema Explorer',
      'One-Click Borough & Incident CSV Exports',
      'Longitudinal Trends & AI Copilot Insights',
    ],
    highlightsAr: [
      'مستكشف مخطط بيانات NYC 311 الكامل',
      'تصدير فوري لملفات CSV للأحياء والبلاغات',
      'تقارير Power BI ورؤى المساعد الذكي',
    ],
    icon: Database,
  },
];

const ACADEMY_BOROUGHS = [
  {
    name: 'Manhattan',
    nameAr: 'مانهاتن',
    levels: 'Levels 01–03',
    levelsAr: 'المستويات 01–03',
    agencies: 'NYPD · DSNY · Parking',
    agenciesAr: 'NYPD · DSNY · المرور',
  },
  {
    name: 'The Bronx',
    nameAr: 'برونكس',
    levels: 'Levels 04–06',
    levelsAr: 'المستويات 04–06',
    agencies: 'DOT · HPD · FDNY Gas',
    agenciesAr: 'DOT · HPD · طوارئ الغاز FDNY',
  },
  {
    name: 'Brooklyn',
    nameAr: 'بروكلين',
    levels: 'Levels 07–09',
    levelsAr: 'المستويات 07–09',
    agencies: 'ConEd · Parks · TLC',
    agenciesAr: 'ConEd · الحدائق · TLC',
  },
  {
    name: 'Queens',
    nameAr: 'كوينز',
    levels: 'Levels 10–12',
    levelsAr: 'المستويات 10–12',
    agencies: 'DEP · DOB · Master',
    agenciesAr: 'DEP · DOB · التحدي النهائي',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  language,
  activeRole,
  onSelectRole,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const { metrics, tickets, boroughs, setFocusedHazardTicketId } = useCityData();
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
    ticketId: string;
  } | null>(null);

  const boroughNameMap = Object.fromEntries(
    boroughs.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  // Focused, fast Citizen Home view strictly for Citizen role
  if (activeRole === 'citizen') {
    const citizenMetrics = buildCitizenLiveMetrics(metrics);
    const latestReports = tickets.slice(0, 6);
    const activeOpenCount = tickets.filter((tk) => tk.status !== 'Resolved').length;

    return (
      <div className="bg-[#F8FAFC] dark:bg-[#090D16] text-[#0F172A] dark:text-slate-100 min-h-[calc(100vh-105px)] transition-colors duration-150">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
          {/* 0. 200m Proximity Safety Radar (Citizen View) */}
          <ProximitySafetyRadarBanner
            language={language}
            tickets={tickets}
            onViewHazardOnMap={(hazardTicket) => {
              setFocusedHazardTicketId(hazardTicket.id);
              onNavigate('explorer');
            }}
          />

          {/* 1. Focused Header + Prominent Oversized "Submit 311 Report" CTA */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] p-6 sm:p-10 shadow-sm dark:shadow-none">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="text-xs font-mono-tabular font-semibold tracking-wider uppercase text-[#059669] dark:text-[#10B981]">
                    {t.citizenStatusEyebrow}
                  </span>
                </div>
                <h1
                  style={{ textWrap: 'balance' }}
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white leading-tight"
                >
                  {t.citizenHomeTitle}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.citizenHomeSubtitle}
                </p>
              </div>

              <div className="shrink-0 w-full lg:w-auto">
                <button
                  type="button"
                  onClick={() => onNavigate('citizen', 'report')}
                  className="group w-full lg:w-auto inline-flex flex-col items-center sm:items-start justify-center gap-1.5 px-8 py-5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#06130E] shadow-lg shadow-emerald-600/20 dark:shadow-emerald-950/60 transition-all duration-200 hover:scale-[1.015] active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
                >
                  <span className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-tight">
                    <PlusCircle className="w-6 h-6 shrink-0" />
                    <span>{t.submit311ReportCta}</span>
                    <ArrowRight className="w-5 h-5 rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                  </span>
                  <span className="text-xs font-medium text-[#06291D]/90">
                    {t.submit311ReportSub}
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Quick City Status Summary (Live 2026 Citizen Baseline) */}
            <div className="mt-8 pt-7 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Activity className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{t.kpiTotalRequests}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
                    {citizenMetrics.totalRequests.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-mono-tabular font-semibold text-[#059669] dark:text-[#10B981]">
                    {CITIZEN_2026_CORE.shortTotalLabel}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t.kpiTotalTicketsCaption}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <CheckCircle className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>{t.kpiResolutionRate}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold font-mono-tabular text-[#059669] dark:text-[#10B981]">
                    {citizenMetrics.resolutionRatePct.toFixed(2)}%
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    {citizenMetrics.slaCompliancePct}% SLA
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t.kpiResolutionRateCaption}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{t.kpiAvgWaitTime}</span>
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0284C7] dark:text-[#38BDF8]">
                  {citizenMetrics.avgWaitTimeHrs.toFixed(2)} {t.kpiHoursUnit}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {isAr
                    ? `متوسط الإغلاق · الوسيط ${citizenMetrics.medianResolutionHrs.toFixed(2)} ساعة`
                    : `Avg. time to close · Median ${citizenMetrics.medianResolutionHrs.toFixed(2)} hrs`}
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/70">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t.kpiOpenReports}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
                    {citizenMetrics.openBacklogPct.toFixed(1)}%
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    ({activeOpenCount} {isAr ? 'مباشر' : 'live'})
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {isAr
                    ? `${citizenMetrics.openRequests.toLocaleString()} بلاغ مفتوح ضمن نطاق 2026`
                    : `${citizenMetrics.openRequests.toLocaleString()} open backlog tickets in 2026 scope`}
                </p>
              </div>
            </div>
          </section>

          {/* 3. Latest Neighborhood Reports Feed */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden shadow-sm dark:shadow-none">
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-white">
                  {t.latestReportsTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.latestReportsSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('explorer')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer shrink-0"
              >
                <MapPin className="w-4 h-4" />
                <span>{t.viewOnExplorerMap}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {latestReports.map((ticket) => {
                const severityClass =
                  ticket.severity === 'Critical'
                    ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70'
                    : ticket.severity === 'High'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
                    : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70';

                const statusClass =
                  ticket.status === 'Resolved'
                    ? 'text-[#059669] dark:text-[#10B981]'
                    : 'text-[#0284C7] dark:text-[#38BDF8]';

                return (
                  <article
                    key={ticket.id}
                    className="p-5 sm:px-6 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      {ticket.evidencePreviewUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              url: ticket.evidencePreviewUrl!,
                              title: ticket.title,
                              ticketId: ticket.id,
                            })
                          }
                          className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 group cursor-pointer"
                          title={
                            isAr
                              ? 'عرض صورة الدليل المرفقة'
                              : 'View attached photo evidence'
                          }
                        >
                          <img
                            src={ticket.evidencePreviewUrl}
                            alt={ticket.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <span className="absolute bottom-0.5 right-0.5 p-0.5 rounded bg-slate-950/70 text-white">
                            <ImageIcon className="w-2.5 h-2.5" />
                          </span>
                        </button>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            {ticket.id}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {boroughNameMap[ticket.borough] ?? ticket.borough}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${severityClass}`}
                          >
                            {localizeSeverity(ticket.severity, language)}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white truncate">
                          {ticket.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{ticket.address}</span>
                          </span>
                          <span>·</span>
                          <span>{ticket.agency}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 shrink-0">
                      <span className={`text-xs font-bold ${statusClass}`}>
                        {localizeStatus(ticket.status, language)}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-400">
                        {ticket.confirmations} {isAr ? 'تأكيد' : 'confirmations'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* Minimalist Citizen Footer (Plans & Pricing intentionally omitted for Citizens) */}
        <footer className="border-t border-slate-200 dark:border-slate-800/80 mt-6">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <CityPulseLogo className="h-6 w-auto shrink-0" showGlow={false} />
              <span>
                {isAr
                  ? `نبض المدينة للاستخبارات البلدية · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} سجل موثق (${CITIZEN_2026_CORE.shortTotalLabel}) · نسخة أحياء نيويورك الخمسة`
                  : `City Pulse Municipal Intelligence · ${CITIZEN_2026_CORE.totalRequests.toLocaleString()} Verified Records (${CITIZEN_2026_CORE.shortTotalLabel}) · Five-Borough Edition`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => onNavigate('explorer')}
                className="hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.navExplorer}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('citizen', 'academy')}
                className="hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.navCitizen}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.navAnalytics}
              </button>
            </div>
          </div>
        </footer>

        {/* Clickable Photo Evidence Lightbox */}
        {lightboxImage && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full rounded-xl border border-slate-700 bg-[#0F1624] overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-white font-semibold truncate">
                  <span className="font-mono-tabular text-[#38BDF8] me-2">
                    {lightboxImage.ticketId}
                  </span>
                  <span>{lightboxImage.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close photo preview"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 bg-black/50 flex items-center justify-center">
                <img
                  src={lightboxImage.url}
                  alt={lightboxImage.title}
                  className="max-h-[70vh] w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#090D16] text-slate-100 min-h-[calc(100vh-105px)]">
      {/* 1. Minimalist Deep Night Blue Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        {/* Subtle restrained atmospheric radial depth — no clutter */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 55% at 50% 0%, rgba(56, 189, 248, 0.11) 0%, rgba(16, 185, 129, 0.05) 38%, rgba(9, 13, 22, 0) 75%)',
          }}
        />

        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-8 pt-14 pb-14 sm:pt-20 sm:pb-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-3 mb-2">
              <span className="text-sm sm:text-base font-bold tracking-tight text-white">
                {t.brandName}
              </span>
              <CityPulseLogo className="h-10 w-auto shrink-0" />
            </div>

            <p className="text-xs font-mono-tabular font-semibold tracking-wider uppercase text-[#10B981]">
              {isAr
                ? `${metrics.totalRequests.toLocaleString()} سجل موثق — أكثر من 900 ألف بلاغ`
                : `${metrics.totalRequests.toLocaleString()} VERIFIED RECORDS · NYC 311`}
            </p>

            <h1
              style={{ textWrap: 'balance' }}
              className="mt-4 text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.07]"
            >
              {isAr
                ? 'الذكاء الحضري الفوري لنيويورك 311 وبوابة سلامة المواطنين.'
                : 'Real-Time NYC 311 Urban Intelligence & Citizen Safety.'}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              {isAr
                ? 'منصة موحدة تربط بلاغات المواطنين الميدانية، ومحاكاة الموارد البلدية، وتحليلات Power BI، وأكاديمية السلامة ثلاثية الأبعاد عبر الأحياء الخمسة.'
                : 'One institutional portal uniting geolocated 311 reporting, five-borough SLA simulation, embedded Power BI intelligence, and our interactive 12-level 3D Safety Academy.'}
            </p>
          </div>

          {/* Crisp Single-Line Live Telemetry Strip (Bound to CityDataContext) */}
          <div className="mt-10 pt-8 border-t border-slate-800/90 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-400">
                {isAr ? 'إجمالي بلاغات 311' : 'Total 311 Tickets'}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-white font-mono-tabular">
                  {metrics.totalRequests.toLocaleString()}
                </span>
                {metrics.newlySubmittedCount > 0 && (
                  <span className="text-[11px] font-mono-tabular font-semibold text-[#10B981]">
                    +{metrics.newlySubmittedCount} {isAr ? 'مباشر' : 'live'}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {isAr
                  ? 'إجمالي بلاغات 311 المسجّلة في النطاق المحدد'
                  : 'Total logged 311 service tickets in scope'}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {isAr ? 'معدل الإغلاق والحل (%)' : 'Resolution Rate %'}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-[#10B981] font-mono-tabular">
                {metrics.resolutionRatePct.toFixed(1)}%
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {isAr
                  ? 'نسبة البلاغات المغلقة من إجمالي بلاغات 311'
                  : 'Share of closed tickets out of total 311 tickets'}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {isAr ? 'متوسط زمن الإغلاق (ساعات)' : 'Avg. Resolution Time (Hrs)'}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-[#38BDF8] font-mono-tabular">
                {metrics.avgWaitTimeHrs.toFixed(2)} {isAr ? 'ساعة' : 'hrs'}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {isAr
                  ? 'متوسط الوقت من فتح البلاغ حتى إغلاقه (بالساعات)'
                  : 'Average time from creation to closure (hrs)'}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {isAr ? 'أكاديمية السلامة 3D' : '3D Safety Training'}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-white font-mono-tabular">
                12 {isAr ? 'مستوى' : 'Levels'}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {isAr
                  ? 'تدريبات تفاعلية ثلاثية الأبعاد للسلامة المدنية'
                  : 'Interactive 3D civic hazard drills'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three Clear Role Entry Cards */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
              {isAr ? 'اختر بوابتك التشغيلية' : 'Role-Based Portal Entry'}
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isAr
                ? 'اختر دورك للدخول المباشر'
                : 'Select Your Role to Begin'}
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            {isAr
              ? 'يمكنك تبديل الدور في أي وقت من الشريط العلوي'
              : 'Switch roles anytime from the top navigation bar'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isCurrent = activeRole === card.id;
            const isSky = card.accentHex === '#38BDF8';
            const hoverGlowClass = isSky
              ? 'hover:border-[#38BDF8]/65 hover:shadow-[0_16px_42px_-12px_rgba(56,189,248,0.32),0_0_0_1px_rgba(56,189,248,0.22)]'
              : 'hover:border-[#10B981]/65 hover:shadow-[0_16px_42px_-12px_rgba(16,185,129,0.32),0_0_0_1px_rgba(16,185,129,0.22)]';
            const activeGlowClass = isSky
              ? 'border-[#38BDF8]/80 bg-[#101B2D] shadow-[0_10px_30px_-12px_rgba(56,189,248,0.25)]'
              : 'border-[#10B981]/80 bg-[#101B2D] shadow-[0_10px_30px_-12px_rgba(16,185,129,0.25)]';
            const topGlowGradient = isSky
              ? 'radial-gradient(85% 60% at 50% 0%, rgba(56, 189, 248, 0.14) 0%, rgba(56, 189, 248, 0) 72%)'
              : 'radial-gradient(85% 60% at 50% 0%, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0) 72%)';

            return (
              <article
                key={card.id}
                onClick={() =>
                  onSelectRole(card.id, card.targetPage, card.subTab)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRole(card.id, card.targetPage, card.subTab);
                  }
                }}
                className={`group relative overflow-hidden rounded-xl border p-7 bg-[#0F1624] flex flex-col justify-between transform-gpu transition-all duration-300 ease-out hover:scale-[1.02] hover:-translate-y-1 active:scale-[0.995] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] ${
                  isCurrent
                    ? `${activeGlowClass} ${hoverGlowClass}`
                    : `border-slate-800 hover:bg-[#121D31] ${hoverGlowClass}`
                }`}
              >
                {/* Soft Top Ambient Glow Layer on Hover */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
                  style={{ background: topGlowGradient }}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-mono-tabular font-semibold text-slate-400 group-hover:text-slate-300 transition-colors duration-300">
                      {isAr ? card.labelAr : card.label}
                    </span>
                    {isCurrent && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: card.accentHex }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'النشط الآن' : 'Active'}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex items-center gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-lg bg-[#090D16] border border-slate-800 flex items-center justify-center shrink-0 transition-all duration-300 ease-out group-hover:scale-105 ${
                        isSky
                          ? 'group-hover:border-[#38BDF8]/50 group-hover:shadow-[0_0_18px_rgba(56,189,248,0.22)]'
                          : 'group-hover:border-[#10B981]/50 group-hover:shadow-[0_0_18px_rgba(16,185,129,0.22)]'
                      }`}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: card.accentHex }}
                      />
                    </div>
                    <h3 className="text-xl font-bold text-white leading-snug">
                      {isAr ? card.titleAr : card.title}
                    </h3>
                  </div>

                  <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                    {isAr ? card.descriptionAr : card.description}
                  </p>

                  <ul className="mt-6 pt-5 border-t border-slate-800/90 space-y-2.5 text-xs text-slate-300">
                    {(isAr ? card.highlightsAr : card.highlights).map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: card.accentHex }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative z-10 mt-7 pt-4 border-t border-slate-800/70 flex items-center justify-between">
                  <span
                    className="text-xs font-semibold tracking-wide"
                    style={{ color: card.accentHex }}
                  >
                    {isAr ? card.ctaAr : card.cta}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 transition-all duration-300" />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Dedicated '12-Level Safety Academy' Showcase Banner Linking to Citizen Portal -> Tab B */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-8 pb-16">
        <div className="rounded-xl border border-slate-800 bg-[#0F1624] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-8 p-7 sm:p-10 space-y-5">
              <div className="text-xs font-mono-tabular font-semibold uppercase tracking-wider text-[#38BDF8]">
                {isAr
                  ? 'أكاديمية السلامة الميدانية · محاكاة ثلاثية الأبعاد مدمجة'
                  : 'NATIVE 3D SIMULATION · CITIZEN SAFETY ACADEMY'}
              </div>

              <h2
                style={{ textWrap: 'balance' }}
                className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight"
              >
                {isAr
                  ? 'أكاديمية السلامة ثلاثية الأبعاد — 12 مستوى عبر 4 أحياء'
                  : '12-Level Safety Academy Across 4 NYC Boroughs'}
              </h2>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {isAr
                  ? 'خض 12 مهمة تفاعلية واقعية في شوارع مانهاتن وبرونكس وبروكلين وكوينز لتعلم البروتوكول الصحيح للتعامل مع شكاوى 311 والطوارئ الحضرية مع طقس ديناميكي ورادار حي.'
                  : 'Step into sunlit and storm-swept NYC neighborhoods across Manhattan, The Bronx, Brooklyn, and Queens. Complete 12 hands-on 311 field missions with dynamic rain weather, tactical radar, and 12 civic safety badges.'}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {ACADEMY_BOROUGHS.map((b) => (
                  <div
                    key={b.name}
                    className="p-3.5 rounded-lg border border-slate-800 bg-[#090D16]"
                  >
                    <div className="text-xs font-bold text-white">
                      {isAr ? b.nameAr : b.name}
                    </div>
                    <div className="mt-1 text-[11px] font-mono-tabular text-[#10B981]">
                      {isAr ? b.levelsAr : b.levels}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {isAr ? b.agenciesAr : b.agencies}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 p-7 sm:p-10 border-t lg:border-t-0 lg:border-s border-slate-800 bg-[#0B111E] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-lg bg-[#090D16] border border-slate-800 flex items-center justify-center">
                  <Gamepad2 className="w-5 h-5 text-[#10B981]" />
                </div>
                <div className="text-sm font-semibold text-white">
                  {isAr
                    ? 'العب مباشرة داخل بوابة المواطن والأكاديمية'
                    : 'Playable Natively in Citizen Academy'}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {isAr
                    ? 'يدعم وضع ملء الشاشة، والتحكم بلوحة المفاتيح أو اللمس، وواجهة ثنائية اللغة (العربية والإنجليزية) دون مغادرة المنصة.'
                    : 'Includes fullscreen mode, keyboard & touch controls, dynamic weather, and bilingual EN/AR guidance directly inside City Pulse.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('citizen', 'academy')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-sm font-semibold text-[#06130E] transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'ابدأ أكاديمية السلامة (12 مستوى)'
                    : 'Launch 12-Level Safety Academy'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Minimalist Footer */}
      <footer className="border-t border-slate-800/80">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <CityPulseLogo className="h-6 w-auto shrink-0" showGlow={false} />
            <span>{t.footerNotice}</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.navExplorer}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('citizen', 'academy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isAr ? 'أكاديمية السلامة' : '12-Level Academy'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.navAnalytics}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.navPricing}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
