import { BoroughId, CivicTicket, DispatchInboxMessage, IncidentCategory } from '../types';

export interface HistoricalEtaPrediction {
  etaHours: number;
  etaLabel: string;
  agencyShort: string;
  agencyFull: string;
  boroughName: string;
  boroughNameAr: string;
  sampleBasis: string;
}

interface AgencyDirectoryEntry {
  short: string;
  full: string;
  baseHours: number;
}

export const AGENCY_PREDICTOR_DIRECTORY: Record<IncidentCategory, AgencyDirectoryEntry> = {
  electrical_wire: {
    short: 'ConEd / FDNY',
    full: 'FDNY & ConEdison Emergency Electrical Ops',
    baseHours: 3,
  },
  fire_smoke: {
    short: 'FDNY',
    full: 'FDNY (Fire Dept. of New York)',
    baseHours: 2,
  },
  gas_leak: {
    short: 'FDNY / ConEd',
    full: 'FDNY & ConEdison Gas Emergency Unit',
    baseHours: 2,
  },
  flooded_manhole: {
    short: 'DEP',
    full: 'DEP (Dept. of Environmental Protection)',
    baseHours: 6,
  },
  housing_heat: {
    short: 'HPD',
    full: 'HPD (Housing Preservation & Development)',
    baseHours: 18,
  },
  street_infrastructure: {
    short: 'DOT',
    full: 'DOT (Dept. of Transportation)',
    baseHours: 28,
  },
  illegal_parking: {
    short: 'NYPD',
    full: 'NYPD (New York City Police Dept.)',
    baseHours: 5,
  },
  noise_complaint: {
    short: 'NYPD / DEP',
    full: 'NYPD & DEP Acoustic Enforcement',
    baseHours: 6,
  },
  sanitation: {
    short: 'DSNY',
    full: 'DSNY (Dept. of Sanitation)',
    baseHours: 24,
  },
  park_hazards: {
    short: 'DPR',
    full: 'DPR (Dept. of Parks & Recreation)',
    baseHours: 16,
  },
  taxi_tlc: {
    short: 'TLC',
    full: 'TLC (Taxi & Limousine Commission)',
    baseHours: 36,
  },
};

const BOROUGH_ETA_MULTIPLIERS: Record<
  BoroughId,
  { factor: number; name: string; nameAr: string }
> = {
  manhattan: { factor: 0.85, name: 'Manhattan', nameAr: 'مانهاتن' },
  brooklyn: { factor: 1.0, name: 'Brooklyn', nameAr: 'بروكلين' },
  queens: { factor: 1.08, name: 'Queens', nameAr: 'كوينز' },
  bronx: { factor: 1.15, name: 'The Bronx', nameAr: 'برونكس' },
  staten_island: { factor: 0.94, name: 'Staten Island', nameAr: 'جزيرة ستاتن' },
};

export function predictHistoricalResolution(
  category: IncidentCategory,
  borough: BoroughId
): HistoricalEtaPrediction {
  const entry = AGENCY_PREDICTOR_DIRECTORY[category];
  const bMeta = BOROUGH_ETA_MULTIPLIERS[borough];
  const etaHours = Math.max(1, Math.abs(Math.round(entry.baseHours * bMeta.factor)));

  return {
    etaHours,
    etaLabel: `Est. ${etaHours} ${etaHours === 1 ? 'hour' : 'hours'}`,
    agencyShort: entry.short,
    agencyFull: entry.full,
    boroughName: bMeta.name,
    boroughNameAr: bMeta.nameAr,
    sampleBasis: `based on ${bMeta.name} historical average`,
  };
}

