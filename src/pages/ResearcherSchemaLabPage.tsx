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
  | 'Fact-NYC311-Rwquests'
  | 'Dim-Agency'
  | 'Dim-service-Problem'
  | 'Dim-location'
  | 'Dim_Date'
  | 'Live_Web_Reports';

interface SchemaColumn {
  name: string;
  keyType?: 'PK' | 'FK';
  dataType: string;
  nullable: boolean;
  rule: string;
}

interface StarTableDef {
  id: SchemaTableId;
  role: 'FACT' | 'DIMENSION' | 'LIVE FEED';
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
  'Fact-NYC311-Rwquests': {
    id: 'Fact-NYC311-Rwquests',
    role: 'FACT',
    rowCount: '3,598,826 verified 2026 rows',
    rowCountAr: '3,598,826 صف موثّق (2026)',
    titleEn: 'Fact-NYC311-Rwquests',
    titleAr: 'جدول الحقائق (Fact-NYC311-Rwquests)',
    summaryEn:
      'Central 2026 transactional fact table holding 3,598,826 verified NYC 311 requests. Computes resolution_hours strictly for Closed tickets where closed_date >= created_date (140.27 hrs avg · 7.32 hrs median · 93.86% closure · 60.5% SLA) across 4 derived Service_Sector categories.',
    summaryAr:
      'جدول الحقائق المركزي لعام 2026 ويضم 3,598,826 بلاغاً موثقاً. يحسب عمود resolution_hours حصرياً للبلاغات المغلقة (Closed) التي يحقق فيها closed_date >= created_date عبر 4 قطاعات خدمة مشتقة (Service_Sector).',
    joinKey: 'unique_key (PK)',
    columns: [
      { name: 'unique_key', keyType: 'PK', dataType: 'BIGINT', nullable: false, rule: 'Official NYC Open Data 311 request identifier (2026 corpus)' },
      { name: 'agency_key', keyType: 'FK', dataType: 'SMALLINT', nullable: false, rule: 'Joins Dim-Agency.agency_key (1:*)' },
      { name: 'problem_key', keyType: 'FK', dataType: 'SMALLINT', nullable: false, rule: 'Joins Dim-service-Problem.problem_key (1:*)' },
      { name: 'location_key', keyType: 'FK', dataType: 'INT', nullable: false, rule: 'Joins Dim-location.location_key (borough + validated 5-digit ZIP)' },
      { name: 'date_key', keyType: 'FK', dataType: 'INT', nullable: false, rule: 'YYYYMMDD key joining Dim_Date (Calendar Year 2026)' },
      { name: 'status', dataType: 'VARCHAR(24)', nullable: false, rule: 'Closed (93.86%) | Open / In Progress (6.1% backlog)' },
      { name: 'resolution_hours', dataType: 'DECIMAL(8,2)', nullable: true, rule: 'Computed strictly for status = "Closed" where closed_date >= created_date (140.27h avg · 7.32h median)' },
      { name: 'Service_Sector', dataType: 'VARCHAR(36)', nullable: false, rule: 'Derived 4 sectors: Roads & Traffic (45.2%) · Housing & Buildings (32.8%) · Public Health & Environment (13.7%) · Water & Sewer (8.4%)' },
    ],
    sampleRow: {
      unique_key: 64918204,
      agency_key: 1,
      problem_key: 12,
      location_key: 11201,
      date_key: 20260418,
      status: 'Closed',
      resolution_hours: 7.32,
      Service_Sector: 'Roads & Traffic',
    },
  },
  'Dim-Agency': {
    id: 'Dim-Agency',
    role: 'DIMENSION',
    rowCount: '14 NYC agencies',
    rowCountAr: '14 وكالة بلدية',
    titleEn: 'Dim-Agency',
    titleAr: 'بُعد الوكالات (Dim-Agency)',
    summaryEn:
      'Conformed agency dimension profiling 2026 responding NYC departments led by NYPD (1.56M), HPD (0.75M), DSNY (0.48M), DOT (0.34M), and DEP (0.30M) with 85.0% target SLA benchmarks.',
    summaryAr:
      'جدول بُعد الوكالات البلدية المستجيبة في 2026 وعلى رأسها NYPD (1.56M) وHPD (0.75M) وDSNY (0.48M) وDOT (0.34M) وDEP (0.30M).',
    joinKey: 'agency_key (1:*)',
    columns: [
      { name: 'agency_key', keyType: 'PK', dataType: 'SMALLINT', nullable: false, rule: 'Surrogate agency key' },
      { name: 'agency', dataType: 'VARCHAR(12)', nullable: false, rule: 'NYPD (1.56M), HPD (0.75M), DSNY (0.48M), DOT (0.34M), DEP (0.30M)' },
      { name: 'agency_name', dataType: 'VARCHAR(96)', nullable: false, rule: 'Standardized NYC Charter agency title' },
      { name: 'sla_target_pct', dataType: 'DECIMAL(5,2)', nullable: false, rule: 'Municipal 85.0% SLA benchmark vs. 60.5% citywide actual' },
    ],
    sampleRow: {
      agency_key: 1,
      agency: 'NYPD',
      agency_name: 'New York City Police Department',
      sla_target_pct: 85.0,
    },
  },
  'Dim-service-Problem': {
    id: 'Dim-service-Problem',
    role: 'DIMENSION',
    rowCount: '4 Service Sectors',
    rowCountAr: '4 قطاعات خدمة مشتقة',
    titleEn: 'Dim-service-Problem',
    titleAr: 'بُعد المشكلات والقطاعات (Dim-service-Problem)',
    summaryEn:
      'Standardized complaint taxonomy mapping raw 311 complaint_type and descriptor pairs into 4 derived Service_Sector groups: Roads & Traffic (45.2%), Housing & Buildings (32.8%), Public Health & Environment (13.7%), and Water & Sewer (8.4%).',
    summaryAr:
      'تصنيف موحّد يربط نوع الشكوى بقطاعات الخدمة الأربعة المشتقة: الطرق والمرور (45.2%)، الإسكان والمباني (32.8%)، الصحة العامة والبيئة (13.7%)، والمياه والصرف (8.4%).',
    joinKey: 'problem_key (1:*)',
    columns: [
      { name: 'problem_key', keyType: 'PK', dataType: 'SMALLINT', nullable: false, rule: 'Surrogate complaint taxonomy key' },
      { name: 'complaint_type', dataType: 'VARCHAR(64)', nullable: false, rule: 'Trimmed canonical NYC 311 complaint type' },
      { name: 'descriptor', dataType: 'VARCHAR(96)', nullable: true, rule: 'Sub-category descriptor (fallback "Not Specified")' },
      { name: 'Service_Sector', dataType: 'VARCHAR(36)', nullable: false, rule: 'Roads & Traffic 45.2% | Housing & Buildings 32.8% | Public Health & Environment 13.7% | Water & Sewer 8.4%' },
    ],
    sampleRow: {
      problem_key: 12,
      complaint_type: 'Illegal Parking',
      descriptor: 'Blocked Hydrant / Double Parked',
      Service_Sector: 'Roads & Traffic',
    },
  },
  'Dim-location': {
    id: 'Dim-location',
    role: 'DIMENSION',
    rowCount: '5 boroughs · 5-digit ZIPs',
    rowCountAr: '5 أحياء · رموز ZIP خماسية',
    titleEn: 'Dim-location',
    titleAr: 'بُعد المواقع (Dim-location)',
    summaryEn:
      'Spatial dimension enforcing 5-digit NYC ZIP code validation (invalid or null ZIPs coerced to "Not Specified") across Brooklyn (31.2%), Queens (25.4%), Bronx (19.8%), Manhattan (19.4%), and Staten Island (4.2%).',
    summaryAr:
      'بُعد مكاني يطبّق التحقق الصارم من الرمز البريدي (5 أرقام أو القيمة الافتراضية "Not Specified") عبر أحياء نيويورك الخمسة.',
    joinKey: 'location_key (1:*)',
    columns: [
      { name: 'location_key', keyType: 'PK', dataType: 'INT', nullable: false, rule: 'Surrogate location key' },
      { name: 'borough', dataType: 'VARCHAR(24)', nullable: false, rule: 'BROOKLYN (31.2%), QUEENS (25.4%), BRONX (19.8%), MANHATTAN (19.4%), STATEN ISLAND (4.2%)' },
      { name: 'incident_zip', dataType: 'VARCHAR(16)', nullable: false, rule: 'Validated 5-digit numeric ZIP (^[0-9]{5}$); malformed/null coerced to "Not Specified"' },
      { name: 'latitude / longitude', dataType: 'FLOAT64', nullable: true, rule: 'WGS84 coordinates bounded to NYC spatial envelope' },
    ],
    sampleRow: {
      location_key: 11201,
      borough: 'BROOKLYN',
      incident_zip: '11201',
      latitude: 40.6943,
      longitude: -73.9903,
    },
  },
  Dim_Date: {
    id: 'Dim_Date',
    role: 'DIMENSION',
    rowCount: '365 days (2026)',
    rowCountAr: '365 يوماً (عام 2026)',
    titleEn: 'Dim_Date',
    titleAr: 'بُعد التاريخ (Dim_Date)',
    summaryEn:
      'Calendar Year 2026 date table (Jan 1 – Dec 31, 2026) powering monthly trend curves, day-of-week surges, quarterly SLA comparisons, and seasonal heating/storm flags.',
    summaryAr:
      'جدول التقويم لعام 2026 فقط (1 يناير – 31 ديسمبر 2026) لتشغيل الاتجاهات الشهرية وتحليل الذروة اليومية والفصلية.',
    joinKey: 'date_key (1:*)',
    columns: [
      { name: 'date_key', keyType: 'PK', dataType: 'INT', nullable: false, rule: 'YYYYMMDD integer key covering 2026-01-01 to 2026-12-31' },
      { name: 'date', dataType: 'DATE', nullable: false, rule: 'Canonical America/New_York service date' },
      { name: 'month_name', dataType: 'VARCHAR(16)', nullable: false, rule: 'Jan – Dec 2026 calendar month label' },
      { name: 'quarter', dataType: 'CHAR(2)', nullable: false, rule: 'Q1 | Q2 | Q3 | Q4 (2026)' },
      { name: 'day_of_week', dataType: 'VARCHAR(12)', nullable: false, rule: 'Weekday vs. Weekend load segmentation' },
    ],
    sampleRow: {
      date_key: 20260418,
      date: '2026-04-18',
      month_name: 'April',
      quarter: 'Q2',
      day_of_week: 'Saturday',
    },
  },
  Live_Web_Reports: {
    id: 'Live_Web_Reports',
    role: 'LIVE FEED',
    rowCount: 'Live Sheets / Apps Script',
    rowCountAr: 'مزامنة حية (Google Sheets)',
    titleEn: 'Live_Web_Reports',
    titleAr: 'البلاغات الحية (Live_Web_Reports)',
    summaryEn:
      'Real-time web intake table fed by the City Pulse Citizen Portal through Google Sheets / Apps Script webhook, powering the Power BI Web Live page with standardized English complaint records.',
    summaryAr:
      'جدول البلاغات الفورية المتصل مباشرةً ببوابة المواطنين عبر Google Sheets / Apps Script لتغذية صفحة Web Live في Power BI.',
    joinKey: 'ticket_id (Live)',
    columns: [
      { name: 'ticket_id', keyType: 'PK', dataType: 'VARCHAR(32)', nullable: false, rule: 'Portal-generated NYC-311-2026-XXXX live ticket key' },
      { name: 'created_timestamp', dataType: 'DATETIME', nullable: false, rule: 'UTC submission timestamp written via Apps Script webhook' },
      { name: 'borough / incident_zip', dataType: 'VARCHAR(32)', nullable: false, rule: 'Validated borough + 5-digit ZIP or "Not Specified"' },
      { name: 'Service_Sector', dataType: 'VARCHAR(36)', nullable: false, rule: 'Aligned to the 4 Power BI Service_Sector categories' },
      { name: 'normalized_english_summary', dataType: 'TEXT', nullable: false, rule: 'Multilingual voice/text intake normalized to formal English before Sheets write' },
    ],
    sampleRow: {
      ticket_id: 'NYC-311-2026-8412',
      created_timestamp: '2026-12-10T14:22:08Z',
      borough: 'BROOKLYN',
      incident_zip: '11201',
      Service_Sector: 'Roads & Traffic',
      channel: 'ONLINE',
    },
  },
};

