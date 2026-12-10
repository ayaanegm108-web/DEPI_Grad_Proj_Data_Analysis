import { BoroughId, IncidentCategory } from '../types';
import {
  needsEnglishNormalization,
  normalizeReportTextToEnglish,
} from '../utils/normalizeReportText';

export const GOOGLE_SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbxiyvDv0yTG6WNu_df9YhLNC5wVFn60NJ4yRjuPisjIaikZPZYHpUDni3aLXjW0QOc/exec';

export type ServiceSector =
  | 'Roads & Traffic'
  | 'Housing & Buildings'
  | 'Public Health & Environment'
  | 'Utilities & Infrastructure'
  | 'Emergency & Public Safety'
  | 'Parks & Recreation'
  | 'Transit & For-Hire (TLC)';

export interface CoreDatasetMetrics {
  totalRequests: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  closedRequests: number;
  activeOpenRequests: number;
}

export interface CategoryBaselineStat {
  category: IncidentCategory;
  shareOfTotal: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  boroughWeights: Record<BoroughId, number>;
}

export interface PowerBiStatsOverridePayload {
  totalRequests?: number;
  resolutionRatePct?: number;
  avgWaitTimeHrs?: number;
  closedRequests?: number;
  activeOpenRequests?: number;
  boroughs?: Partial<
    Record<
      BoroughId,
      Partial<{
        totalRequests: number;
        resolutionRatePct: number;
        avgWaitTimeHrs: number;
        openTickets: number;
      }>
    >
  >;
  categories?: Partial<
    Record<
      IncidentCategory,
      Partial<{
        totalRequests: number;
        resolutionRatePct: number;
        avgWaitTimeHrs: number;
      }>
    >
  >;
  sourceLabel?: string;
}

export interface BoroughBaselineStat {
  id: BoroughId;
  name: string;
  nameAr: string;
  code: string;
  totalRequests: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  openTickets: number;
}

export interface TopIssueCategoryStat {
  id: string;
  complaintType: string;
  complaintTypeAr: string;
  serviceSector: ServiceSector;
  serviceSectorAr: string;
  categoryKey: IncidentCategory;
  count: number;
  shortCount: string;
}

export interface TicketStatusStat {
  status: 'Closed' | 'In Progress' | 'Open' | 'Assigned' | 'Pending' | 'Started';
  statusAr: string;
  percentage: number;
  count: number;
}

export interface PeakHoursAnalytics {
  quietestWindow: string;
  quietestWindowAr: string;
  peakWindow: string;
  peakWindowAr: string;
  summary: string;
  summaryAr: string;
  hourlyDistribution: Array<{
    window: string;
    sharePct: number;
    intensity: 'quiet' | 'moderate' | 'peak';
  }>;
}

export interface GoogleSheet311Payload {
  'Unique Key': string;
  'Created Date': string;
  Borough: string;
  'Incident Title': string;
  'Complaint Type': string;
  Status: 'Open';
  Descriptor: string;
  Severity: 'Critical' | 'High' | 'Moderate';
  'Street Address': string;
  Latitude: number;
  Longitude: number;
  PhotoBase64: string;
}

export interface SheetSyncResult {
  synced: boolean;
  mode: 'synced-webhook' | 'local-pipeline';
  webhookConfigured: boolean;
  timestamp: string;
}

// Synchronized with live City Pulse 2026 Power BI warehouse (3,598,826 Verified Records / 3.60M)
export const CORE_POWERBI_METRICS: CoreDatasetMetrics = {
  totalRequests: 3598826,
  resolutionRatePct: 93.86,
  avgWaitTimeHrs: 140.27,
  closedRequests: 3377859,
  activeOpenRequests: 220967,
};

