import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Building2,
  Database,
  CheckCircle2,
  Gamepad2,
  MapPin,
  Clock,
  CheckCircle,
  Activity,
  X,
  Image as ImageIcon,
  Construction,
  Home as HomeIcon,
  Leaf,
  Droplets,
  Gauge,
} from 'lucide-react';
import { AppRole, BoroughId, Language, PageId, ThemeSettings } from '../types';
import { useCityData } from '../context/CityDataContext';
import {
  buildCitizenLiveMetrics,
  CITIZEN_2026_CORE,
} from '../data/citizen2026Baseline';
import { getUiStrings, TRANSLATIONS, localizeSeverity, localizeStatus } from '../i18n';
import { getCitizenHomeStrings } from '../i18nCitizenHome';
import { CityPulseLogo } from '../components/CityPulseLogo';
import {
  CitizenSectorKey,
  CitizenTicketTrackerCard,
} from '../components/CitizenHomeInteractive';

const LIBERTY_HARBOR_IMAGE =
  '/assets/aistudio/365ba278-d8b3-4f47-b137-b3e1837594b3_5b08d74f.webp';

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
  onStartSectorReport?: (sector: CitizenSectorKey) => void;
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

const LibertyShowcasePanel: React.FC<{
  caption: string;
  subcaption: string;
  compact?: boolean;
}> = ({ caption, subcaption, compact = false }) => {
  const [imgMissing, setImgMissing] = useState(false);

  return (
    <div
      className={`relative rounded-2xl border border-teal-500/20 bg-gradient-to-b from-[#0A1E36] via-[#071527] to-[#061324] overflow-hidden flex flex-col justify-between ${
        compact ? 'min-h-[260px]' : 'min-h-[340px] lg:min-h-[400px]'
      }`}
    >
      {!imgMissing ? (
        <>
          <img
            src={LIBERTY_HARBOR_IMAGE}
            alt="Statue of Liberty overlooking New York Harbor with glowing teal civic data pulse waves"
            referrerPolicy="no-referrer"
            onError={() => setImgMissing(true)}
            className="absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061324] via-[#061324]/30 to-[#061324]/45"
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(15,171,125,0.22),transparent_68%)]"
        />
      )}

      <div className="relative z-10 p-4 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-teal-200">
        <span>NYC 311 · NEW YORK HARBOR</span>
        <span>2026</span>
      </div>

      <div className="relative z-10 p-4 pt-6 border-t border-white/10 bg-gradient-to-t from-[#061324]/95 to-transparent">
        <div className="text-xs font-semibold text-white">{caption}</div>
        <div className="text-[11px] text-slate-300 mt-0.5">{subcaption}</div>
      </div>
    </div>
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  language,
  activeRole,
  onSelectRole,
  onNavigate,
  onStartSectorReport,
}) => {
  const t = TRANSLATIONS[language];
  const ui = getUiStrings(language);
  const cs = getCitizenHomeStrings(language);
  const isAr = language === 'ar';
  const { metrics, tickets, boroughs, setFocusedHazardTicketId } = useCityData();

  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
    ticketId: string;
  } | null>(null);
  const [trackedTicketId, setTrackedTicketId] = useState<string>('');
  const [selectedBoroughFilter, setSelectedBoroughFilter] = useState<BoroughId | 'all'>('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const boroughNameMap = useMemo(
    () => Object.fromEntries(boroughs.map((b) => [b.id, isAr ? b.nameAr : b.name])),
    [boroughs, isAr]
  );

  // Focused, GovTech Citizen Home view strictly for Citizen / NYC Resident role
  if (activeRole === 'citizen') {
    const citizenMetrics = buildCitizenLiveMetrics(metrics);
    const filteredReports = (
      selectedBoroughFilter === 'all'
        ? tickets
        : tickets.filter((tk) => tk.borough === selectedBoroughFilter)
    ).slice(0, 6);

    const handleSectorReport = (sectorKey: CitizenSectorKey) => {
      if (onStartSectorReport) {
        onStartSectorReport(sectorKey);
      } else {
        onNavigate('citizen', 'report');
      }
    };

    const scrollToTrackerSection = () => {
      const el = document.getElementById('citizen-report-tracker');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    const sectorCards: Array<{
      key: CitizenSectorKey;
      icon: React.FC<{ className?: string }>;
      accentText: string;
      accentBorder: string;
    }> = [
      {
        key: 'water',
        icon: Droplets,
        accentText: 'text-sky-600 dark:text-sky-400',
        accentBorder: 'hover:border-sky-400/60',
      },
      {
        key: 'housing',
        icon: HomeIcon,
        accentText: 'text-[#0284C7] dark:text-[#38BDF8]',
        accentBorder: 'hover:border-[#38BDF8]/60',
      },
      {
        key: 'roads',
        icon: Construction,
        accentText: 'text-[#059669] dark:text-[#10B981]',
        accentBorder: 'hover:border-[#0FAB7D]/60',
      },
      {
        key: 'health',
        icon: Leaf,
        accentText: 'text-teal-600 dark:text-teal-400',
        accentBorder: 'hover:border-teal-400/60',
      },
    ];

    return (
      <div className="bg-[#F8FAFC] dark:bg-[#061324] text-[#0F172A] dark:text-slate-100 min-h-[calc(100vh-105px)] transition-colors duration-150">
        {/* 1. Iconic Dark Navy & Emerald GovTech Hero anchored by the Statue of Liberty + Teal Pulse Waves */}
        <section className="relative overflow-hidden bg-[#061324] text-white border-b border-teal-500/15">
          {/* Subtle Architectural Coordinate Grid Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(23, 107, 107, 0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(23, 107, 107, 0.24) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
              maskImage:
                'radial-gradient(ellipse 75% 85% at 78% 45%, black 20%, transparent 82%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 75% 85% at 78% 45%, black 20%, transparent 82%)',
            }}
          />

          {/* Seamless Right-Side Statue of Liberty & NYC Harbor Pulse Artwork */}
          {!heroImgFailed && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 end-0 w-full lg:w-[62%] overflow-hidden"
            >
              <img
                src={LIBERTY_HARBOR_IMAGE}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-[center_26%] lg:object-[62%_24%] opacity-40 sm:opacity-55 lg:opacity-90 select-none"
              />
              {/* Directional Navy Blend Scrim for Crisp Headline Legibility (LTR & RTL safe) */}
              <div className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-[#061324] via-[#061324]/82 lg:via-[#061324]/55 to-[#061324]/15" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061324] via-transparent to-[#061324]/45" />
            </div>
          )}

          {/* Soft Emerald Ambient Depth Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(50% 60% at 18% 35%, rgba(15, 171, 125, 0.12) 0%, rgba(6, 19, 36, 0) 70%)',
            }}
          />

          <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 py-14 sm:py-20 lg:py-24">
            <div className="max-w-2xl space-y-5">
              {/* Clean Unboxed Active Role Metadata Eyebrow */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular font-semibold tracking-wide text-[#0FAB7D]">
                <span>{cs.roleMetaEyebrow}</span>
              </div>

              <h1
                style={{ textWrap: 'balance' }}
                className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-white leading-[1.08]"
              >
                {cs.heroHeadline}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                {cs.heroDesc}
              </p>

              {/* Primary Emerald CTA + Citizen Quick Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('citizen', 'report')}
                  className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#0FAB7D] hover:bg-[#0D966D] text-[#031410] text-sm sm:text-base font-bold tracking-tight shadow-[0_0_28px_rgba(15,171,125,0.34)] transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0FAB7D]"
                >
                  <span>{cs.ctaSubmit311}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('explorer')}
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-slate-700/90 bg-[#0A1E36]/80 hover:border-teal-400/50 hover:bg-[#0D2542] text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4 text-[#0FAB7D] shrink-0" />
                  <span>{cs.ctaExploreMap}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('citizen', 'academy')}
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-slate-700/80 bg-[#08172B]/70 hover:border-sky-400/50 hover:bg-[#0C213B] text-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Gamepad2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <span>{cs.ctaGameCenter}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Container */}
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
          {/* 2. Verified 2026 Citizen Key Metrics Strip (Full-Width 4-Column Row) */}
          <section
            aria-label="2026 NYC 311 Key Metrics"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] shadow-xs dark:shadow-none">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Activity className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <span>{cs.metricRecordsLabel}</span>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
                  {citizenMetrics.totalRequests.toLocaleString()}
                </span>
                <span className="text-xs font-mono-tabular font-semibold text-[#059669] dark:text-[#0FAB7D]">
                  {CITIZEN_2026_CORE.shortTotalLabel}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {cs.metricRecordsSub}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] shadow-xs dark:shadow-none">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <CheckCircle className="w-4 h-4 text-[#0FAB7D] shrink-0" />
                <span>{cs.metricClosureLabel}</span>
              </div>
              <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono-tabular text-[#059669] dark:text-[#10B981]">
                {citizenMetrics.resolutionRatePct.toFixed(2)}%
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {cs.metricClosureSub}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] shadow-xs dark:shadow-none">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Gauge className="w-4 h-4 text-teal-500 dark:text-teal-400 shrink-0" />
                <span>{cs.metricSlaLabel}</span>
              </div>
              <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
                {citizenMetrics.slaCompliancePct.toFixed(1)}%
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {cs.metricSlaSub}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] shadow-xs dark:shadow-none">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Clock className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <span>{cs.metricResolutionLabel}</span>
              </div>
              <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono-tabular text-[#0284C7] dark:text-[#38BDF8]">
                {citizenMetrics.avgWaitTimeHrs.toFixed(2)} {t.kpiHoursUnit}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {cs.metricResolutionSub}
              </p>
            </div>
          </section>

          {/* 3. Citizen Complaint Sectors (Interactive Quick-Select Report Cards) */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-mono-tabular font-semibold tracking-wider text-[#059669] dark:text-[#0FAB7D]">
                  {cs.sectorsEyebrow}
                </p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                  {cs.sectorsTitle}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
                  {cs.sectorsSubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {sectorCards.map(({ key, icon: Icon, accentText, accentBorder }) => {
                const info = cs.sectors[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSectorReport(key)}
                    className={`group text-start rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] p-5 flex flex-col justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 ${accentBorder} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0FAB7D]`}
                  >
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#061324] border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                        <Icon className={`w-5 h-5 ${accentText}`} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#0F172A] dark:text-white leading-snug">
                          {info.title}
                        </h3>
                        <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
                          {info.agency}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {info.desc}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-[#059669] dark:text-[#0FAB7D]">
                      <span>{cs.sectorActionLabel}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Live 311 Report Status Tracker & Latest Neighborhood Reports Feed */}
          <section id="citizen-report-tracker" className="scroll-mt-20 space-y-5">
            <div>
              <p className="text-xs font-mono-tabular font-semibold tracking-wider text-[#0284C7] dark:text-[#38BDF8]">
                {cs.trackerSectionEyebrow}
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                {cs.trackerSectionTitle}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
                {cs.trackerSectionSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5">
                <CitizenTicketTrackerCard
                  language={language}
                  tickets={tickets}
                  boroughs={boroughs}
                  boroughNameMap={boroughNameMap}
                  selectedBorough={selectedBoroughFilter}
                  onSelectBorough={setSelectedBoroughFilter}
                  trackedTicketId={trackedTicketId}
                  onTrackedTicketIdChange={setTrackedTicketId}
                  onInspectTicketOnMap={(tk) => {
                    setFocusedHazardTicketId(tk.id);
                    onNavigate('explorer');
                  }}
                />
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] overflow-hidden shadow-xs dark:shadow-none">
                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                        {t.latestReportsTitle}
                      </h3>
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

                  {/* Clean Segmented 5-Borough Interactive Filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedBoroughFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        selectedBoroughFilter === 'all'
                          ? 'bg-[#0FAB7D] text-[#031410] font-bold'
                          : 'bg-slate-100 dark:bg-[#061324] text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {cs.allBoroughsFilter}
                    </button>
                    {boroughs.map((b) => {
                      const active = selectedBoroughFilter === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBoroughFilter(b.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0FAB7D] text-[#031410] font-bold'
                              : 'bg-slate-100 dark:bg-[#061324] text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                          }`}
                        >
                          {isAr ? b.nameAr : b.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredReports.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      {cs.boroughFilterEmpty}
                    </div>
                  ) : (
                    filteredReports.map((ticket) => {
                      const statusClass =
                        ticket.status === 'Resolved'
                          ? 'text-[#059669] dark:text-[#10B981]'
                          : 'text-[#0284C7] dark:text-[#38BDF8]';

                      const severityTextClass =
                        ticket.severity === 'Critical'
                          ? 'text-red-600 dark:text-red-400'
                          : ticket.severity === 'High'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-sky-600 dark:text-sky-400';

                      return (
                        <article
                          key={ticket.id}
                          className="p-4 sm:px-6 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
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
                                className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 group cursor-pointer"
                                title={ui.viewAttachedPhoto}
                              >
                                <img
                                  src={ticket.evidencePreviewUrl}
                                  alt={ticket.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                                <span className="absolute bottom-0.5 end-0.5 p-0.5 rounded bg-slate-950/70 text-white">
                                  <ImageIcon className="w-2.5 h-2.5" />
                                </span>
                              </button>
                            )}

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTrackedTicketId(ticket.id);
                                    scrollToTrackerSection();
                                  }}
                                  className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                                >
                                  {ticket.id}
                                </button>
                                <span aria-hidden="true" className="text-slate-400">
                                  ·
                                </span>
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  {boroughNameMap[ticket.borough] ?? ticket.borough}
                                </span>
                                <span aria-hidden="true" className="text-slate-400">
                                  ·
                                </span>
                                <span className={`font-semibold ${severityTextClass}`}>
                                  {localizeSeverity(ticket.severity, language)}
                                </span>
                              </div>

                              <h4 className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
                                {ticket.title}
                              </h4>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  <span>{ticket.address}</span>
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{ticket.agency}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 shrink-0">
                            <span className={`text-xs font-bold ${statusClass}`}>
                              {localizeStatus(ticket.status, language)}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-slate-400">
                              {ticket.confirmations} {ui.confirmations}
                            </span>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Minimalist Citizen Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800/80 mt-6">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <CityPulseLogo className="h-6 w-auto shrink-0" showGlow={false} />
              <span>{ui.homeFooterCitizen}</span>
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
      {/* 1. Minimalist Deep Night Blue Hero Section with Side Statue of Liberty */}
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
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
            <div className="lg:col-span-8 max-w-3xl">
              <div className="inline-flex items-center gap-3 mb-2">
                <span className="text-sm sm:text-base font-bold tracking-tight text-white">
                  {t.brandName}
                </span>
                <CityPulseLogo className="h-10 w-auto shrink-0" />
              </div>

              <p className="text-xs font-mono-tabular font-semibold tracking-wider uppercase text-[#10B981]">
                {ui.homeHeroRecordsTag}
              </p>

              <h1
                style={{ textWrap: 'balance' }}
                className="mt-4 text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.07]"
              >
                {ui.homeHeroTitle}
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                {ui.homeHeroSubtitle}
              </p>
            </div>

            <div className="lg:col-span-4">
              <LibertyShowcasePanel
                caption={
                  isAr
                    ? 'منصة NYC 311 للذكاء الحضري'
                    : 'NYC 311 Civic Intelligence'
                }
                subcaption={
                  isAr
                    ? 'تحليل الأحياء الخمسة والاستجابة الذكية'
                    : '5-borough analytics & public safety platform'
                }
              />
            </div>
          </div>

          {/* Crisp Single-Line Live Telemetry Strip (Bound to CityDataContext) */}
          <div className="mt-10 pt-8 border-t border-slate-800/90 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-400">
                {ui.homeKpiTotalLabel}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-white font-mono-tabular">
                  {metrics.totalRequests.toLocaleString()}
                </span>
                {metrics.newlySubmittedCount > 0 && (
                  <span className="text-[11px] font-mono-tabular font-semibold text-[#10B981]">
                    +{metrics.newlySubmittedCount} {ui.live}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {ui.homeKpiTotalCaption}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {ui.homeKpiResolutionLabel}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-[#10B981] font-mono-tabular">
                {metrics.resolutionRatePct.toFixed(2)}%
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {ui.homeKpiResolutionCaption}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {ui.homeKpiAvgTimeLabel}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-[#38BDF8] font-mono-tabular">
                {metrics.avgWaitTimeHrs.toFixed(2)} {ui.hoursUnit}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {ui.homeKpiAvgTimeCaption}
              </p>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {ui.homeKpiAcademyLabel}
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-bold text-white font-mono-tabular">
                {ui.homeKpiAcademyLevels}
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {ui.homeKpiAcademyCaption}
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
              {ui.homeRoleEyebrow}
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {ui.homeRoleTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            {ui.homeRoleHint}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const roleCardCopy = ui.homeRoleCards[card.id];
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
                      {roleCardCopy.tag}
                    </span>
                    {isCurrent && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: card.accentHex }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{ui.active}</span>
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
                      {roleCardCopy.title}
                    </h3>
                  </div>

                  <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                    {roleCardCopy.description}
                  </p>

                  <ul className="mt-6 pt-5 border-t border-slate-800/90 space-y-2.5 text-xs text-slate-300">
                    {roleCardCopy.highlights.map((item) => (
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
                    {roleCardCopy.cta}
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
                {ui.homeAcademyEyebrow}
              </div>

              <h2
                style={{ textWrap: 'balance' }}
                className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight"
              >
                {ui.homeAcademyTitle}
              </h2>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {ui.homeAcademyDesc}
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
                  {ui.homeAcademySideTitle}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {ui.homeAcademySideDesc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('citizen', 'academy')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-sm font-semibold text-[#06130E] transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{ui.homeAcademyCta}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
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
              {ui.homeFooterAcademy}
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