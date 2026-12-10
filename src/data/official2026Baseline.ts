import { BoroughId, CivicTicket, IncidentCategory } from '../types';
import {
  CATEGORY_POWERBI_METRICS,
  PowerBiStatsOverridePayload,
} from './cityPulseData';
import type {
  FilteredKpiSnapshot,
  LiveBoroughMetrics,
  LiveCoreMetrics,
} from '../context/CityDataContext';

export interface Official2026CoreBaseline {
  totalRequests: number;
  shortTotalM: string;
  shortTotalCompact: string;
  slaCompliancePct: number;
  slaTargetPct: number;
  slaShortfallPct: number;
  resolutionRatePct: number;
  openBacklogPct: number;
  avgResolutionHrs: number;
  medianResolutionHrs: number;
  closedRequests: number;
  openRequests: number;
  baselineCrews: number;
  onlineChannelVolume: string;
  onlineChannelSharePct: number;
}

export interface OfficialBorough2026Stat {
  id: BoroughId;
  totalRequests: number;
  shortVolM: string;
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
}

/**
 * Updated 2026 NYC 311 Officials Baseline (Presentation Model)
 * - Total Records: 3,598,826 (3.599M / 3.60M)
 * - SLA Compliance: 60.5% vs 85.0% target (24.5% shortfall)
 * - Closure Rate: 93.86% (3,377,859 closed) | Open Backlog: 6.1% (220,967 open)
 * - Avg Resolution: 140.27 hrs | Median Resolution: 7.32 hrs
 * - Channels: ONLINE 1.80M (50%)
 */
export const OFFICIAL_2026_CORE: Official2026CoreBaseline = {
  totalRequests: 3598826,
  shortTotalM: '3.599M',
  shortTotalCompact: '3.60M',
  slaCompliancePct: 60.5,
  slaTargetPct: 85.0,
  slaShortfallPct: 24.5,
  resolutionRatePct: 93.86,
  openBacklogPct: 6.1,
  avgResolutionHrs: 140.27,
  medianResolutionHrs: 7.32,
  closedRequests: 3377859,
  openRequests: 220967,
  baselineCrews: 320,
  onlineChannelVolume: '1.80M',
  onlineChannelSharePct: 50,
};

/**
 * 2026 Five-Borough Official Breakdown:
 * - Brooklyn: 1,122,834 (1.12M / 31.2%)
 * - Queens: 914,102 (0.91M / 25.4%)
 * - The Bronx: 734,160 (0.73M / 20.4%)
 * - Manhattan: 665,783 (0.67M / 18.5%)
 * - Staten Island: 161,947 (0.16M / 4.5%)
 * Exact Sum = 3,598,826 (100.0%)
 * Weighted averages: Closure 93.86%, Open Backlog 6.1%, SLA 60.5%,
 * Avg Resolution 140.27 hrs, Median 7.32 hrs, Crews 320.
 */
export const OFFICIAL_2026_BOROUGHS: Record<BoroughId, OfficialBorough2026Stat> = {
  manhattan: {
    id: 'manhattan',
    totalRequests: 665783,
    shortVolM: '0.67M',
    sharePct: '18.5%',
    closedTickets: 630497,
    openTickets: 35286,
    openBacklogPct: 5.3,
    resolutionRatePct: 94.7,
    slaCompliancePct: 64.2,
    avgWaitTimeHrs: 118.6,
    medianResolutionHrs: 6.1,
    crewAllocation: 66,
    equityIndex: 94.8,
  },
  brooklyn: {
    id: 'brooklyn',
    totalRequests: 1122834,
    shortVolM: '1.12M',
    sharePct: '31.2%',
    closedTickets: 1056587,
    openTickets: 66247,
    openBacklogPct: 5.9,
    resolutionRatePct: 94.1,
    slaCompliancePct: 61.4,
    avgWaitTimeHrs: 137.8,
    medianResolutionHrs: 7.15,
    crewAllocation: 96,
    equityIndex: 91.4,
  },
  queens: {
    id: 'queens',
    totalRequests: 914102,
    shortVolM: '0.91M',
    sharePct: '25.4%',
    closedTickets: 856057,
    openTickets: 58045,
    openBacklogPct: 6.4,
    resolutionRatePct: 93.65,
    slaCompliancePct: 59.8,
    avgWaitTimeHrs: 145.9,
    medianResolutionHrs: 7.6,
    crewAllocation: 76,
    equityIndex: 90.2,
  },
  bronx: {
    id: 'bronx',
    totalRequests: 734160,
    shortVolM: '0.73M',
    sharePct: '20.4%',
    closedTickets: 679832,
    openTickets: 54328,
    openBacklogPct: 7.4,
    resolutionRatePct: 92.6,
    slaCompliancePct: 55.4,
    avgWaitTimeHrs: 162.4,
    medianResolutionHrs: 8.65,
    crewAllocation: 58,
    equityIndex: 87.6,
  },
  staten_island: {
    id: 'staten_island',
    totalRequests: 161947,
    shortVolM: '0.16M',
    sharePct: '4.5%',
    closedTickets: 154886,
    openTickets: 7061,
    openBacklogPct: 4.4,
    resolutionRatePct: 95.64,
    slaCompliancePct: 66.1,
    avgWaitTimeHrs: 114.4,
    medianResolutionHrs: 5.9,
    crewAllocation: 24,
    equityIndex: 95.2,
  },
};

