import { BoroughId, CivicTicket, IncidentCategory } from '../types';
import { CATEGORY_POWERBI_METRICS } from './cityPulseData';
import type {
  FilteredKpiSnapshot,
  LiveBoroughMetrics,
  LiveCoreMetrics,
} from '../context/CityDataContext';

export interface Citizen2026CoreBaseline {
  totalRequests: number;
  shortTotalLabel: string;
  slaCompliancePct: number;
  resolutionRatePct: number;
  openBacklogPct: number;
  avgResolutionHrs: number;
  medianResolutionHrs: number;
  closedRequests: number;
  openRequests: number;
}

export interface CitizenBorough2026Stat {
  id: BoroughId;
  totalRequests: number;
  sharePct: string;
  closedTickets: number;
  openTickets: number;
  openBacklogPct: number;
  resolutionRatePct: number;
  slaCompliancePct: number;
  avgWaitTimeHrs: number;
  medianResolutionHrs: number;
  crewAllocation: number;
  equityIndex: number;
  peakWindow: string;
  peakWindowAr: string;
  quietestWindow: string;
  quietestWindowAr: string;
}

/**
 * Updated 2026 NYC 311 Citizen Interface & Citizen Analytics Hub Baseline
 * - Total Records: 3,598,826 (3.60M)
 * - SLA Compliance: 60.5%
 * - Closure Rate: 93.86%
 * - Open Backlog: 6.1% (220,955 open / 3,377,871 closed)
 * - Avg Resolution: 140.27 hrs | Median Resolution: 7.32 hrs
 */
export const CITIZEN_2026_CORE: Citizen2026CoreBaseline = {
  totalRequests: 3598826,
  shortTotalLabel: '3.60M',
  slaCompliancePct: 60.5,
  resolutionRatePct: 93.86,
  openBacklogPct: 6.1,
  avgResolutionHrs: 140.27,
  medianResolutionHrs: 7.32,
  closedRequests: 3377871,
  openRequests: 220955,
};

export const CITIZEN_2026_PEAK_ALL = {
  peakWindow: '10:00 AM – 2:00 PM',
  peakWindowAr: '10:00 صباحاً – 2:00 ظهراً',
  quietestWindow: '4:00 AM – 5:00 AM',
  quietestWindowAr: '4:00 – 5:00 صباحاً',
};

/**
 * Five-borough 2026 breakdown summing exactly to 3,598,826 records with weighted
 * citywide Closure Rate = 93.86%, Open Backlog = 6.1%, SLA = 60.5%,
 * Avg Resolution = 140.27 hrs, and Median Resolution = 7.32 hrs.
 */
export const CITIZEN_2026_BOROUGHS: Record<BoroughId, CitizenBorough2026Stat> = {
  manhattan: {
    id: 'manhattan',
    totalRequests: 752155,
    sharePct: '20.9%',
    closedTickets: 711689,
    openTickets: 40466,
    openBacklogPct: 5.4,
    resolutionRatePct: 94.62,
    slaCompliancePct: 63.8,
    avgWaitTimeHrs: 118.4,
    medianResolutionHrs: 6.15,
    crewAllocation: 74,
    equityIndex: 94.8,
    peakWindow: '11:00 AM – 3:00 PM',
    peakWindowAr: '11:00 صباحاً – 3:00 عصراً',
    quietestWindow: '4:00 AM – 5:00 AM',
    quietestWindowAr: '4:00 – 5:00 صباحاً',
  },
  brooklyn: {
    id: 'brooklyn',
    totalRequests: 1029264,
    sharePct: '28.6%',
    closedTickets: 968332,
    openTickets: 60932,
    openBacklogPct: 5.9,
    resolutionRatePct: 94.08,
    slaCompliancePct: 60.9,
    avgWaitTimeHrs: 138.6,
    medianResolutionHrs: 7.18,
    crewAllocation: 90,
    equityIndex: 91.4,
    peakWindow: '9:00 AM – 1:00 PM',
    peakWindowAr: '9:00 صباحاً – 1:00 ظهراً',
    quietestWindow: '3:00 AM – 5:00 AM',
    quietestWindowAr: '3:00 – 5:00 صباحاً',
  },
  queens: {
    id: 'queens',
    totalRequests: 881712,
    sharePct: '24.5%',
    closedTickets: 825635,
    openTickets: 56077,
    openBacklogPct: 6.4,
    resolutionRatePct: 93.64,
    slaCompliancePct: 59.6,
    avgWaitTimeHrs: 147.8,
    medianResolutionHrs: 7.64,
    crewAllocation: 72,
    equityIndex: 90.2,
    peakWindow: '9:00 AM – 12:00 PM',
    peakWindowAr: '9:00 صباحاً – 12:00 ظهراً',
    quietestWindow: '3:00 AM – 5:00 AM',
    quietestWindowAr: '3:00 – 5:00 صباحاً',
  },
  bronx: {
    id: 'bronx',
    totalRequests: 726963,
    sharePct: '20.2%',
    closedTickets: 673168,
    openTickets: 53795,
    openBacklogPct: 7.4,
    resolutionRatePct: 92.6,
    slaCompliancePct: 55.8,
    avgWaitTimeHrs: 162.5,
    medianResolutionHrs: 8.72,
    crewAllocation: 56,
    equityIndex: 87.6,
    peakWindow: '8:00 AM – 12:00 PM',
    peakWindowAr: '8:00 صباحاً – 12:00 ظهراً',
    quietestWindow: '3:00 AM – 4:00 AM',
    quietestWindowAr: '3:00 – 4:00 صباحاً',
  },
  staten_island: {
    id: 'staten_island',
    totalRequests: 208732,
    sharePct: '5.8%',
    closedTickets: 199047,
    openTickets: 9685,
    openBacklogPct: 4.6,
    resolutionRatePct: 95.36,
    slaCompliancePct: 66.8,
    avgWaitTimeHrs: 118.1,
    medianResolutionHrs: 6.0,
    crewAllocation: 28,
    equityIndex: 95.2,
    peakWindow: '9:00 AM – 12:00 PM',
    peakWindowAr: '9:00 صباحاً – 12:00 ظهراً',
    quietestWindow: '2:00 AM – 5:00 AM',
    quietestWindowAr: '2:00 – 5:00 صباحاً',
  },
};

