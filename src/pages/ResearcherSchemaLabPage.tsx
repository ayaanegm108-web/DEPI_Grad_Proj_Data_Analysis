import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  GitBranch,
  KeyRound,
  Layers,
  Table2,
  Workflow,
} from 'lucide-react';
import { Language } from '../types';
import { useCityData } from '../context/CityDataContext';

interface ResearcherSchemaLabPageProps {
  language: Language;
}

type SchemaTableId =
  | 'fact_311_requests'
  | 'dim_borough'
  | 'dim_date_time'
  | 'dim_agency'
  | 'dim_complaint_type';

interface SchemaColumn {
  name: string;
  keyType?: 'PK' | 'FK';
  dataType: string;
  nullable: boolean;
  rule: string;
}

interface StarTableDef {
  id: SchemaTableId;
  role: 'FACT' | 'DIMENSION';
  rowCount: string;
  rowCountAr: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  joinKey: string;
  columns: SchemaColumn[];
  sampleRow: Record<string, string | number>;
}

const STAR_SCHEMA_TABLES: Record<SchemaTableId, StarTableDef> = {
  fact_311_requests: {
    id: 'fact_311_requests',
    role: 'FACT',
    rowCount: '928,384 verified rows',
    rowCountAr: '928,384 صف موثّق',
    titleEn: 'fact_311_requests',
    titleAr: 'جدول الحقائق (fact_311_requests)',
    summaryEn:
      'Central transactional fact table capturing every deduplicated NYC 311 service request across 2021–2026 with precomputed SLA wait hours and WGS84 geospatial pins.',
    summaryAr:
      'جدول الحقائق المركزي الذي يضم 928,384 سجل موثق (أكثر من 900 ألف بلاغ 311) عبر الأعوام 2021–2026 مع ساعات الانتظار المحسوبة وإحداثيات WGS84.',
    joinKey: 'unique_key (PK)',
    columns: [
      { name: 'unique_key', keyType: 'PK', dataType: 'BIGINT', nullable: false, rule: 'Official NYC Open Data 311 identifier (deduplicated)' },
      { name: 'borough_sk', keyType: 'FK', dataType: 'SMALLINT', nullable: false, rule: 'Joins dim_borough.borough_sk (1..5)' },
      { name: 'date_time_sk', keyType: 'FK', dataType: 'INT', nullable: false, rule: 'YYYYMMDDHH grain joining dim_date_time' },
      { name: 'agency_sk', keyType: 'FK', dataType: 'SMALLINT', nullable: false, rule: 'Joins dim_agency.agency_sk (14 responders)' },
      { name: 'complaint_type_sk', keyType: 'FK', dataType: 'SMALLINT', nullable: false, rule: 'Joins dim_complaint_type.complaint_type_sk' },
      { name: 'resolution_wait_hrs', dataType: 'DECIMAL(8,2)', nullable: true, rule: 'Closed - Created (clamped >= 0, outliers > 2160h flagged)' },
      { name: 'latitude / longitude', dataType: 'FLOAT64', nullable: false, rule: 'Validated within NYC bounding box (40.47–40.92, -74.26–-73.70)' },
      { name: 'spatial_cluster_200m', dataType: 'VARCHAR(32)', nullable: true, rule: 'Haversine 200m duplicate cluster hash' },
    ],
    sampleRow: {
      unique_key: 62891402,
      borough_sk: 3,
      date_time_sk: 2026041819,
      agency_sk: 2,
      complaint_type_sk: 14,
      resolution_wait_hrs: 4.25,
      latitude: 40.7516,
      longitude: -73.8624,
    },
  },
  dim_borough: {
    id: 'dim_borough',
    role: 'DIMENSION',
    rowCount: '5 boroughs · 59 CDs',
    rowCountAr: '5 أحياء · 59 منطقة مجتمعية',
    titleEn: 'dim_borough',
    titleAr: 'بُعد الأحياء (dim_borough)',
    summaryEn:
      'Geographic hierarchy linking NYC boroughs, community boards, census population, vulnerable corridor counts, and the Geographic Equity Index baseline.',
    summaryAr:
      'التسلسل الجغرافي الذي يربط الأحياء الخمسة والمناطق المجتمعية والسكان ومؤشر العدالة الجغرافية.',
    joinKey: 'borough_sk (1:*)',
    columns: [
      { name: 'borough_sk', keyType: 'PK', dataType: 'SMALLINT', nullable: false, rule: 'Surrogate integer key (1=MN, 2=BK, 3=QN, 4=BX, 5=SI)' },
      { name: 'borough_code', dataType: 'CHAR(2)', nullable: false, rule: 'Standardized ISO/NYC code (MN, BK, QN, BX, SI)' },
      { name: 'borough_name', dataType: 'VARCHAR(32)', nullable: false, rule: 'Upper-trimmed English canonical borough name' },
      { name: 'population_2025', dataType: 'INT', nullable: false, rule: 'NYC DCP projected resident population' },
      { name: 'equity_index_base', dataType: 'DECIMAL(5,2)', nullable: false, rule: 'Composite 0–100 civic service parity index' },
    ],
    sampleRow: {
      borough_sk: 3,
      borough_code: 'QN',
      borough_name: 'QUEENS',
      population_2025: 2331143,
      equity_index_base: 88.4,
    },
  },
  dim_date_time: {
    id: 'dim_date_time',
    role: 'DIMENSION',
    rowCount: '52,584 hourly slots',
    rowCountAr: '52,584 فترة ساعية',
    titleEn: 'dim_date_time',
    titleAr: 'بُعد التاريخ والوقت (dim_date_time)',
    summaryEn:
      'Hourly calendar dimension enabling peak-hour heatmaps, weekend vs. weekday contrasts, winter heat-season flags, and NOAA storm surge joins.',
    summaryAr:
      'بُعد زمني بالساعة يتيح بناء خرائط ذروة الساعات، وموسم التدفئة الشتوي، وربط بيانات العواصف.',
    joinKey: 'date_time_sk (1:*)',
    columns: [
      { name: 'date_time_sk', keyType: 'PK', dataType: 'INT', nullable: false, rule: 'Smart key YYYYMMDDHH (UTC converted to America/New_York)' },
      { name: 'calendar_date', dataType: 'DATE', nullable: false, rule: 'Local NYC service date' },
      { name: 'hour_of_day', dataType: 'TINYINT', nullable: false, rule: '0..23 local hour for diurnal peak analysis' },
      { name: 'season_label', dataType: 'VARCHAR(16)', nullable: false, rule: 'Winter | Spring | Summer | Fall' },
      { name: 'is_heat_season', dataType: 'BOOLEAN', nullable: false, rule: 'True Oct 1 – May 31 (NYC HPD heat mandate)' },
    ],
    sampleRow: {
      date_time_sk: 2026041819,
      calendar_date: '2026-04-18',
      hour_of_day: 19,
      season_label: 'Spring',
      is_heat_season: 1,
    },
  },
  dim_agency: {
    id: 'dim_agency',
    role: 'DIMENSION',
    rowCount: '14 NYC agencies',
    rowCountAr: '14 وكالة بلدية',
    titleEn: 'dim_agency',
    titleAr: 'بُعد الوكالات (dim_agency)',
    summaryEn:
      'Lookup table of responding municipal departments (NYPD, HPD, DOT, DSNY, DEP, FDNY, DOB, ConEd) with target SLA thresholds and service domain.',
    summaryAr:
      'جدول مرجعي للوكالات البلدية المستجيبة مع حدود اتفاقية مستوى الخدمة (SLA) والقطاع التشغيلي.',
    joinKey: 'agency_sk (1:*)',
    columns: [
      { name: 'agency_sk', keyType: 'PK', dataType: 'SMALLINT', nullable: false, rule: 'Surrogate agency key' },
      { name: 'agency_acronym', dataType: 'VARCHAR(12)', nullable: false, rule: 'NYPD, HPD, DOT, DSNY, DEP, FDNY, DOB' },
      { name: 'agency_full_name', dataType: 'VARCHAR(96)', nullable: false, rule: 'Official NYC Charter department title' },
      { name: 'target_sla_hrs', dataType: 'DECIMAL(6,2)', nullable: false, rule: 'Published median target response SLA in hours' },
    ],
    sampleRow: {
      agency_sk: 2,
      agency_acronym: 'HPD',
      agency_full_name: 'Dept of Housing Preservation & Development',
      target_sla_hrs: 24.0,
    },
  },
  dim_complaint_type: {
    id: 'dim_complaint_type',
    role: 'DIMENSION',
    rowCount: '186 normalized types',
    rowCountAr: '186 نوع بلاغ موحّد',
    titleEn: 'dim_complaint_type',
    titleAr: 'بُعد أنواع البلاغات (dim_complaint_type)',
    summaryEn:
      'Harmonized taxonomy mapping raw 311 complaint strings into 7 clean civic service sectors and standardized hazard severity tiers.',
    summaryAr:
      'تصنيف موحّد يربط نصوص بلاغات 311 الخام بـ 7 قطاعات خدمية ودرجات خطورة قياسية.',
    joinKey: 'complaint_type_sk (1:*)',
    columns: [
      { name: 'complaint_type_sk', keyType: 'PK', dataType: 'SMALLINT', nullable: false, rule: 'Surrogate taxonomy key' },
      { name: 'complaint_type', dataType: 'VARCHAR(64)', nullable: false, rule: 'Trimmed canonical 311 complaint label' },
      { name: 'service_sector', dataType: 'VARCHAR(48)', nullable: false, rule: '7 standardized urban sectors (Housing, Roads, Health, etc.)' },
      { name: 'default_severity', dataType: 'VARCHAR(16)', nullable: false, rule: 'Critical | High | Moderate triage baseline' },
    ],
    sampleRow: {
      complaint_type_sk: 14,
      complaint_type: 'Heat/Hot Water',
      service_sector: 'Housing & Buildings',
      default_severity: 'High',
    },
  },
};