// Five-borough breakdown synchronized with 2026 Power BI Overview page (Sum = 3,598,826)
export const BOROUGH_POWERBI_BASELINE: Record<BoroughId, BoroughBaselineStat> = {
  brooklyn: {
    id: 'brooklyn',
    name: 'Brooklyn',
    nameAr: 'بروكلين',
    code: 'BK',
    totalRequests: 1122834,
    resolutionRatePct: 94.1,
    avgWaitTimeHrs: 137.8,
    openTickets: 66247,
  },
  queens: {
    id: 'queens',
    name: 'Queens',
    nameAr: 'كوينز',
    code: 'QN',
    totalRequests: 914102,
    resolutionRatePct: 93.65,
    avgWaitTimeHrs: 145.9,
    openTickets: 58045,
  },
  manhattan: {
    id: 'manhattan',
    name: 'Manhattan',
    nameAr: 'مانهاتن',
    code: 'MN',
    totalRequests: 665783,
    resolutionRatePct: 94.7,
    avgWaitTimeHrs: 118.6,
    openTickets: 35286,
  },
  bronx: {
    id: 'bronx',
    name: 'The Bronx',
    nameAr: 'برونكس',
    code: 'BX',
    totalRequests: 734160,
    resolutionRatePct: 92.6,
    avgWaitTimeHrs: 162.4,
    openTickets: 54328,
  },
  staten_island: {
    id: 'staten_island',
    name: 'Staten Island',
    nameAr: 'جزيرة ستاتن',
    code: 'SI',
    totalRequests: 161947,
    resolutionRatePct: 95.64,
    avgWaitTimeHrs: 114.4,
    openTickets: 7061,
  },
};

// Per-category baseline distribution & SLA metrics across all 11 NYC 311 categories
export const CATEGORY_POWERBI_METRICS: Record<IncidentCategory, CategoryBaselineStat> = {
  housing_heat: {
    category: 'housing_heat',
    shareOfTotal: 0.158,
    resolutionRatePct: 94.8,
    avgWaitTimeHrs: 214.5,
    boroughWeights: {
      brooklyn: 0.28,
      queens: 0.17,
      manhattan: 0.21,
      bronx: 0.32,
      staten_island: 0.02,
    },
  },
  illegal_parking: {
    category: 'illegal_parking',
    shareOfTotal: 0.148,
    resolutionRatePct: 97.4,
    avgWaitTimeHrs: 18.6,
    boroughWeights: {
      brooklyn: 0.34,
      queens: 0.29,
      manhattan: 0.16,
      bronx: 0.15,
      staten_island: 0.06,
    },
  },
  noise_complaint: {
    category: 'noise_complaint',
    shareOfTotal: 0.194,
    resolutionRatePct: 96.8,
    avgWaitTimeHrs: 14.2,
    boroughWeights: {
      brooklyn: 0.27,
      queens: 0.21,
      manhattan: 0.28,
      bronx: 0.21,
      staten_island: 0.03,
    },
  },
  street_infrastructure: {
    category: 'street_infrastructure',
    shareOfTotal: 0.128,
    resolutionRatePct: 93.6,
    avgWaitTimeHrs: 246.4,
    boroughWeights: {
      brooklyn: 0.29,
      queens: 0.31,
      manhattan: 0.15,
      bronx: 0.14,
      staten_island: 0.11,
    },
  },
  sanitation: {
    category: 'sanitation',
    shareOfTotal: 0.104,
    resolutionRatePct: 95.4,
    avgWaitTimeHrs: 138.7,
    boroughWeights: {
      brooklyn: 0.33,
      queens: 0.26,
      manhattan: 0.17,
      bronx: 0.16,
      staten_island: 0.08,
    },
  },
  park_hazards: {
    category: 'park_hazards',
    shareOfTotal: 0.048,
    resolutionRatePct: 92.8,
    avgWaitTimeHrs: 288.2,
    boroughWeights: {
      brooklyn: 0.27,
      queens: 0.34,
      manhattan: 0.14,
      bronx: 0.14,
      staten_island: 0.11,
    },
  },
  taxi_tlc: {
    category: 'taxi_tlc',
    shareOfTotal: 0.034,
    resolutionRatePct: 95.2,
    avgWaitTimeHrs: 92.4,
    boroughWeights: {
      brooklyn: 0.22,
      queens: 0.28,
      manhattan: 0.41,
      bronx: 0.07,
      staten_island: 0.02,
    },
  },
  electrical_wire: {
    category: 'electrical_wire',
    shareOfTotal: 0.028,
    resolutionRatePct: 96.1,
    avgWaitTimeHrs: 19.4,
    boroughWeights: {
      brooklyn: 0.29,
      queens: 0.35,
      manhattan: 0.11,
      bronx: 0.15,
      staten_island: 0.1,
    },
  },
  flooded_manhole: {
    category: 'flooded_manhole',
    shareOfTotal: 0.026,
    resolutionRatePct: 94.9,
    avgWaitTimeHrs: 26.8,
    boroughWeights: {
      brooklyn: 0.31,
      queens: 0.33,
      manhattan: 0.13,
      bronx: 0.14,
      staten_island: 0.09,
    },
  },
  gas_leak: {
    category: 'gas_leak',
    shareOfTotal: 0.022,
    resolutionRatePct: 98.4,
    avgWaitTimeHrs: 6.2,
    boroughWeights: {
      brooklyn: 0.31,
      queens: 0.23,
      manhattan: 0.22,
      bronx: 0.2,
      staten_island: 0.04,
    },
  },
  fire_smoke: {
    category: 'fire_smoke',
    shareOfTotal: 0.02,
    resolutionRatePct: 98.9,
    avgWaitTimeHrs: 4.8,
    boroughWeights: {
      brooklyn: 0.3,
      queens: 0.24,
      manhattan: 0.2,
      bronx: 0.21,
      staten_island: 0.05,
    },
  },
};

