import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Clock,
  Flame,
  Scale,
  TrendingUp,
} from 'lucide-react';
import { BoroughId, Language } from '../types';
import { useCityData } from '../context/CityDataContext';

interface ResearcherTrendsPageProps {
  language: Language;
}

type TrendSeriesId = 'all' | 'heat' | 'parking' | 'noise' | 'sanitation';
type SeasonFilter = 'all' | 'winter' | 'summer' | 'storm';

interface YearlyTrendPoint {
  year: string;
  all: number;
  heat: number;
  parking: number;
  noise: number;
  sanitation: number;
  winterShare: number;
  summerShare: number;
  stormShare: number;
}

const MULTI_YEAR_SERIES: YearlyTrendPoint[] = [
  {
    year: '2021',
    all: 178400,
    heat: 42100,
    parking: 49200,
    noise: 38900,
    sanitation: 24800,
    winterShare: 0.34,
    summerShare: 0.29,
    stormShare: 0.14,
  },
  {
    year: '2022',
    all: 194250,
    heat: 47600,
    parking: 55400,
    noise: 41200,
    sanitation: 26300,
    winterShare: 0.35,
    summerShare: 0.30,
    stormShare: 0.13,
  },
  {
    year: '2023',
    all: 211680,
    heat: 53400,
    parking: 63800,
    noise: 44700,
    sanitation: 28100,
    winterShare: 0.33,
    summerShare: 0.31,
    stormShare: 0.16,
  },
  {
    year: '2024',
    all: 226940,
    heat: 58900,
    parking: 71200,
    noise: 47900,
    sanitation: 29400,
    winterShare: 0.36,
    summerShare: 0.30,
    stormShare: 0.17,
  },
  {
    year: '2025',
    all: 241136,
    heat: 65200,
    parking: 78400,
    noise: 51100,
    sanitation: 31200,
    winterShare: 0.37,
    summerShare: 0.29,
    stormShare: 0.18,
  },
  {
    year: '2026*',
    all: 182406,
    heat: 52800,
    parking: 62900,
    noise: 40600,
    sanitation: 24900,
    winterShare: 0.38,
    summerShare: 0.28,
    stormShare: 0.19,
  },
];

const SEASONAL_MONTHS = [
  { month: 'Jan', monthAr: 'يناير', index: 118, driver: 'Heat/Hot Water', driverAr: 'التدفئة' },
  { month: 'Feb', monthAr: 'فبراير', index: 112, driver: 'Snow & Heating', driverAr: 'الثلوج' },
  { month: 'Mar', monthAr: 'مارس', index: 96, driver: 'Potholes & DOT', driverAr: 'الحفر' },
  { month: 'Apr', monthAr: 'أبريل', index: 91, driver: 'Street Repairs', driverAr: 'الطرق' },
  { month: 'May', monthAr: 'مايو', index: 98, driver: 'Noise & Parks', driverAr: 'الضوضاء' },
  { month: 'Jun', monthAr: 'يونيو', index: 109, driver: 'Noise & Parking', driverAr: 'الوقوف' },
  { month: 'Jul', monthAr: 'يوليو', index: 116, driver: 'Summer Noise Peak', driverAr: 'ذروة الصيف' },
  { month: 'Aug', monthAr: 'أغسطس', index: 114, driver: 'Storm Floods & Noise', driverAr: 'السيول' },
  { month: 'Sep', monthAr: 'سبتمبر', index: 103, driver: 'School Parking', driverAr: 'المدارس' },
  { month: 'Oct', monthAr: 'أكتوبر', index: 101, driver: 'Early Heat Season', driverAr: 'بداية التدفئة' },
  { month: 'Nov', monthAr: 'نوفمبر', index: 108, driver: 'Heat/Hot Water', driverAr: 'التدفئة' },
  { month: 'Dec', monthAr: 'ديسمبر', index: 121, driver: 'Peak Heating Surge', driverAr: 'ذروة الشتاء' },
];

const WEEKDAYS = [
  { key: 'Mon', en: 'Mon', ar: 'الإثنين', mult: 1.04 },
  { key: 'Tue', en: 'Tue', ar: 'الثلاثاء', mult: 1.07 },
  { key: 'Wed', en: 'Wed', ar: 'الأربعاء', mult: 1.06 },
  { key: 'Thu', en: 'Thu', ar: 'الخميس', mult: 1.02 },
  { key: 'Fri', en: 'Fri', ar: 'الجمعة', mult: 1.09 },
  { key: 'Sat', en: 'Sat', ar: 'السبت', mult: 1.15 },
  { key: 'Sun', en: 'Sun', ar: 'الأحد', mult: 0.96 },
];