const PIPELINE_STAGES = [
  {
    id: 'ingest',
    step: '01',
    titleEn: 'NYC Open Data (Socrata API)',
    titleAr: 'بيانات نيويورك المفتوحة (API)',
    tech: 'SODA 2.1 · JSON/CSV',
    detailEn:
      'Incremental SoQL extracts filtered by created_date watermark pulling raw 311 service requests across all 5 boroughs.',
    detailAr:
      'سحب تزايدي عبر واجهة Socrata SoQL لبلاغات 311 الخام عبر الأحياء الخمسة.',
    snippet: `GET https://data.cityofnewyork.us/resource/erm2-nwe9.json?$where=created_date >= '2021-01-01T00:00:00'&$limit=50000`,
  },
  {
    id: 'gh-actions',
    step: '02',
    titleEn: 'GitHub Actions ETL',
    titleAr: 'أتمتة GitHub Actions',
    tech: 'Cron 03:00 UTC · Python',
    detailEn:
      'Automated daily workflow validates schema contracts, drops malformed coordinates outside NYC bounds, and writes partitioned Parquet/CSV snapshots.',
    detailAr:
      'سير عمل يومي مؤتمت يتحقق من صحة المخطط ويزيل الإحداثيات الخاطئة ويولّد لقطات بيانات نظيفة.',
    snippet: `on:\n  schedule:\n    - cron: '0 3 * * *'\njobs:\n  etl_nyc311: python scripts/validate_and_clean_311.py --min-rows 928384`,
  },
  {
    id: 'power-query',
    step: '03',
    titleEn: 'Power Query (M) Cleaning',
    titleAr: 'تنظيف Power Query (M)',
    tech: 'M Language · 200m Dedup',
    detailEn:
      'Normalizes agency acronyms, trims complaint descriptors, computes ResolutionWaitHrs, and flags 200m spatial duplicates before loading the Star Schema.',
    detailAr:
      'توحيد أسماء الوكالات وحساب زمن الاستجابة وتمييز التكرارات المكانية ضمن 200 متر قبل تحميل نموذج النجمة.',
    snippet: `Table.AddColumn(Typed, "ResolutionWaitHrs", each Duration.TotalHours([closed_date] - [created_date]), type number)`,
  },
  {
    id: 'star-schema',
    step: '04',
    titleEn: 'Star Schema Warehouse',
    titleAr: 'نموذج النجمة (Star Schema)',
    tech: '1 Fact + 4 Dimensions',
    detailEn:
      '928,384 Verified Records compressed via VertiPaq columnar storage with single-direction 1:* filters from 4 conformed dimensions.',
    detailAr:
      '928,384 سجل موثق (أكثر من 900 ألف بلاغ) مضغوط في جدول حقائق مركزي مرتبط بـ 4 جداول أبعاد بعلاقات 1:*.',
    snippet: `fact_311_requests[borough_sk] *--> 1 dim_borough[borough_sk]\nfact_311_requests[date_time_sk] *--> 1 dim_date_time[date_time_sk]`,
  },
];

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