export const TOP_ISSUE_CATEGORIES: TopIssueCategoryStat[] = [
  {
    id: 'heat-hot-water',
    complaintType: 'Heat/Hot Water',
    complaintTypeAr: 'التدفئة والمياه الساخنة',
    serviceSector: 'Housing & Buildings',
    serviceSectorAr: 'الإسكان والمباني',
    categoryKey: 'housing_heat',
    count: 147000,
    shortCount: '147K',
  },
  {
    id: 'illegal-parking',
    complaintType: 'Illegal Parking',
    complaintTypeAr: 'الوقوف المخالف',
    serviceSector: 'Roads & Traffic',
    serviceSectorAr: 'الطرق والمرور',
    categoryKey: 'illegal_parking',
    count: 137000,
    shortCount: '137K',
  },
  {
    id: 'noise-residential',
    complaintType: 'Noise - Residential',
    complaintTypeAr: 'الضوضاء السكنية',
    serviceSector: 'Public Health & Environment',
    serviceSectorAr: 'الصحة العامة والبيئة',
    categoryKey: 'noise_complaint',
    count: 44000,
    shortCount: '44K',
  },
  {
    id: 'snow-or-ice',
    complaintType: 'Snow Or Ice',
    complaintTypeAr: 'الثلوج أو الجليد',
    serviceSector: 'Roads & Traffic',
    serviceSectorAr: 'الطرق والمرور',
    categoryKey: 'street_infrastructure',
    count: 35000,
    shortCount: '35K',
  },
  {
    id: 'blocked-driveway',
    complaintType: 'Blocked Driveway',
    complaintTypeAr: 'إغلاق ممر السيارات',
    serviceSector: 'Roads & Traffic',
    serviceSectorAr: 'الطرق والمرور',
    categoryKey: 'illegal_parking',
    count: 31200,
    shortCount: '31.2K',
  },
  {
    id: 'unsanitary-condition',
    complaintType: 'Unsanitary Condition',
    complaintTypeAr: 'حالة غير صحية / نظافة',
    serviceSector: 'Public Health & Environment',
    serviceSectorAr: 'الصحة العامة والبيئة',
    categoryKey: 'sanitation',
    count: 28400,
    shortCount: '28.4K',
  },
  {
    id: 'noise-street-sidewalk',
    complaintType: 'Noise - Street/Sidewalk',
    complaintTypeAr: 'ضوضاء الشوارع والأرصفة',
    serviceSector: 'Public Health & Environment',
    serviceSectorAr: 'الصحة العامة والبيئة',
    categoryKey: 'noise_complaint',
    count: 24900,
    shortCount: '24.9K',
  },
];

export const TICKET_STATUS_BASELINE: TicketStatusStat[] = [
  { status: 'Closed', statusAr: 'مغلق', percentage: 93.86, count: 3377859 },
  { status: 'Open', statusAr: 'مفتوح', percentage: 4.3, count: 154750 },
  { status: 'In Progress', statusAr: 'قيد التنفيذ', percentage: 1.84, count: 66217 },
];