export const OFFICIAL_2026_SECTORS = [
  {
    id: 'roads_traffic',
    name: 'Roads & Traffic',
    nameAr: 'الطرق والمرور',
    sharePct: 45.2,
    shortVol: '1.63M',
  },
  {
    id: 'housing_buildings',
    name: 'Housing & Buildings',
    nameAr: 'الإسكان والمباني',
    sharePct: 32.8,
    shortVol: '1.18M',
  },
  {
    id: 'public_health_env',
    name: 'Public Health & Environment',
    nameAr: 'الصحة العامة والبيئة',
    sharePct: 13.7,
    shortVol: '0.49M',
  },
  {
    id: 'water_sewer',
    name: 'Water & Sewer',
    nameAr: 'المياه والصرف الصحي',
    sharePct: 8.4,
    shortVol: '0.30M',
  },
] as const;

export const OFFICIAL_2026_AGENCIES = [
  {
    agency: 'NYPD (Police Dept.)',
    agencyAr: 'NYPD — شرطة نيويورك',
    vol: '1.56M',
    merge: '89%',
  },
  {
    agency: 'HPD (Housing Pres.)',
    agencyAr: 'HPD — الإسكان والتطوير',
    vol: '0.75M',
    merge: '91%',
  },
  {
    agency: 'DSNY (Sanitation)',
    agencyAr: 'DSNY — النظافة العامة',
    vol: '0.48M',
    merge: '87%',
  },
  {
    agency: 'DOT (Transportation)',
    agencyAr: 'DOT — النقل والطرق',
    vol: '0.34M',
    merge: '84%',
  },
  {
    agency: 'DEP (Water & Sewer)',
    agencyAr: 'DEP — المياه والصرف والبيئة',
    vol: '0.30M',
    merge: '86%',
  },
] as const;

export const DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE: PowerBiStatsOverridePayload = {
  sourceLabel: 'NYC 311 Power BI Warehouse (2026 Baseline · 3.60M)',
  totalRequests: OFFICIAL_2026_CORE.totalRequests,
  resolutionRatePct: OFFICIAL_2026_CORE.resolutionRatePct,
  avgWaitTimeHrs: OFFICIAL_2026_CORE.avgResolutionHrs,
  closedRequests: OFFICIAL_2026_CORE.closedRequests,
  activeOpenRequests: OFFICIAL_2026_CORE.openRequests,
  boroughs: {
    brooklyn: {
      totalRequests: OFFICIAL_2026_BOROUGHS.brooklyn.totalRequests,
      resolutionRatePct: OFFICIAL_2026_BOROUGHS.brooklyn.resolutionRatePct,
      avgWaitTimeHrs: OFFICIAL_2026_BOROUGHS.brooklyn.avgWaitTimeHrs,
      openTickets: OFFICIAL_2026_BOROUGHS.brooklyn.openTickets,
    },
    queens: {
      totalRequests: OFFICIAL_2026_BOROUGHS.queens.totalRequests,
      resolutionRatePct: OFFICIAL_2026_BOROUGHS.queens.resolutionRatePct,
      avgWaitTimeHrs: OFFICIAL_2026_BOROUGHS.queens.avgWaitTimeHrs,
      openTickets: OFFICIAL_2026_BOROUGHS.queens.openTickets,
    },
    manhattan: {
      totalRequests: OFFICIAL_2026_BOROUGHS.manhattan.totalRequests,
      resolutionRatePct: OFFICIAL_2026_BOROUGHS.manhattan.resolutionRatePct,
      avgWaitTimeHrs: OFFICIAL_2026_BOROUGHS.manhattan.avgWaitTimeHrs,
      openTickets: OFFICIAL_2026_BOROUGHS.manhattan.openTickets,
    },
    bronx: {
      totalRequests: OFFICIAL_2026_BOROUGHS.bronx.totalRequests,
      resolutionRatePct: OFFICIAL_2026_BOROUGHS.bronx.resolutionRatePct,
      avgWaitTimeHrs: OFFICIAL_2026_BOROUGHS.bronx.avgWaitTimeHrs,
      openTickets: OFFICIAL_2026_BOROUGHS.bronx.openTickets,
    },
    staten_island: {
      totalRequests: OFFICIAL_2026_BOROUGHS.staten_island.totalRequests,
      resolutionRatePct: OFFICIAL_2026_BOROUGHS.staten_island.resolutionRatePct,
      avgWaitTimeHrs: OFFICIAL_2026_BOROUGHS.staten_island.avgWaitTimeHrs,
      openTickets: OFFICIAL_2026_BOROUGHS.staten_island.openTickets,
    },
  },
};