const HOUR_BLOCKS = [
  { label: '00–02', base: 42 },
  { label: '02–04', base: 24 },
  { label: '04–06', base: 14 },
  { label: '06–08', base: 34 },
  { label: '08–10', base: 64 },
  { label: '10–12', base: 86 },
  { label: '12–14', base: 92 },
  { label: '14–16', base: 95 },
  { label: '16–18', base: 91 },
  { label: '18–20', base: 88 },
  { label: '20–22', base: 96 },
  { label: '22–24', base: 74 },
];

const BOROUGH_HEATMAP_BIAS: Record<BoroughId | 'all', number> = {
  all: 1.0,
  brooklyn: 1.08,
  queens: 1.03,
  manhattan: 0.96,
  bronx: 1.05,
  staten_island: 0.78,
};

interface EquityDistrictPoint {
  id: string;
  label: string;
  labelAr: string;
  borough: BoroughId;
  equityIndex: number;
  avgWaitHrs: number;
  volumeK: number;
  corridors: number;
}

const EQUITY_CORRELATION_POINTS: EquityDistrictPoint[] = [
  { id: 'mn-mid', label: 'Manhattan Core', labelAr: 'وسط مانهاتن', borough: 'manhattan', equityIndex: 96.2, avgWaitHrs: 138, volumeK: 71, corridors: 4 },
  { id: 'si-north', label: 'Staten Island North', labelAr: 'شمال ستاتن', borough: 'staten_island', equityIndex: 94.8, avgWaitHrs: 156, volumeK: 35, corridors: 5 },
  { id: 'mn-uptown', label: 'Upper Manhattan', labelAr: 'أعلى مانهاتن', borough: 'manhattan', equityIndex: 91.4, avgWaitHrs: 162, volumeK: 53, corridors: 9 },
  { id: 'bk-north', label: 'North Brooklyn', labelAr: 'شمال بروكلين', borough: 'brooklyn', equityIndex: 90.6, avgWaitHrs: 168, volumeK: 94, corridors: 11 },
  { id: 'qn-west', label: 'Western Queens', labelAr: 'غرب كوينز', borough: 'queens', equityIndex: 89.2, avgWaitHrs: 175, volumeK: 82, corridors: 13 },
  { id: 'bk-east', label: 'East Brooklyn', labelAr: 'شرق بروكلين', borough: 'brooklyn', equityIndex: 86.1, avgWaitHrs: 184, volumeK: 92, corridors: 17 },
  { id: 'qn-corona', label: 'Corona / Flushing QN', labelAr: 'كورونا / فلاشينغ', borough: 'queens', equityIndex: 84.5, avgWaitHrs: 192, volumeK: 73, corridors: 19 },
  { id: 'bx-south', label: 'South Bronx', labelAr: 'جنوب برونكس', borough: 'bronx', equityIndex: 82.8, avgWaitHrs: 199, volumeK: 68, corridors: 22 },
  { id: 'bx-north', label: 'Central Bronx', labelAr: 'وسط برونكس', borough: 'bronx', equityIndex: 85.4, avgWaitHrs: 186, volumeK: 49, corridors: 16 },
];