export const ResearcherSchemaLabPage: React.FC<ResearcherSchemaLabPageProps> = ({
  language,
}) => {
  const isAr = language === 'ar';
  const { boroughs, tickets } = useCityData();
  const [activeTableId, setActiveTableId] = useState<SchemaTableId>('fact_311_requests');
  const [activeStageIdx, setActiveStageIdx] = useState<number>(2);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const activeTable = STAR_SCHEMA_TABLES[activeTableId];
  const activeStage = PIPELINE_STAGES[activeStageIdx];

  const notifyExport = (fileName: string) => {
    setDownloadNotice(
      isAr ? `تم تنزيل الملف بنجاح: ${fileName}` : `Exported clean dataset: ${fileName}`
    );
    window.setTimeout(() => {
      setDownloadNotice((curr) => (curr?.includes(fileName) ? null : curr));
    }, 3500);
  };

  const handleExportFactCsv = () => {
    const filename = 'citypulse_nyc311_fact_sample.csv';
    const csv = toCsv(
      [
        'unique_key',
        'borough',
        'complaint_type',
        'agency',
        'severity',
        'status',
        'confirmations',
        'latitude',
        'longitude',
        'address',
        'created_at',
      ],
      tickets.map((tk) => [
        tk.id,
        tk.borough.toUpperCase(),
        tk.complaintType || tk.title,
        tk.agency,
        tk.severity,
        tk.status,
        tk.confirmations,
        tk.lat,
        tk.lng,
        tk.address,
        tk.createdAt,
      ])
    );
    triggerFileDownload(filename, csv, 'text/csv;charset=utf-8;');
    notifyExport(filename);
  };

  const handleExportFactJson = () => {
    const filename = 'citypulse_nyc311_fact_sample.json';
    const payload = {
      dataset: 'NYC 311 Star Schema Fact Sample',
      cleaned_corpus_rows: 928384,
      exported_at: new Date().toISOString(),
      schema: 'fact_311_requests',
      records: tickets.map((tk) => ({
        unique_key: tk.id,
        borough: tk.borough.toUpperCase(),
        complaint_type: tk.complaintType || tk.title,
        agency: tk.agency,
        severity: tk.severity,
        status: tk.status,
        confirmations: tk.confirmations,
        latitude: tk.lat,
        longitude: tk.lng,
        address: tk.address,
        created_at: tk.createdAt,
      })),
    };
    triggerFileDownload(filename, JSON.stringify(payload, null, 2), 'application/json');
    notifyExport(filename);
  };

  const handleExportBoroughCsv = () => {
    const filename = 'citypulse_dim_borough_equity.csv';
    const csv = toCsv(
      [
        'borough_id',
        'borough_name',
        'code',
        'population',
        'total_requests',
        'resolution_rate_pct',
        'avg_wait_hrs',
        'equity_index',
        'vulnerable_corridors',
      ],
      boroughs.map((b) => [
        b.id,
        b.name,
        b.code,
        b.population,
        b.totalRequests,
        b.resolutionRatePct,
        b.avgWaitTimeHrs,
        b.equityIndex,
        b.vulnerableCorridors,
      ])
    );
    triggerFileDownload(filename, csv, 'text/csv;charset=utf-8;');
    notifyExport(filename);
  };

  const handleExportSchemaDictionaryJson = () => {
    const filename = 'citypulse_star_schema_dictionary.json';
    triggerFileDownload(
      filename,
      JSON.stringify(
        {
          model: 'NYC 311 Civic Intelligence Star Schema',
          cleaned_records: 928384,
          pipeline: 'NYC Open Data Socrata API -> GitHub Actions ETL -> Power Query (M) -> Power BI',
          tables: STAR_SCHEMA_TABLES,
        },
        null,
        2
      ),
      'application/json'
    );
    notifyExport(filename);
  };

  const dimensionIds: SchemaTableId[] = [
    'dim_borough',
    'dim_date_time',
    'dim_agency',
    'dim_complaint_type',
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isAr
              ? 'مختبر هندسة البيانات · 928,384 سجل موثق · 1 جدول حقائق + 4 أبعاد'
              : 'Data Engineering & Modeling Lab · 928,384 Verified Records · 1 Fact + 4 Dimensions'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {isAr ? 'مختبر البيانات ومخطط النجمة' : 'Dataset & Star Schema Lab'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isAr
              ? 'توثيق تفاعلي لنموذج النجمة (NYC 311)، وبنية خط البيانات (GitHub Actions + Power Query)، وتصدير عينات CSV وJSON نظيفة.'
              : 'Interactive NYC 311 Star Schema documentation, automated GitHub Actions + Power Query ETL lineage, and reproducible CSV/JSON exports.'}
          </p>
        </div>

        {/* Instant Export Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportFactCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-[#06130E] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصدير عينة الحقائق (CSV)' : 'Fact Sample (.CSV)'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportFactJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white hover:border-[#38BDF8]/60 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{isAr ? 'عينة الحقائق (JSON)' : 'Fact Sample (.JSON)'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportBoroughCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-500" />
            <span>{isAr ? 'الأحياء والعدالة (CSV)' : 'Borough Equity (.CSV)'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportSchemaDictionaryJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-[#10B981]" />
            <span>{isAr ? 'قاموس المخطط (JSON)' : 'Schema Spec (.JSON)'}</span>
          </button>
        </div>
      </div>

      {downloadNotice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-medium text-[#059669] dark:text-[#10B981] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {/* Interactive Star Schema Explorer (Fact + 4 Dimensions) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Star Topology Selector */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#38BDF8]" />
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {isAr ? 'هيكل نموذج النجمة' : 'Interactive Star Schema Model'}
              </h2>
            </div>
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {isAr ? '1 حقائق · 4 أبعاد' : '1 Fact · 4 Dims'}
            </span>
          </div>

          {/* Central Fact Table Card */}
          <button
            type="button"
            onClick={() => setActiveTableId('fact_311_requests')}
            className={`w-full text-start p-4 rounded-xl border transition-all cursor-pointer ${
              activeTableId === 'fact_311_requests'
                ? 'border-[#38BDF8] bg-sky-50/70 dark:bg-[#0D1E34] ring-1 ring-[#38BDF8]/40'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16] hover:border-[#38BDF8]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
              <span className="font-bold text-[#0284C7] dark:text-[#38BDF8]">
                {isAr ? 'جدول الحقائق' : 'FACT TABLE'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {isAr ? '928,384 صف' : '928,384 rows'}
              </span>
            </div>
            <div className="mt-1 text-sm font-bold font-mono-tabular text-[#0F172A] dark:text-white">
              fact_311_requests
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? '4 مفاتيح أجنبية · إحصاءات زمن الاستجابة وكتل 200 متر'
                : '4 Foreign Keys · Precomputed SLA wait hours & 200m cluster keys'}
            </div>
          </button>

          {/* Cardinality Divider */}
          <div className="flex items-center justify-center gap-2 text-[11px] font-mono-tabular text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>{isAr ? 'علاقات متعدد إلى واحد (* : 1)' : 'Many-to-One (* : 1) Relationships'}</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          {/* 4 Dimension Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dimensionIds.map((dimId) => {
              const dim = STAR_SCHEMA_TABLES[dimId];
              const isSelected = activeTableId === dimId;
              return (
                <button
                  key={dimId}
                  type="button"
                  onClick={() => setActiveTableId(dimId)}
                  className={`text-start p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#10B981] bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-[#10B981]/35'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] hover:border-[#10B981]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                    <span className="font-bold text-[#059669] dark:text-[#10B981]">
                      {isAr ? 'جدول بُعد' : 'DIMENSION'}
                    </span>
                    <span className="text-slate-400">{dim.joinKey}</span>
                  </div>
                  <div className="mt-1 text-xs font-bold font-mono-tabular text-[#0F172A] dark:text-white truncate">
                    {dim.id}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr ? dim.rowCountAr : dim.rowCount}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Table Data Dictionary & Sample Preview */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-start justify-between gap-3 bg-slate-50/70 dark:bg-[#0B1221]">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono-tabular">
                <Table2 className="w-4 h-4 text-[#10B981]" />
                <span className="font-bold text-[#0F172A] dark:text-white">
                  {activeTable.id}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-[#0284C7] dark:text-[#38BDF8]">
                  {isAr ? (activeTable.role === 'FACT' ? 'حقائق' : 'بُعد') : activeTable.role}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {isAr ? activeTable.rowCountAr : activeTable.rowCount}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {isAr ? activeTable.summaryAr : activeTable.summaryEn}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 text-start font-medium">{isAr ? 'العمود' : 'Column'}</th>
                  <th className="py-2.5 px-4 text-start font-medium">{isAr ? 'النوع' : 'Type'}</th>
                  <th className="py-2.5 px-4 text-start font-medium">{isAr ? 'قاعدة التنظيف / العلاقة' : 'Cleaning Rule & Lineage'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeTable.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                    <td className="py-2.5 px-4 font-mono-tabular font-semibold text-[#0F172A] dark:text-[#38BDF8] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {col.keyType && (
                          <KeyRound
                            className={`w-3 h-3 ${
                              col.keyType === 'PK' ? 'text-amber-500' : 'text-[#10B981]'
                            }`}
                          />
                        )}
                        <span>{col.name}</span>
                        {col.keyType && (
                          <span className="text-[10px] text-slate-400">({col.keyType})</span>
                        )}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {col.dataType}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {col.rule}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sample JSON Record Preview */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#090D16]">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              {isAr ? 'نموذج سجل مُتحقَّق منه (JSON)' : 'Validated Sample Record (JSON)'}
            </div>
            <pre
              dir="ltr"
              className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-[11px] font-mono-tabular text-emerald-300 overflow-x-auto leading-relaxed text-left"
            >
              {JSON.stringify(activeTable.sampleRow, null, 2)}
            </pre>
          </div>
        </div>
      </section>

      {/* Automated Data Pipeline Architecture (GitHub Actions + Power Query) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-amber-500" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                {isAr
                  ? 'معمارية خط البيانات المؤتمت (GitHub Actions + Power Query)'
                  : 'Automated Data Pipeline Architecture (GitHub Actions + Power Query)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اضغط على أي مرحلة لعرض مواصفات التحويل والتنظيف المطبّقة على 928,384 سجل موثق.'
                  : 'Select any ETL stage to inspect transformation specs applied across the 928,384 Verified Records corpus.'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
            <GitBranch className="w-3.5 h-3.5 text-[#10B981]" />
            <span>{isAr ? 'مزامنة يومية مؤتمتة · 03:00 UTC' : 'CI/CD Daily Sync · 03:00 UTC'}</span>
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* 4-Stage Horizontal Pipeline Flow */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isSelected = idx === activeStageIdx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  className={`relative text-start p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#38BDF8] bg-sky-50/70 dark:bg-[#0D1E34] ring-1 ring-[#38BDF8]/35'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="font-bold text-[#0284C7] dark:text-[#38BDF8]">
                      {stage.step}
                    </span>
                    <span className="text-slate-400">{stage.tech}</span>
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                    {isAr ? stage.titleAr : stage.titleEn}
                  </div>
                  {idx < PIPELINE_STAGES.length - 1 && (
                    <ArrowRight className="hidden md:block w-3.5 h-3.5 text-slate-400 absolute -end-2.5 top-1/2 -translate-y-1/2 z-10 rtl:rotate-180" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Stage Inspector */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 space-y-1">
              <div className="text-xs font-mono-tabular font-semibold text-[#10B981]">
                {isAr ? `المرحلة ${activeStage.step}` : `Stage ${activeStage.step}`} · {activeStage.tech}
              </div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {isAr ? activeStage.titleAr : activeStage.titleEn}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr ? activeStage.detailAr : activeStage.detailEn}
              </p>
            </div>
            <div className="lg:col-span-7">
              <pre
                dir="ltr"
                className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800 text-[11px] font-mono-tabular text-sky-300 overflow-x-auto leading-relaxed text-left"
              >
                {activeStage.snippet}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