export interface OfficialLiveCoreMetrics extends LiveCoreMetrics {
  slaCompliancePct: number;
  openBacklogPct: number;
  medianResolutionHrs: number;
}

export interface OfficialLiveBoroughMetrics extends LiveBoroughMetrics {
  medianResolutionHrs: number;
  openBacklogPct: number;
  sharePct: string;
  shortVolM: string;
}

export function buildOfficialLiveMetrics(
  liveMetrics: LiveCoreMetrics,
  statsOverride?: PowerBiStatsOverridePayload | null
): OfficialLiveCoreMetrics {
  const baseTotal =
    typeof statsOverride?.totalRequests === 'number' &&
    statsOverride.totalRequests > 0
      ? Math.round(statsOverride.totalRequests)
      : OFFICIAL_2026_CORE.totalRequests;
  const baseResPct =
    typeof statsOverride?.resolutionRatePct === 'number' &&
    statsOverride.resolutionRatePct >= 0 &&
    statsOverride.resolutionRatePct <= 100
      ? statsOverride.resolutionRatePct
      : OFFICIAL_2026_CORE.resolutionRatePct;
  const baseAvgWait =
    typeof statsOverride?.avgWaitTimeHrs === 'number' &&
    statsOverride.avgWaitTimeHrs >= 0
      ? statsOverride.avgWaitTimeHrs
      : OFFICIAL_2026_CORE.avgResolutionHrs;
  const baseClosed =
    typeof statsOverride?.closedRequests === 'number' &&
    statsOverride.closedRequests >= 0
      ? Math.round(statsOverride.closedRequests)
      : Math.round((baseTotal * baseResPct) / 100);

  const deltaNew = liveMetrics.newlySubmittedCount;
  const deltaResolved = liveMetrics.liveResolvedCount;
  const totalRequests = baseTotal + deltaNew;
  const closedRequests = Math.min(totalRequests, baseClosed + deltaResolved);
  const openRequests = Math.max(0, totalRequests - closedRequests);
  const resolutionRatePct =
    deltaNew === 0 && deltaResolved === 0
      ? baseResPct
      : Number(((closedRequests / Math.max(1, totalRequests)) * 100).toFixed(2));
  const openBacklogPct =
    deltaNew === 0 && deltaResolved === 0 && !statsOverride
      ? OFFICIAL_2026_CORE.openBacklogPct
      : Number(((openRequests / Math.max(1, totalRequests)) * 100).toFixed(1));

  return {
    ...liveMetrics,
    totalRequests,
    baselineTotalRequests: baseTotal,
    resolutionRatePct,
    avgWaitTimeHrs: baseAvgWait,
    medianResolutionHrs: OFFICIAL_2026_CORE.medianResolutionHrs,
    slaCompliancePct: OFFICIAL_2026_CORE.slaCompliancePct,
    openBacklogPct,
    closedRequests,
    openRequests,
  };
}