export interface CitizenLiveCoreMetrics extends LiveCoreMetrics {
  slaCompliancePct: number;
  openBacklogPct: number;
  medianResolutionHrs: number;
}

export interface CitizenLiveBoroughMetrics extends LiveBoroughMetrics {
  medianResolutionHrs: number;
  openBacklogPct: number;
  sharePct: string;
}

export function buildCitizenLiveMetrics(
  liveMetrics: LiveCoreMetrics
): CitizenLiveCoreMetrics {
  const deltaNew = liveMetrics.newlySubmittedCount;
  const deltaResolved = liveMetrics.liveResolvedCount;
  const totalRequests = CITIZEN_2026_CORE.totalRequests + deltaNew;
  const closedRequests = Math.min(
    totalRequests,
    CITIZEN_2026_CORE.closedRequests + deltaResolved
  );
  const openRequests = Math.max(0, totalRequests - closedRequests);
  const resolutionRatePct =
    deltaNew === 0 && deltaResolved === 0
      ? CITIZEN_2026_CORE.resolutionRatePct
      : Number(((closedRequests / Math.max(1, totalRequests)) * 100).toFixed(2));
  const openBacklogPct =
    deltaNew === 0 && deltaResolved === 0
      ? CITIZEN_2026_CORE.openBacklogPct
      : Number(((openRequests / Math.max(1, totalRequests)) * 100).toFixed(1));

  return {
    ...liveMetrics,
    totalRequests,
    baselineTotalRequests: CITIZEN_2026_CORE.totalRequests,
    resolutionRatePct,
    avgWaitTimeHrs: CITIZEN_2026_CORE.avgResolutionHrs,
    medianResolutionHrs: CITIZEN_2026_CORE.medianResolutionHrs,
    slaCompliancePct: CITIZEN_2026_CORE.slaCompliancePct,
    openBacklogPct,
    closedRequests,
    openRequests,
  };
}

export function buildCitizenLiveBoroughs(
  liveBoroughs: LiveBoroughMetrics[]
): CitizenLiveBoroughMetrics[] {
  return liveBoroughs.map((base) => {
    const stat = CITIZEN_2026_BOROUGHS[base.id];
    const deltaNew = base.newlySubmittedCount || 0;
    const deltaResolved = base.liveResolvedCount || 0;
    const totalRequests = stat.totalRequests + deltaNew;
    const closedCount = Math.min(totalRequests, stat.closedTickets + deltaResolved);
    const openTickets = Math.max(0, totalRequests - closedCount);
    const resolutionRatePct =
      deltaNew === 0 && deltaResolved === 0
        ? stat.resolutionRatePct
        : Number(((closedCount / Math.max(1, totalRequests)) * 100).toFixed(2));
    const openBacklogPct =
      deltaNew === 0 && deltaResolved === 0
        ? stat.openBacklogPct
        : Number(((openTickets / Math.max(1, totalRequests)) * 100).toFixed(1));

    return {
      ...base,
      totalRequests,
      openTickets,
      resolutionRatePct,
      avgWaitTimeHrs: stat.avgWaitTimeHrs,
      avgResolutionHours: stat.medianResolutionHrs,
      medianResolutionHrs: stat.medianResolutionHrs,
      slaCompliancePct: stat.slaCompliancePct,
      crewAllocation: stat.crewAllocation,
      equityIndex: stat.equityIndex,
      openBacklogPct,
      sharePct: stat.sharePct,
    };
  });
}