export const DEFAULT_POWERBI_SYNC_TEMPLATE: PowerBiStatsOverridePayload = {
  sourceLabel: 'NYC 311 Power BI Warehouse (2026 Baseline · 3.60M)',
  totalRequests: CORE_POWERBI_METRICS.totalRequests,
  resolutionRatePct: CORE_POWERBI_METRICS.resolutionRatePct,
  avgWaitTimeHrs: CORE_POWERBI_METRICS.avgWaitTimeHrs,
  boroughs: {
    brooklyn: {
      totalRequests: BOROUGH_POWERBI_BASELINE.brooklyn.totalRequests,
      resolutionRatePct: BOROUGH_POWERBI_BASELINE.brooklyn.resolutionRatePct,
      avgWaitTimeHrs: BOROUGH_POWERBI_BASELINE.brooklyn.avgWaitTimeHrs,
      openTickets: BOROUGH_POWERBI_BASELINE.brooklyn.openTickets,
    },
    queens: {
      totalRequests: BOROUGH_POWERBI_BASELINE.queens.totalRequests,
      resolutionRatePct: BOROUGH_POWERBI_BASELINE.queens.resolutionRatePct,
      avgWaitTimeHrs: BOROUGH_POWERBI_BASELINE.queens.avgWaitTimeHrs,
      openTickets: BOROUGH_POWERBI_BASELINE.queens.openTickets,
    },
    manhattan: {
      totalRequests: BOROUGH_POWERBI_BASELINE.manhattan.totalRequests,
      resolutionRatePct: BOROUGH_POWERBI_BASELINE.manhattan.resolutionRatePct,
      avgWaitTimeHrs: BOROUGH_POWERBI_BASELINE.manhattan.avgWaitTimeHrs,
      openTickets: BOROUGH_POWERBI_BASELINE.manhattan.openTickets,
    },
    bronx: {
      totalRequests: BOROUGH_POWERBI_BASELINE.bronx.totalRequests,
      resolutionRatePct: BOROUGH_POWERBI_BASELINE.bronx.resolutionRatePct,
      avgWaitTimeHrs: BOROUGH_POWERBI_BASELINE.bronx.avgWaitTimeHrs,
      openTickets: BOROUGH_POWERBI_BASELINE.bronx.openTickets,
    },
    staten_island: {
      totalRequests: BOROUGH_POWERBI_BASELINE.staten_island.totalRequests,
      resolutionRatePct: BOROUGH_POWERBI_BASELINE.staten_island.resolutionRatePct,
      avgWaitTimeHrs: BOROUGH_POWERBI_BASELINE.staten_island.avgWaitTimeHrs,
      openTickets: BOROUGH_POWERBI_BASELINE.staten_island.openTickets,
    },
  },
};

export const PEAK_HOURS_ANALYTICS: PeakHoursAnalytics = {
  quietestWindow: '4:00 AM – 5:00 AM',
  quietestWindowAr: '4:00 – 5:00 صباحاً',
  peakWindow: '9:00 AM – 12:00 PM',
  peakWindowAr: '9:00 صباحاً – 12:00 ظهراً',
  summary:
    'Citizen reporting dips to its lowest volume between 4:00–5:00 AM and surges to daily peak volume between 9:00 AM and 12:00 PM.',
  summaryAr:
    'تنخفض البلاغات إلى أدنى مستوى بين 4:00 و5:00 صباحاً، بينما تبلغ ذروتها اليومية بين 9:00 صباحاً و12:00 ظهراً.',
  hourlyDistribution: [
    { window: '12:00–4:00 AM', sharePct: 6.2, intensity: 'quiet' },
    { window: '4:00–5:00 AM', sharePct: 1.4, intensity: 'quiet' },
    { window: '5:00–9:00 AM', sharePct: 16.8, intensity: 'moderate' },
    { window: '9:00 AM–12:00 PM', sharePct: 26.5, intensity: 'peak' },
    { window: '12:00–5:00 PM', sharePct: 25.1, intensity: 'moderate' },
    { window: '5:00–9:00 PM', sharePct: 15.4, intensity: 'moderate' },
    { window: '9:00 PM–12:00 AM', sharePct: 8.6, intensity: 'quiet' },
  ],
};