export const ResearcherTrendsPage: React.FC<ResearcherTrendsPageProps> = ({
  language,
}) => {
  const isAr = language === 'ar';
  const { boroughs, metrics } = useCityData();

  const [selectedSeries, setSelectedSeries] = useState<TrendSeriesId>('all');
  const [seasonFilter, setSeasonFilter] = useState<SeasonFilter>('all');
  const [hoveredYearIdx, setHoveredYearIdx] = useState<number>(4);
  const [heatmapBorough, setHeatmapBorough] = useState<BoroughId | 'all'>('all');
  const [hoveredCell, setHoveredCell] = useState<{
    day: string;
    block: string;
    score: number;
  } | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('qn-corona');

  const seriesMeta: Record<
    TrendSeriesId,
    { labelEn: string; labelAr: string; stroke: string; fill: string }
  > = {
    all: {
      labelEn: 'All 311 Requests',
      labelAr: 'إجمالي البلاغات',
      stroke: '#38BDF8',
      fill: 'rgba(56, 189, 248, 0.16)',
    },
    heat: {
      labelEn: 'Heat / Hot Water',
      labelAr: 'التدفئة والمياه الساخنة',
      stroke: '#F59E0B',
      fill: 'rgba(245, 158, 11, 0.16)',
    },
    parking: {
      labelEn: 'Illegal Parking',
      labelAr: 'الوقوف المخالف',
      stroke: '#10B981',
      fill: 'rgba(16, 185, 129, 0.16)',
    },
    noise: {
      labelEn: 'Residential Noise',
      labelAr: 'الضوضاء السكنية',
      stroke: '#A78BFA',
      fill: 'rgba(167, 139, 250, 0.16)',
    },
    sanitation: {
      labelEn: 'Sanitation & Streets',
      labelAr: 'النظافة والشوارع',
      stroke: '#FB7185',
      fill: 'rgba(251, 113, 133, 0.16)',
    },
  };

  const chartPoints = useMemo(() => {
    return MULTI_YEAR_SERIES.map((pt) => {
      const base = pt[selectedSeries];
      const mult =
        seasonFilter === 'winter'
          ? pt.winterShare
          : seasonFilter === 'summer'
          ? pt.summerShare
          : seasonFilter === 'storm'
          ? pt.stormShare
          : 1;
      return {
        year: pt.year,
        value: Math.round(base * mult),
      };
    });
  }, [selectedSeries, seasonFilter]);

  const maxChartVal = Math.max(...chartPoints.map((p) => p.value), 1);
  const minChartVal = Math.min(...chartPoints.map((p) => p.value), 0);
  const activeTrendPoint = chartPoints[hoveredYearIdx] ?? chartPoints[chartPoints.length - 1];
  const activeSeriesColor = seriesMeta[selectedSeries];

  // SVG coordinates for 620 x 210 trend canvas
  const svgW = 620;
  const svgH = 210;
  const padX = 42;
  const padY = 22;

  const polylineCoords = chartPoints.map((pt, idx) => {
    const x =
      padX + (idx / Math.max(1, chartPoints.length - 1)) * (svgW - padX * 2);
    const ratio = (pt.value - minChartVal * 0.85) / Math.max(1, maxChartVal * 1.05 - minChartVal * 0.85);
    const y = svgH - padY - ratio * (svgH - padY * 2);
    return { x, y, ...pt };
  });

  const linePath = polylineCoords
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${polylineCoords[polylineCoords.length - 1].x.toFixed(
    1
  )} ${(svgH - padY).toFixed(1)} L ${polylineCoords[0].x.toFixed(1)} ${(
    svgH - padY
  ).toFixed(1)} Z`;

  const selectedDistrict =
    EQUITY_CORRELATION_POINTS.find((d) => d.id === selectedDistrictId) ??
    EQUITY_CORRELATION_POINTS[0];

  const heatmapBias = BOROUGH_HEATMAP_BIAS[heatmapBorough];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Academic Research Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isAr
              ? 'مساحة عمل الباحث الأكاديمي · 928,384 سجل موثق — أكثر من 900 ألف بلاغ (2021–2026)'
              : 'Academic Urban Analytics Lab · 928,384 Verified Records (2021–2026)'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {isAr ? 'مستكشف البيانات والأنماط الزمنية' : 'Data Explorer & Trends'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isAr
              ? 'تحليل الاتجاهات متعددة السنوات والموسمية، خرائط ذروة الساعات، ومعامل ارتباط العدالة الجغرافية.'
              : 'Explore multi-year seasonal complaint curves, 7-day peak-hour intensity heatmaps, and Geographic Equity Index regressions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
          <span>
            {isAr ? 'العينة المجمّعة:' : 'Corpus:'}{' '}
            <strong className="text-[#0F172A] dark:text-white">1,234,812</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'شريحة FY26 الحية:' : 'Live FY26 Slice:'}{' '}
            <strong className="text-[#10B981]">{metrics.totalRequests.toLocaleString()}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'معامل بيرسون r =' : 'Pearson r ='}{' '}
            <strong className="text-[#38BDF8]">-0.87</strong>
          </span>
        </div>
      </div>

      {/* Section 1: Multi-Year & Seasonal Complaint Trends */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                {isAr
                  ? 'الاتجاهات متعددة السنوات والموسمية (2021–2026)'
                  : 'Multi-Year & Seasonal Complaint Trends (2021–2026)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اختر فئة الشكوى والفصل الزمني لمقارنة التغير السنوي والمؤشر الشهري.'
                  : 'Toggle complaint taxonomy and seasonal window to inspect longitudinal volume shifts.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', en: 'Full Year', ar: 'السنة الكاملة' },
                { id: 'winter', en: 'Winter Heating', ar: 'ذروة الشتاء' },
                { id: 'summer', en: 'Summer Peak', ar: 'ذروة الصيف' },
                { id: 'storm', en: 'Storm Events', ar: 'العواصف والأمطار' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSeasonFilter(s.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  seasonFilter === s.id
                    ? 'bg-[#0F172A] dark:bg-slate-800 text-white border-[#38BDF8]/60'
                    : 'bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {isAr ? s.ar : s.en}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Multi-Year SVG Chart */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(seriesMeta) as TrendSeriesId[]).map((sid) => {
                const active = selectedSeries === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setSelectedSeries(sid)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700'
                        : 'bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: seriesMeta[sid].stroke }}
                    />
                    <span>{isAr ? seriesMeta[sid].labelAr : seriesMeta[sid].labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  {isAr ? activeSeriesColor.labelAr : activeSeriesColor.labelEn}
                </span>
                <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                  {activeTrendPoint.year}:{' '}
                  <strong style={{ color: activeSeriesColor.stroke }}>
                    {activeTrendPoint.value.toLocaleString()}
                  </strong>{' '}
                  {isAr ? 'سجل' : 'records'}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Multi-year NYC 311 complaint trend chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                  const y = padY + step * (svgH - padY * 2);
                  return (
                    <line
                      key={step}
                      x1={padX}
                      y1={y}
                      x2={svgW - padX}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                <path d={areaPath} fill={activeSeriesColor.fill} />
                <path
                  d={linePath}
                  fill="none"
                  stroke={activeSeriesColor.stroke}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {polylineCoords.map((pt, idx) => {
                  const isFocused = idx === hoveredYearIdx;
                  return (
                    <g
                      key={pt.year}
                      onMouseEnter={() => setHoveredYearIdx(idx)}
                      onClick={() => setHoveredYearIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused ? 6 : 4}
                        fill={activeSeriesColor.stroke}
                        stroke="#090D16"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={svgH - 4}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono-tabular"
                      >
                        {pt.year}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 12-Month Seasonal Index Profile */}
          <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {isAr ? 'مؤشر الموسمية الشهري (100 = المتوسط)' : 'Monthly Seasonality Index (100 = Avg)'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {SEASONAL_MONTHS.map((m) => {
                const isPeak = m.index >= 112;
                return (
                  <div key={m.month} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                    <span className="col-span-2 font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                      {isAr ? m.monthAr : m.month}
                    </span>
                    <div className="col-span-6 h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{
                          width: `${Math.min(100, (m.index / 130) * 100)}%`,
                          backgroundColor: isPeak ? '#F59E0B' : '#10B981',
                        }}
                      />
                    </div>
                    <span className="col-span-4 text-end font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                      {m.index} · {isAr ? m.driverAr : m.driver.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Peak-Hour Heatmap & Equity Index Correlation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Peak-Hour Intensity Heatmap */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {isAr
                    ? 'خريطة حرارة ذروة الساعات (الأيام × الفترات الزمنية)'
                    : 'Peak-Hour Intensity Heatmap (Day × 2-Hour Window)'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'أهدأ نافذة: 04:00–06:00 صباحاً · أعلى ذروة: 12:00–22:00'
                    : 'Quietest window: 04:00–06:00 AM · Sustained surge: 12:00–22:00'}
                </p>
              </div>
            </div>

            <select
              aria-label={isAr ? 'اختر الحي لخريطة ذروة الساعات' : 'Select borough for peak-hour heatmap'}
              value={heatmapBorough}
              onChange={(e) => setHeatmapBorough(e.target.value as BoroughId | 'all')}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              <option value="all">{isAr ? 'جميع الأحياء الخمسة' : 'All 5 Boroughs'}</option>
              {boroughs.map((b) => (
                <option key={b.id} value={b.id}>
                  {isAr ? b.nameAr : b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="p-5 space-y-4">
            <div className="overflow-x-auto">
              <div className="min-w-[540px] space-y-1.5">
                <div className="grid grid-cols-[56px_repeat(12,minmax(0,1fr))] gap-1 text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                  <div className="col-span-1" />
                  {HOUR_BLOCKS.map((hb) => (
                    <div key={hb.label} className="text-center">
                      {isAr ? `${hb.label.slice(0, 2)}س` : `${hb.label.slice(0, 2)}h`}
                    </div>
                  ))}
                </div>

                {WEEKDAYS.map((day) => (
                  <div key={day.key} className="grid grid-cols-[56px_repeat(12,minmax(0,1fr))] gap-1 items-center">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {isAr ? day.ar : day.en}
                    </div>
                    {HOUR_BLOCKS.map((hb) => {
                      const weekendLateBoost =
                        (day.key === 'Fri' || day.key === 'Sat') &&
                        (hb.label === '20–22' || hb.label === '22–24')
                          ? 1.18
                          : 1;
                      const score = Math.min(
                        100,
                        Math.round(hb.base * day.mult * heatmapBias * weekendLateBoost)
                      );
                      const cellBg =
                        score >= 90
                          ? 'bg-amber-500 text-[#090D16]'
                          : score >= 75
                          ? 'bg-[#10B981] text-[#06130E]'
                          : score >= 50
                          ? 'bg-[#0EA5E9]/70 text-white'
                          : score >= 30
                          ? 'bg-slate-700/80 text-slate-200'
                          : 'bg-slate-200 dark:bg-slate-900 text-slate-500 dark:text-slate-500';
                      return (
                        <button
                          key={`${day.key}-${hb.label}`}
                          type="button"
                          onMouseEnter={() =>
                            setHoveredCell({
                              day: isAr ? day.ar : day.en,
                              block: hb.label,
                              score,
                            })
                          }
                          onFocus={() =>
                            setHoveredCell({
                              day: isAr ? day.ar : day.en,
                              block: hb.label,
                              score,
                            })
                          }
                          className={`h-8 rounded text-[10px] font-mono-tabular font-semibold transition-transform hover:scale-105 cursor-pointer ${cellBg}`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="inline-flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                {hoveredCell ? (
                  <span>
                    <strong className="text-[#0F172A] dark:text-white">
                      {hoveredCell.day} ({hoveredCell.block})
                    </strong>{' '}
                    — {isAr ? 'مؤشر الكثافة:' : 'Intensity Index:'}{' '}
                    <strong className="font-mono-tabular text-[#10B981]">
                      {hoveredCell.score}/100
                    </strong>
                  </span>
                ) : (
                  <span>
                    {isAr
                      ? 'مرر المؤشر فوق أي خلية لعرض كثافة الطلبات الدقيقة.'
                      : 'Hover any heatmap cell to inspect exact demand intensity.'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
                <span>{isAr ? 'هادئ' : 'Low'}</span>
                <span className="w-3 h-3 rounded bg-slate-900 border border-slate-700" />
                <span className="w-3 h-3 rounded bg-[#0EA5E9]/70" />
                <span className="w-3 h-3 rounded bg-[#10B981]" />
                <span className="w-3 h-3 rounded bg-amber-500" />
                <span>{isAr ? 'ذروة' : 'Peak'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Geographic Equity Index Correlation Chart */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#10B981]" />
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {isAr
                    ? 'ارتباط مؤشر العدالة الجغرافية بوقت الانتظار'
                    : 'Equity Index vs. Resolution Wait Time'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'تحليل الانحدار الخطي عبر مناطق نيويورك (r = -0.87, R² = 0.76)'
                    : 'OLS regression across NYC districts (r = -0.87, R² = 0.76)'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] p-3">
              <svg
                viewBox="0 0 380 230"
                className="w-full h-56"
                role="img"
                aria-label="Scatter plot correlating Equity Index with Average Wait Time"
              >
                {/* Axes */}
                <line x1="44" y1="20" x2="44" y2="195" stroke="currentColor" className="text-slate-300 dark:text-slate-700" />
                <line x1="44" y1="195" x2="360" y2="195" stroke="currentColor" className="text-slate-300 dark:text-slate-700" />

                {/* OLS Regression Trendline */}
                <line
                  x1="56"
                  y1="34"
                  x2="348"
                  y2="176"
                  stroke="#F59E0B"
                  strokeWidth="1.8"
                  strokeDasharray="5 4"
                  opacity="0.85"
                />

                {/* Axis labels */}
                <text x="202" y="220" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">
                  {isAr ? 'مؤشر العدالة الجغرافية (80–100)' : 'Geographic Equity Index (80 → 100)'}
                </text>
                <text x="14" y="110" textAnchor="middle" transform="rotate(-90 14 110)" className="fill-slate-500 dark:fill-slate-400 text-[10px]">
                  {isAr ? 'متوسط الانتظار (ساعة)' : 'Avg Wait (hrs)'}
                </text>

                {/* District Bubbles */}
                {EQUITY_CORRELATION_POINTS.map((pt) => {
                  const cx = 48 + ((pt.equityIndex - 80) / 20) * 304;
                  const cy = 190 - ((pt.avgWaitHrs - 130) / 80) * 164;
                  const r = 5 + (pt.volumeK / 100) * 7;
                  const isSelected = pt.id === selectedDistrict.id;
                  const fillColor =
                    pt.equityIndex < 86
                      ? '#F59E0B'
                      : pt.equityIndex < 91
                      ? '#38BDF8'
                      : '#10B981';

                  return (
                    <g
                      key={pt.id}
                      onClick={() => setSelectedDistrictId(pt.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? r + 2.5 : r}
                        fill={fillColor}
                        fillOpacity={isSelected ? 0.95 : 0.72}
                        stroke={isSelected ? '#FFFFFF' : fillColor}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected District Readout */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                  {isAr ? selectedDistrict.labelAr : selectedDistrict.label}
                </span>
                <span className="text-[11px] font-mono-tabular text-[#10B981] font-semibold">
                  {isAr ? `عدالة ${selectedDistrict.equityIndex} / 100` : `EQ ${selectedDistrict.equityIndex} / 100`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300">
                <div>
                  <div className="text-slate-400">{isAr ? 'الانتظار' : 'Avg Wait'}</div>
                  <div className="font-bold text-[#0F172A] dark:text-white">
                    {selectedDistrict.avgWaitHrs}{isAr ? ' ساعة' : 'h'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{isAr ? 'الحجم' : 'Volume'}</div>
                  <div className="font-bold text-[#0F172A] dark:text-white">
                    {isAr ? `${selectedDistrict.volumeK} ألف` : `${selectedDistrict.volumeK}K`}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{isAr ? 'ممرات هشة' : 'Corridors'}</div>
                  <div className="font-bold text-amber-500">
                    {selectedDistrict.corridors}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <Activity className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span>
                {isAr
                  ? 'كل زيادة بمقدار 5 نقاط في مؤشر العدالة ترتبط بانخفاض متوسط زمن الانتظار بنحو 21.4 ساعة.'
                  : 'Every +5 pt improvement in Equity Index correlates with a -21.4 hr reduction in median resolution wait time.'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Borough Longitudinal Comparison Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#38BDF8]" />
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
            {isAr
              ? 'ملخص المقارنة الإحصائية بين الأحياء الخمسة'
              : 'Five-Borough Statistical Summary Table'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-medium">{isAr ? 'الحي' : 'Borough'}</th>
                <th className="py-3 px-4 text-end font-medium">{isAr ? 'إجمالي الطلبات' : 'Active FY Requests'}</th>
                <th className="py-3 px-4 text-end font-medium">{isAr ? 'نسبة الحل' : 'Resolution %'}</th>
                <th className="py-3 px-4 text-end font-medium">{isAr ? 'متوسط الانتظار (ساعة)' : 'Avg Wait (hrs)'}</th>
                <th className="py-3 px-4 text-end font-medium">{isAr ? 'مؤشر العدالة' : 'Equity Index'}</th>
                <th className="py-3 px-4 text-start font-medium">{isAr ? 'الشكوى المهيمنة' : 'Primary Driver'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {boroughs.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                  <td className="py-3 px-4 font-semibold text-[#0F172A] dark:text-white">
                    {isAr ? b.nameAr : b.name} ({b.code})
                  </td>
                  <td className="py-3 px-4 text-end font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                    {b.totalRequests.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-end font-mono-tabular font-semibold text-[#10B981]">
                    {b.resolutionRatePct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-end font-mono-tabular text-slate-600 dark:text-slate-300">
                    {b.avgWaitTimeHrs}
                  </td>
                  <td className="py-3 px-4 text-end font-mono-tabular font-semibold text-[#38BDF8]">
                    {b.equityIndex}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {isAr ? b.topIssueAr : b.topIssue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