export function generateDispatchCode(existingCodes?: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `#CP-2026-${num}`;
    if (!existingCodes || !existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `#CP-2026-${String(Date.now()).slice(-4)}`;
}

/**
 * Checks whether a ticket falls within the last 24 hours.
 * Seeded active demo tickets (without createdAtMs) are treated as active recent reports
 * so duplicate prevention demos work reliably on any date.
 */
export function isTicketWithinLast24Hours(ticket: CivicTicket): boolean {
  if (typeof ticket.createdAtMs === 'number') {
    return Date.now() - ticket.createdAtMs <= 24 * 60 * 60 * 1000;
  }
  return ticket.status !== 'Resolved';
}

export const INITIAL_DISPATCH_INBOX: DispatchInboxMessage[] = [
  {
    id: 'disp-init-1',
    dispatchCode: '#CP-2026-8412',
    ticketId: 'NYC-311-2026-88412',
    title: 'Downed Electrical Wire Near Wet Curb Puddle',
    category: 'electrical_wire',
    borough: 'queens',
    address: '37-18 Junction Blvd & Roosevelt Ave, Queens, NY',
    lat: 40.7495,
    lng: -73.8695,
    severity: 'Critical',
    agency: 'ConEd / FDNY',
    agencyFull: 'FDNY & ConEdison Emergency Electrical Ops',
    predictedEtaHours: 3,
    actionType: 'community_escalation',
    confirmations: 7,
    timestamp: 'Just now · Live 311 Feed',
    status: 'unread',
  },
  {
    id: 'disp-init-2',
    dispatchCode: '#CP-2026-8395',
    ticketId: 'NYC-311-2026-88395',
    title: 'Multi-Unit Heating & Boiler Outage (42°F Indoor)',
    category: 'housing_heat',
    borough: 'bronx',
    address: '890 Grand Concourse & E 161st St, Bronx, NY',
    lat: 40.8266,
    lng: -73.9225,
    severity: 'High',
    agency: 'HPD',
    agencyFull: 'HPD (Housing Preservation & Development)',
    predictedEtaHours: 21,
    actionType: 'new_report',
    confirmations: 11,
    timestamp: '22 mins ago · Live 311 Feed',
    status: 'acknowledged',
    acknowledgedAt: '14 mins ago',
  },
];

export const CORONA_SPARKING_WIRE_HAZARD: CivicTicket = {
  id: 'NYC-311-2026-88499',
  title: 'Sparking utility wire',
  category: 'electrical_wire',
  complaintType: 'Electrical / Downed Wire',
  serviceSector: 'Emergency & Safety',
  borough: 'queens',
  address: '37-18 Junction Blvd & 38th Ave, Corona, Queens, NY 11368',
  lat: 40.7516,
  lng: -73.8624,
  severity: 'Critical',
  status: 'Dispatched',
  confirmations: 8,
  createdAt: 'Just now · Live 311 Feed',
  agency: 'ConEd / FDNY',
  description:
    'Live utility line sparking near wet sidewalk and bus stop at Junction Blvd in Corona, Queens.',
  zipCode: '11368',
};

export const NYC_DEMO_LOCATIONS: Array<{
  id: string;
  borough: BoroughId;
  address: string;
  zipCode: string;
  labelEn: string;
  labelAr: string;
}> = [
  {
    id: 'corona-queens',
    borough: 'queens',
    address: '37-18 Junction Blvd, Corona',
    zipCode: '11368',
    labelEn: '37-18 Junction Blvd, Corona (Queens 11368)',
    labelAr: '37-18 Junction Blvd، كورونا (كوينز 11368)',
  },
  {
    id: 'concourse-bronx',
    borough: 'bronx',
    address: '880 Grand Concourse, Bronx',
    zipCode: '10451',
    labelEn: '880 Grand Concourse, Bronx (10451)',
    labelAr: '880 Grand Concourse، برونكس (10451)',
  },
];

const NYC_ZIP_COORDS: Record<string, { lat: number; lng: number; borough: BoroughId }> = {
  '10001': { lat: 40.7506, lng: -73.9972, borough: 'manhattan' },
  '10003': { lat: 40.7317, lng: -73.9892, borough: 'manhattan' },
  '10019': { lat: 40.7654, lng: -73.9855, borough: 'manhattan' },
  '10025': { lat: 40.7982, lng: -73.9665, borough: 'manhattan' },
  '10027': { lat: 40.8116, lng: -73.955, borough: 'manhattan' },
  '11201': { lat: 40.6933, lng: -73.9895, borough: 'brooklyn' },
  '11215': { lat: 40.6725, lng: -73.9845, borough: 'brooklyn' },
  '11216': { lat: 40.6808, lng: -73.9496, borough: 'brooklyn' },
  '11217': { lat: 40.6782, lng: -73.9728, borough: 'brooklyn' },
  '11226': { lat: 40.6465, lng: -73.9571, borough: 'brooklyn' },
  '11101': { lat: 40.7447, lng: -73.9387, borough: 'queens' },
  '11354': { lat: 40.7681, lng: -73.8273, borough: 'queens' },
  '11355': { lat: 40.7579, lng: -73.8295, borough: 'queens' },
  // 11368 (Corona / 37-18 Junction Blvd) resolves ~142m from Sparking utility wire (40.7516, -73.8624)
  '11368': { lat: 40.75265, lng: -73.86145, borough: 'queens' },
  '11372': { lat: 40.7513, lng: -73.8831, borough: 'queens' },
  '11373': { lat: 40.7495, lng: -73.8698, borough: 'queens' },
  // 10451 (880 Grand Concourse, Bronx) resolves ~130m from active Bronx Grand Concourse alert (40.8266, -73.9225)
  '10451': { lat: 40.8256, lng: -73.9233, borough: 'bronx' },
  '10458': { lat: 40.8568, lng: -73.8878, borough: 'bronx' },
  '10467': { lat: 40.8732, lng: -73.8712, borough: 'bronx' },
  '10301': { lat: 40.6382, lng: -74.0764, borough: 'staten_island' },
  '10310': { lat: 40.6184, lng: -74.1132, borough: 'staten_island' },
  '10314': { lat: 40.5991, lng: -74.1653, borough: 'staten_island' },
};

const BOROUGH_CENTROIDS: Record<BoroughId, { lat: number; lng: number }> = {
  manhattan: { lat: 40.758, lng: -73.9855 },
  brooklyn: { lat: 40.6782, lng: -73.9442 },
  queens: { lat: 40.75265, lng: -73.86145 },
  bronx: { lat: 40.8256, lng: -73.9233 },
  staten_island: { lat: 40.6382, lng: -74.0764 },
};

/** Validates that a ZIP code is strictly 5 numeric digits (e.g., 11368). */
export function isValidFiveDigitZip(zip: string): boolean {
  return /^\d{5}$/.test(zip.trim());
}

/** Infers the matching NYC Borough from a 5-digit NYC ZIP code or known street/neighborhood keyword. */
export function inferBoroughFromNycAddress(
  address: string,
  zipCode?: string
): BoroughId | null {
  const cleanZip = (zipCode || '').trim();
  if (/^\d{5}$/.test(cleanZip)) {
    if (NYC_ZIP_COORDS[cleanZip]) return NYC_ZIP_COORDS[cleanZip].borough;
    const prefix3 = cleanZip.slice(0, 3);
    if (prefix3 === '100' || prefix3 === '101' || prefix3 === '102') return 'manhattan';
    if (prefix3 === '103') return 'staten_island';
    if (prefix3 === '104') return 'bronx';
    if (prefix3 === '112') return 'brooklyn';
    if (prefix3 === '111' || prefix3 === '113' || prefix3 === '114' || prefix3 === '116') {
      return 'queens';
    }
  }

  const lower = address.toLowerCase();
  if (lower.includes('bronx') || lower.includes('grand concourse') || lower.includes('arthur ave')) {
    return 'bronx';
  }
  if (
    lower.includes('queens') ||
    lower.includes('corona') ||
    lower.includes('junction blvd') ||
    lower.includes('flushing') ||
    lower.includes('astoria')
  ) {
    return 'queens';
  }
  if (lower.includes('brooklyn') || lower.includes('flatbush') || lower.includes('bed-stuy')) {
    return 'brooklyn';
  }
  if (lower.includes('staten island') || lower.includes('victory blvd') || lower.includes('st. george')) {
    return 'staten_island';
  }
  if (lower.includes('manhattan') || lower.includes('harlem') || lower.includes('midtown')) {
    return 'manhattan';
  }
  return null;
}

/**
 * Resolves a Citizen's saved NYC Borough + Street Address / ZIP Code into accurate NYC coordinates
 * with instant deterministic fallback so the 200m Safety Radar works reliably offline & during demos.
 */
export function resolveNycHomeCoordinates(
  borough: BoroughId,
  address: string,
  zipCode?: string
): { lat: number; lng: number } {
  const lower = address.toLowerCase();
  const cleanZip =
    (zipCode || '').match(/\b\d{5}\b/)?.[0] || address.match(/\b\d{5}\b/)?.[0];

  // Priority match for Corona, Queens demo address (37-18 Junction Blvd / 11368) -> ~142m from Sparking utility wire (40.7516, -73.8624)
  if (
    cleanZip === '11368' ||
    (borough === 'queens' && (lower.includes('37-18 junction') || lower.includes('corona')))
  ) {
    return { lat: 40.75265, lng: -73.86145 };
  }

  // Priority match for Bronx demo address (880 Grand Concourse / 10451) -> ~130m from active Bronx alert
  if (
    cleanZip === '10451' ||
    lower.includes('880 grand concourse') ||
    lower.includes('grand concourse')
  ) {
    return { lat: 40.8256, lng: -73.9233 };
  }

  if (cleanZip && NYC_ZIP_COORDS[cleanZip]) {
    return { lat: NYC_ZIP_COORDS[cleanZip].lat, lng: NYC_ZIP_COORDS[cleanZip].lng };
  }

  if (lower.includes('junction') || lower.includes('roosevelt')) {
    return { lat: 40.75265, lng: -73.86145 };
  }
  if (lower.includes('flatbush')) {
    return { lat: 40.6781, lng: -73.9725 };
  }
  if (lower.includes('14th st') || lower.includes('2nd ave')) {
    return { lat: 40.7325, lng: -73.9856 };
  }
  if (lower.includes('125th') || lower.includes('amsterdam')) {
    return { lat: 40.8134, lng: -73.956 };
  }
  if (lower.includes('main st') || lower.includes('flushing')) {
    return { lat: 40.758, lng: -73.8297 };
  }
  if (lower.includes('arthur ave')) {
    return { lat: 40.8566, lng: -73.8877 };
  }
  if (lower.includes('victory blvd') || lower.includes('bay st')) {
    return { lat: 40.6381, lng: -74.0762 };
  }

  const base = BOROUGH_CENTROIDS[borough] ?? BOROUGH_CENTROIDS.queens;
  // Deterministic tiny street hash offset (~120m max) so distinct addresses resolve cleanly
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) % 1000;
  }
  const latOffset = ((hash % 21) - 10) * 0.00012;
  const lngOffset = (((hash >> 3) % 21) - 10) * 0.00012;
  return {
    lat: Number((base.lat + latOffset).toFixed(6)),
    lng: Number((base.lng + lngOffset).toFixed(6)),
  };
}