export function buildCitizenFilteredKpis(
  citizenMetrics: CitizenLiveCoreMetrics,
  citizenBoroughs: CitizenLiveBoroughMetrics[],
  boroughFilter: BoroughId | 'all',
  categoryFilter: IncidentCategory | 'all',
  tickets: CivicTicket[]
): FilteredKpiSnapshot {
  const matchingCriticalActive = tickets.filter((tk) => {
    const bOk = boroughFilter === 'all' || tk.borough === boroughFilter;
    const cOk = categoryFilter === 'all' || tk.category === categoryFilter;
    return bOk && cOk && tk.severity === 'Critical' && tk.status !== 'Resolved';
  }).length;

  if (boroughFilter === 'all' && categoryFilter === 'all') {
    return {
      totalRequests: citizenMetrics.totalRequests,
      resolutionRatePct: citizenMetrics.resolutionRatePct,
      avgWaitTimeHrs: citizenMetrics.avgWaitTimeHrs,
      criticalActiveCount: matchingCriticalActive,
      newlySubmittedCount: citizenMetrics.newlySubmittedCount,
      liveResolvedCount: citizenMetrics.liveResolvedCount,
      openTicketsCount: citizenMetrics.openRequests,
    };
  }

  if (boroughFilter !== 'all' && categoryFilter === 'all') {
    const b =
      citizenBoroughs.find((item) => item.id === boroughFilter) ??
      citizenBoroughs[0];
    return {
      totalRequests: b.totalRequests,
      resolutionRatePct: b.resolutionRatePct,
      avgWaitTimeHrs: b.avgWaitTimeHrs,
      criticalActiveCount: matchingCriticalActive,
      newlySubmittedCount: b.newlySubmittedCount,
      liveResolvedCount: b.liveResolvedCount,
      openTicketsCount: b.openTickets,
    };
  }

  const catBase = CATEGORY_POWERBI_METRICS[categoryFilter as IncidentCategory];
  const citywideCatTotal = Math.round(
    CITIZEN_2026_CORE.totalRequests * catBase.shareOfTotal
  );
  const baseSliceTotal =
    boroughFilter === 'all'
      ? citywideCatTotal
      : Math.round(citywideCatTotal * (catBase.boroughWeights[boroughFilter] ?? 0.2));

  const boroughStat =
    boroughFilter === 'all' ? null : CITIZEN_2026_BOROUGHS[boroughFilter];

  // Scale category resolution rate & wait time proportionally to the 2026 baseline
  const baselineResDelta = CITIZEN_2026_CORE.resolutionRatePct - 96.2;
  const boroughResDelta = boroughStat
    ? boroughStat.resolutionRatePct - CITIZEN_2026_CORE.resolutionRatePct
    : 0;
  const resolutionRatePct = Math.min(
    99.4,
    Math.max(
      78,
      Number(
        (catBase.resolutionRatePct + baselineResDelta + boroughResDelta * 0.65).toFixed(2)
      )
    )
  );

  const waitScale = CITIZEN_2026_CORE.avgResolutionHrs / 178.75;
  const boroughWaitFactor = boroughStat
    ? boroughStat.avgWaitTimeHrs / CITIZEN_2026_CORE.avgResolutionHrs
    : 1;
  const avgWaitTimeHrs = Math.max(
    1.5,
    Number((catBase.avgWaitTimeHrs * waitScale * boroughWaitFactor).toFixed(1))
  );

  const closedCount = Math.round((baseSliceTotal * resolutionRatePct) / 100);
  const openTicketsCount = Math.max(0, baseSliceTotal - closedCount);

  return {
    totalRequests: baseSliceTotal,
    resolutionRatePct,
    avgWaitTimeHrs,
    criticalActiveCount: matchingCriticalActive,
    newlySubmittedCount: 0,
    liveResolvedCount: 0,
    openTicketsCount,
  };
}