const PIPELINE_STAGES = [
  {
    id: 'ingest',
    step: '01',
    titleEn: '2026 NYC Open Data Extract',
    titleAr: 'سحب بيانات 2026 (Socrata API)',
    tech: 'SODA 2.1 · 2026 Only',
    detailEn:
      'Incremental SoQL extracts filtered strictly to Calendar Year 2026 (created_date >= 2026-01-01) producing 3,598,826 verified NYC 311 records across all 5 boroughs.',
    detailAr:
      'سحب تزايدي محصور بعام 2026 فقط (بدءاً من 2026-01-01) عبر واجهة Socrata SoQL لإنتاج 3,598,826 سجلاً موثقاً.',
    snippet: `GET https://data.cityofnewyork.us/resource/erm2-nwe9.json?$where=created_date >= '2026-01-01T00:00:00' AND created_date < '2027-01-01T00:00:00'&$limit=50000`,
  },
  {
    id: 'gh-actions',
    step: '02',
    titleEn: 'GitHub Actions 2026 ETL',
    titleAr: 'أتمتة GitHub Actions (2026)',
    tech: 'Cron 03:00 UTC · Python',
    detailEn:
      'Automated 2026 pipeline enforces 5-digit ZIP validation (coercing invalid ZIPs to "Not Specified"), checks closed_date >= created_date, and publishes cleaned Parquet/CSV snapshots.',
    detailAr:
      'سير عمل يومي مؤتمت يتحقق من الرمز البريدي الخماسي (أو Not Specified) وصحة تواريخ الإغلاق ويصدّر لقطات 2026 المنقّاة.',
    snippet: `on:\n  schedule:\n    - cron: '0 3 * * *'\njobs:\n  etl_nyc311_2026:\n    run: python scripts/clean_nyc311_2026.py --year 2026 --min-rows 3598826 --zip-fallback "Not Specified"`,
  },
  {
    id: 'power-query',
    step: '03',
    titleEn: 'Power Query (M) Cleaning',
    titleAr: 'تنظيف Power Query (M)',
    tech: 'M Language · 4 Sectors',
    detailEn:
      'Computes resolution_hours strictly for Closed tickets where closed_date >= created_date, validates 5-digit incident_zip -> "Not Specified", and derives the 4 Service_Sector buckets.',
    detailAr:
      'حساب resolution_hours حصرياً للبلاغات المغلقة (closed_date >= created_date)، وتوحيد الرموز البريدية، واشتقاق قطاعات الخدمة الأربعة.',
    snippet: `Table.AddColumn(Typed2026, "resolution_hours", each if [status] = "Closed" and [closed_date] <> null and [closed_date] >= [created_date] then Duration.TotalHours([closed_date] - [created_date]) else null, type nullable number)`,
  },
  {
    id: 'star-schema',
    step: '04',
    titleEn: 'Power BI Star Schema + Live Feed',
    titleAr: 'نموذج النجمة + البلاغات الحية',
    tech: '1 Fact + 4 Dims + Live',
    detailEn:
      'Fact-NYC311-Rwquests (3,598,826 rows) linked 1:* to Dim-Agency, Dim-service-Problem, Dim-location, and Dim_Date, paired with Live_Web_Reports from Google Sheets / Apps Script.',
    detailAr:
      'ربط Fact-NYC311-Rwquests (3,598,826 صفاً) بأبعاد Dim-Agency وDim-service-Problem وDim-location وDim_Date مع جدول Live_Web_Reports المباشر.',
    snippet: `Fact-NYC311-Rwquests[agency_key]   *--> 1 Dim-Agency[agency_key]\nFact-NYC311-Rwquests[problem_key]  *--> 1 Dim-service-Problem[problem_key]\nFact-NYC311-Rwquests[location_key] *--> 1 Dim-location[location_key]\nFact-NYC311-Rwquests[date_key]     *--> 1 Dim_Date[date_key]\nLive_Web_Reports <-- Google Sheets / Apps Script Webhook`,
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
  const [activeTableId, setActiveTableId] = useState<SchemaTableId>('Fact-NYC311-Rwquests');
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
      dataset: 'NYC 311 2026 Star Schema Fact Sample',
      cleaned_corpus_rows: 3598826,
      calendar_year: 2026,
      exported_at: new Date().toISOString(),
      schema: 'Fact-NYC311-Rwquests',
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
          model: 'NYC 311 2026 Civic Intelligence Star Schema',
          calendar_year: 2026,
          cleaned_records: 3598826,
          pipeline: 'NYC Open Data 2026 Socrata API -> GitHub Actions 2026 ETL -> Power Query (M) -> Power BI + Live_Web_Reports (Google Sheets / Apps Script)',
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
    'Dim-Agency',
    'Dim-service-Problem',
    'Dim-location',
    'Dim_Date',
    'Live_Web_Reports',
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isAr
              ? 'مختبر هندسة البيانات (2026 فقط) · 3,598,826 سجل موثق · Fact-NYC311-Rwquests + 4 أبعاد + Live_Web_Reports'
              : 'Data Engineering & Modeling Lab (2026 Only) · 3,598,826 Verified Rows · 1 Fact + 4 Dimensions + Live Feed'}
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
              {isAr ? '1 حقائق · 4 أبعاد · 1 حي' : '1 Fact · 4 Dims · 1 Live'}
            </span>
          </div>

          {/* Central Fact Table Card */}
          <button
            type="button"
            onClick={() => setActiveTableId('Fact-NYC311-Rwquests')}
            className={`w-full text-start p-4 rounded-xl border transition-all cursor-pointer ${
              activeTableId === 'Fact-NYC311-Rwquests'
                ? 'border-[#38BDF8] bg-sky-50/70 dark:bg-[#0D1E34] ring-1 ring-[#38BDF8]/40'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16] hover:border-[#38BDF8]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
              <span className="font-bold text-[#0284C7] dark:text-[#38BDF8]">
                {isAr ? 'جدول الحقائق (2026)' : 'FACT TABLE (2026)'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {isAr ? '3,598,826 صف' : '3,598,826 rows'}
              </span>
            </div>
            <div className="mt-1 text-sm font-bold font-mono-tabular text-[#0F172A] dark:text-white">
              Fact-NYC311-Rwquests
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'resolution_hours للمغلق فقط (closed_date >= created_date) · 4 قطاعات Service_Sector'
                : 'resolution_hours (Closed & closed_date >= created_date) · 4 derived Service_Sector groups'}
            </div>
          </button>

          {/* Cardinality Divider */}
          <div className="flex items-center justify-center gap-2 text-[11px] font-mono-tabular text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>{isAr ? 'الأبعاد وجدول البلاغات الحية (* : 1)' : 'Dimensions & Live Feed (* : 1)'}</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          {/* 4 Dimension Cards + Live_Web_Reports */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dimensionIds.map((dimId) => {
              const dim = STAR_SCHEMA_TABLES[dimId];
              const isSelected = activeTableId === dimId;
              const isLive = dim.role === 'LIVE FEED';
              return (
                <button
                  key={dimId}
                  type="button"
                  onClick={() => setActiveTableId(dimId)}
                  className={`text-start p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isLive ? 'sm:col-span-2 ' : ''
                  }${
                    isSelected
                      ? 'border-[#10B981] bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-[#10B981]/35'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] hover:border-[#10B981]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                    <span className={`font-bold ${isLive ? 'text-amber-500' : 'text-[#059669] dark:text-[#10B981]'}`}>
                      {isAr
                        ? isLive
                          ? 'تغذية مباشرة (Sheets)'
                          : 'جدول بُعد'
                        : dim.role}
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
                  {isAr
                    ? activeTable.role === 'FACT'
                      ? 'حقائق'
                      : activeTable.role === 'LIVE FEED'
                      ? 'بث مباشر'
                      : 'بُعد'
                    : activeTable.role}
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
                  ? 'اضغط على أي مرحلة لعرض مواصفات التحويل والتنظيف المطبّقة على 3,598,826 سجل موثق (3.60M).'
                  : 'Select any ETL stage to inspect transformation specs applied across the 3,598,826 (3.60M) Verified Records corpus.'}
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