export const SERVICE_SECTORS: Array<{
  id: ServiceSector;
  labelAr: string;
}> = [
  { id: 'Roads & Traffic', labelAr: 'الطرق والمرور' },
  { id: 'Housing & Buildings', labelAr: 'الإسكان والمباني' },
  { id: 'Public Health & Environment', labelAr: 'الصحة العامة والبيئة' },
  { id: 'Utilities & Infrastructure', labelAr: 'المرافق والبنية التحتية' },
  { id: 'Emergency & Public Safety', labelAr: 'الطوارئ والسلامة العامة' },
  { id: 'Parks & Recreation', labelAr: 'الحدائق والمنتزهات' },
  { id: 'Transit & For-Hire (TLC)', labelAr: 'النقل وسيارات الأجرة' },
];

export const COMPLAINT_TYPE_CATALOG: Array<{
  complaintType: string;
  complaintTypeAr: string;
  serviceSector: ServiceSector;
  category: IncidentCategory;
}> = [
  {
    complaintType: 'Heat/Hot Water',
    complaintTypeAr: 'التدفئة والمياه الساخنة',
    serviceSector: 'Housing & Buildings',
    category: 'housing_heat',
  },
  {
    complaintType: 'Illegal Parking',
    complaintTypeAr: 'الوقوف المخالف',
    serviceSector: 'Roads & Traffic',
    category: 'illegal_parking',
  },
  {
    complaintType: 'Blocked Driveway',
    complaintTypeAr: 'إغلاق ممر السيارات',
    serviceSector: 'Roads & Traffic',
    category: 'illegal_parking',
  },
  {
    complaintType: 'Noise - Residential',
    complaintTypeAr: 'الضوضاء السكنية',
    serviceSector: 'Public Health & Environment',
    category: 'noise_complaint',
  },
  {
    complaintType: 'Noise - Street/Sidewalk',
    complaintTypeAr: 'ضوضاء الشوارع والأرصفة',
    serviceSector: 'Public Health & Environment',
    category: 'noise_complaint',
  },
  {
    complaintType: 'Snow Or Ice',
    complaintTypeAr: 'الثلوج أو الجليد',
    serviceSector: 'Roads & Traffic',
    category: 'street_infrastructure',
  },
  {
    complaintType: 'Street Condition / Pothole',
    complaintTypeAr: 'حالة الشارع / حفرة',
    serviceSector: 'Roads & Traffic',
    category: 'street_infrastructure',
  },
  {
    complaintType: 'Unsanitary Condition',
    complaintTypeAr: 'حالة غير صحية / نظافة',
    serviceSector: 'Public Health & Environment',
    category: 'sanitation',
  },
  {
    complaintType: 'Downed Electrical Wire',
    complaintTypeAr: 'سلك كهربائي ساقط',
    serviceSector: 'Utilities & Infrastructure',
    category: 'electrical_wire',
  },
  {
    complaintType: 'Flooded Open Manhole',
    complaintTypeAr: 'غرفة تفتيش مغمورة ومفتوحة',
    serviceSector: 'Utilities & Infrastructure',
    category: 'flooded_manhole',
  },
  {
    complaintType: 'Natural Gas Odor / Leak',
    complaintTypeAr: 'تسرب أو رائحة غاز',
    serviceSector: 'Emergency & Public Safety',
    category: 'gas_leak',
  },
  {
    complaintType: 'Fire / Smoke Safety Hazard',
    complaintTypeAr: 'خطر حريق أو دخان',
    serviceSector: 'Emergency & Public Safety',
    category: 'fire_smoke',
  },
  {
    complaintType: 'Park Tree / Playground Hazard',
    complaintTypeAr: 'مخاطر الأشجار والحدائق',
    serviceSector: 'Parks & Recreation',
    category: 'park_hazards',
  },
  {
    complaintType: 'Taxi / For-Hire Vehicle Complaint',
    complaintTypeAr: 'شكوى تاكسي / TLC',
    serviceSector: 'Transit & For-Hire (TLC)',
    category: 'taxi_tlc',
  },
];

export const CATEGORY_TO_SECTOR_DEFAULTS: Record<
  IncidentCategory,
  { serviceSector: ServiceSector; complaintType: string }