export function buildOfficialLiveBoroughs(
  liveBoroughs: LiveBoroughMetrics[],
  statsOverride?: PowerBiStatsOverridePayload | null
): OfficialLiveBoroughMetrics[] {
  return liveBoroughs.map((base) => {
    const stat = OFFICIAL_2026_BOROUGHS[base.id];
    const ov = statsOverride?.boroughs?.[base.id];
    const baseTotal =
      typeof ov?.totalRequests === 'number' && ov.totalRequests >= 0
        ? Math.round(ov.totalRequests)
        : stat.totalRequests;
    const baseResPct =
      typeof ov?.resolutionRatePct === 'number' &&
      ov.resolutionRatePct >= 0 &&
      ov.resolutionRatePct <= 100
        ? ov.resolutionRatePct
        : stat.resolutionRatePct;
    const baseAvgWait =
      typeof ov?.avgWaitTimeHrs === 'number' && ov.avgWaitTimeHrs >= 0
        ? ov.avgWaitTimeHrs
        : stat.avgWaitTimeHrs;

    const deltaNew = base.newlySubmittedCount || 0;
    const deltaResolved = base.liveResolvedCount || 0;
    const totalRequests = baseTotal + deltaNew;
    const baseClosed =
      typeof ov?.openTickets === 'number' && ov.openTickets >= 0
        ? Math.max(0, baseTotal - Math.round(ov.openTickets))
        : Math.round((baseTotal * baseResPct) / 100);
    const closedCount = Math.min(totalRequests, baseClosed + deltaResolved);
    const openTickets = Math.max(0, totalRequests - closedCount);
    const resolutionRatePct =
      deltaNew === 0 && deltaResolved === 0
        ? baseResPct
        : Number(((closedCount / Math.max(1, totalRequests)) * 100).toFixed(2));
    const openBacklogPct =
      deltaNew === 0 && deltaResolved === 0 && !ov
        ? stat.openBacklogPct
        : Number(((openTickets / Math.max(1, totalRequests)) * 100).toFixed(1));

    return {
      ...base,
      totalRequests,
      openTickets,
      resolutionRatePct,
      avgWaitTimeHrs: baseAvgWait,
      avgResolutionHours: baseAvgWait,
      medianResolutionHrs: stat.medianResolutionHrs,
      slaCompliancePct: stat.slaCompliancePct,
      crewAllocation: stat.crewAllocation,
      equityIndex: stat.equityIndex,
      openBacklogPct,
      sharePct: stat.sharePct,
      shortVolM: stat.shortVolM,
    };
  });
}

export function buildOfficialFilteredKpis(
  officialMetrics: OfficialLiveCoreMetrics,
  officialBoroughs: OfficialLiveBoroughMetrics[],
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
      totalRequests: officialMetrics.totalRequests,
      resolutionRatePct: officialMetrics.resolutionRatePct,
      avgWaitTimeHrs: officialMetrics.avgWaitTimeHrs,
      criticalActiveCount: matchingCriticalActive,
      newlySubmittedCount: officialMetrics.newlySubmittedCount,
      liveResolvedCount: officialMetrics.liveResolvedCount,
      openTicketsCount: officialMetrics.openRequests,
    };
  }

  if (boroughFilter !== 'all' && categoryFilter === 'all') {
    const b =
      officialBoroughs.find((item) => item.id === boroughFilter) ??
      officialBoroughs[0];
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
    officialMetrics.baselineTotalRequests * catBase.shareOfTotal
  );
  const baseSliceTotal =
    boroughFilter === 'all'
      ? citywideCatTotal
      : Math.round(citywideCatTotal * (catBase.boroughWeights[boroughFilter] ?? 0.2));

  const boroughStat =
    boroughFilter === 'all' ? null : OFFICIAL_2026_BOROUGHS[boroughFilter];

  const baselineResDelta = OFFICIAL_2026_CORE.resolutionRatePct - 96.2;
  const boroughResDelta = boroughStat
    ? boroughStat.resolutionRatePct - OFFICIAL_2026_CORE.resolutionRatePct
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

  const waitScale = OFFICIAL_2026_CORE.avgResolutionHrs / 178.75;
  const boroughWaitFactor = boroughStat
    ? boroughStat.avgWaitTimeHrs / OFFICIAL_2026_CORE.avgResolutionHrs
    : 1;
  const avgWaitTimeHrs = Math.max(
    1.5,
    Number((catBase.avgWaitTimeHrs * waitScale * boroughWaitFactor).toFixed(2))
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