> = {
  illegal_parking: {
    serviceSector: 'Roads & Traffic',
    complaintType: 'Illegal Parking',
  },
  housing_heat: {
    serviceSector: 'Housing & Buildings',
    complaintType: 'Heat/Hot Water',
  },
  noise_complaint: {
    serviceSector: 'Public Health & Environment',
    complaintType: 'Noise - Residential',
  },
  street_infrastructure: {
    serviceSector: 'Roads & Traffic',
    complaintType: 'Snow Or Ice',
  },
  sanitation: {
    serviceSector: 'Public Health & Environment',
    complaintType: 'Unsanitary Condition',
  },
  electrical_wire: {
    serviceSector: 'Utilities & Infrastructure',
    complaintType: 'Downed Electrical Wire',
  },
  flooded_manhole: {
    serviceSector: 'Utilities & Infrastructure',
    complaintType: 'Flooded Open Manhole',
  },
  gas_leak: {
    serviceSector: 'Emergency & Public Safety',
    complaintType: 'Natural Gas Odor / Leak',
  },
  fire_smoke: {
    serviceSector: 'Emergency & Public Safety',
    complaintType: 'Fire / Smoke Safety Hazard',
  },
  park_hazards: {
    serviceSector: 'Parks & Recreation',
    complaintType: 'Park Tree / Playground Hazard',
  },
  taxi_tlc: {
    serviceSector: 'Transit & For-Hire (TLC)',
    complaintType: 'Taxi / For-Hire Vehicle Complaint',
  },
};

export function normalizeBoroughToEnglish(borough: BoroughId | string): string {
  const raw = String(borough || '').trim();
  const lower = raw.toLowerCase();

  if (lower === 'manhattan' || lower === 'mn' || raw.includes('مانهاتن')) {
    return 'Manhattan';
  }
  if (lower === 'brooklyn' || lower === 'bk' || raw.includes('بروكلين')) {
    return 'Brooklyn';
  }
  if (lower === 'queens' || lower === 'qn' || raw.includes('كوينز')) {
    return 'Queens';
  }
  if (
    lower === 'bronx' ||
    lower === 'the bronx' ||
    lower === 'bx' ||
    raw.includes('برونكس') ||
    raw.includes('ذا برونكس')
  ) {
    return 'Bronx';
  }
  if (
    lower === 'staten_island' ||
    lower === 'staten island' ||
    lower === 'si' ||
    raw.includes('ستاتن')
  ) {
    return 'Staten Island';
  }

  return raw || 'Manhattan';
}

export function formatBoroughForSheet(borough: BoroughId | string): string {
  return normalizeBoroughToEnglish(borough);
}

export function generateCityPulseTicketId(existingIds: Set<string>): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `NYC-311-2026-${suffix}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `NYC-311-2026-${String(Date.now()).slice(-4)}`;
}

/**
 * Live Cloud Sync to Google Sheets / Power BI via configured Google Apps Script or n8n Webhook URL.
 * Sends exact NYC 311 schema columns using mode: 'no-cors' so browser cross-origin requests succeed cleanly.
 */
export async function syncComplaintToGoogleSheet(
  payload: GoogleSheet311Payload,
  webhookUrlOverride?: string
): Promise<SheetSyncResult> {
  const targetUrl = (webhookUrlOverride ?? GOOGLE_SHEET_WEBHOOK_URL).trim();
  const timestamp = new Date().toISOString();

  if (!targetUrl) {
    return {
      synced: true,
      mode: 'local-pipeline',
      webhookConfigured: false,
      timestamp,
    };
  }

  let finalPayload = payload;
  if (
    needsEnglishNormalization(
      payload['Incident Title'],
      payload.Descriptor
    )
  ) {
    const normalized = await normalizeReportTextToEnglish(
      payload['Incident Title'],
      payload.Descriptor
    );
    finalPayload = {
      ...payload,
      'Incident Title': normalized.title || payload['Incident Title'],
      Descriptor: normalized.description || payload.Descriptor,
    };
  }

  try {
    await fetch(targetUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(finalPayload),
    });
    return {
      synced: true,
      mode: 'synced-webhook',
      webhookConfigured: true,
      timestamp,
    };
  } catch (err) {
    console.warn('Google Sheets webhook sync encountered an error:', err);
    return {
      synced: false,
      mode: 'local-pipeline',
      webhookConfigured: true,
      timestamp,
    };
  }
}