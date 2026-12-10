import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  BoroughId,
  BoroughMetrics,
  CitizenLocationProfile,
  CivicTicket,
  ContactAccessAuditEntry,
  DispatchInboxMessage,
  IncidentCategory,
  RadarLocationStatus,
} from '../types';
import {
  CORONA_SPARKING_WIRE_HAZARD,
  generateDispatchCode,
  INITIAL_DISPATCH_INBOX,
  predictHistoricalResolution,
  resolveNycHomeCoordinates,
} from '../data/civicFeaturesData';
import {
  BOROUGH_DATA,
  CATEGORY_META,
  haversineMeters,
  INITIAL_TICKETS,
} from '../data/nycData';
import {
  BOROUGH_POWERBI_BASELINE,
  CATEGORY_POWERBI_METRICS,
  CATEGORY_TO_SECTOR_DEFAULTS,
  CORE_POWERBI_METRICS,
  generateCityPulseTicketId,
  GOOGLE_SHEET_WEBHOOK_URL,
  normalizeBoroughToEnglish,
  PEAK_HOURS_ANALYTICS,
  PeakHoursAnalytics,
  PowerBiStatsOverridePayload,
  ServiceSector,
  SheetSyncResult,
  syncComplaintToGoogleSheet,
  TICKET_STATUS_BASELINE,
  TicketStatusStat,
  TOP_ISSUE_CATEGORIES,
  TopIssueCategoryStat,
} from '../data/cityPulseData';
import { normalizeReportTextToEnglish } from '../utils/normalizeReportText';

const TICKETS_STORAGE_KEY = 'citypulse_tickets_v2';
const DISPATCH_INBOX_STORAGE_KEY = 'citypulse_dispatch_inbox_v1';
const CITIZEN_LOCATION_STORAGE_KEY = 'citypulse_citizen_location_v1';
const ALERT_SOUND_MUTED_STORAGE_KEY = 'citypulse_alert_sound_muted_v1';
const READ_NOTIFICATIONS_STORAGE_KEY = 'citypulse_read_notifs_v1';
const PRIVACY_AUDIT_STORAGE_KEY = 'citypulse_privacy_audit_v1';
const POWERBI_STATS_OVERRIDE_STORAGE_KEY = 'citypulse_pbi_stats_override_v1';
const VERIFIED_ACTIVE_CITIZENS_BASELINE = 14820;

const MASKED_DEMO_CONTACTS: Array<{
  aliasCode: string;
  trustTier: 'verified_citizen' | 'trusted_steward';
  fullName: string;
  phone: string;
  email: string;
}> = [
  {
    aliasCode: 'CP-8492',
    trustTier: 'trusted_steward',
    fullName: 'Elena Vance-Ortiz',
    phone: '(718) 555-0148',
    email: 'elena.vo@queens-civic.example',
  },
  {
    aliasCode: 'CP-4107',
    trustTier: 'verified_citizen',
    fullName: 'Marcus Chen',
    phone: '(212) 555-0192',
    email: 'm.chen@nyc-resident.example',
  },
  {
    aliasCode: 'CP-6315',
    trustTier: 'trusted_steward',
    fullName: 'Amira Hassan',
    phone: '(718) 555-0174',
    email: 'amira.h@brooklyn-watch.example',
  },
  {
    aliasCode: 'CP-2954',
    trustTier: 'verified_citizen',
    fullName: 'David Morales',
    phone: '(347) 555-0163',
    email: 'd.morales@bronx-civic.example',
  },
  {
    aliasCode: 'CP-7781',
    trustTier: 'verified_citizen',
    fullName: 'Priya Subramanian',
    phone: '(917) 555-0129',
    email: 'priya.s@staten-resident.example',
  },
];

function hashTicketSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

function hydrateTicketPrivacy(ticket: CivicTicket, index: number): CivicTicket {
  if (ticket.reporterAlias) {
    return ticket.isAnonymous
      ? { ...ticket, reporterContact: undefined, reporterTrustTier: 'anonymous_shield' }
      : ticket;
  }
  const seed = hashTicketSeed(ticket.id);
  // Make ~1 in 4 seeded tickets an Anonymous Reporter to showcase both masked states
  const shouldBeAnon = !ticket.isUserSubmitted && (index === 2 || seed % 4 === 3);
  if (shouldBeAnon) {
    return {
      ...ticket,
      isAnonymous: true,
      reporterAlias: 'Anonymous Reporter',
      reporterTrustTier: 'anonymous_shield',
      reporterContact: undefined,
    };
  }
  const profile = MASKED_DEMO_CONTACTS[seed % MASKED_DEMO_CONTACTS.length];
  return {
    ...ticket,
    isAnonymous: false,
    reporterAlias: `Verified Citizen #${profile.aliasCode}`,
    reporterTrustTier: profile.trustTier,
    reporterContact: {
      fullName: profile.fullName,
      phone: profile.phone,
      email: profile.email,
    },
  };
}

function generateVerifiedCitizenAlias(seedStr: string): string {
  const num = 1000 + (hashTicketSeed(seedStr) % 8999);
  return `Verified Citizen #CP-${num}`;
}

const INITIAL_TICKET_IDS = new Set([
  CORONA_SPARKING_WIRE_HAZARD.id,
  ...INITIAL_TICKETS.map((t) => t.id),
]);

const DEFAULT_CITIZEN_LOCATION: CitizenLocationProfile = {
  homeBorough: 'queens',
  homeAddress: '',
  homeZipCode: '',
  homeLat: 40.75265,
  homeLng: -73.86145,
  homeConfigured: false,
  gpsEnabled: false,
  gpsPermission: 'prompt',
  liveLat: null,
  liveLng: null,
  liveUpdatedAt: null,
  setupPromptDismissed: false,
};

export interface LiveCoreMetrics {
  totalRequests: number;
  baselineTotalRequests: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  closedRequests: number;
  openRequests: number;
  newlySubmittedCount: number;
  liveResolvedCount: number;
  activeCriticalCount: number;
}

export interface LiveBoroughMetrics extends BoroughMetrics {
  totalRequests: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  newlySubmittedCount: number;
  liveResolvedCount: number;
}

export interface FilteredKpiSnapshot {
  totalRequests: number;
  resolutionRatePct: number;
  avgWaitTimeHrs: number;
  criticalActiveCount: number;
  newlySubmittedCount: number;
  liveResolvedCount: number;
  openTicketsCount: number;
}

export interface SubmitComplaintInput {
  title: string;
  category: IncidentCategory;
  complaintType?: string;
  serviceSector?: ServiceSector;
  borough: BoroughId;
  address: string;
  lat: number;
  lng: number;
  severity: 'Critical' | 'High' | 'Moderate';
  description: string;
  evidencePreviewUrl?: string;
  evidenceFileName?: string;
  landmark?: string;
  zipCode?: string;
  locationVerificationSource?: 'live_gps' | 'map_pin' | 'saved_home' | 'preset';
  isAnonymous?: boolean;
  reporterContact?: {
    fullName: string;
    phone: string;
    email: string;
  };
}

export interface SubmitComplaintOutcome {
  ticket: CivicTicket;
  syncResult: SheetSyncResult;
  dispatchMessage: DispatchInboxMessage;
}

export interface EscalateTicketOutcome {
  ticket: CivicTicket;
  dispatchMessage: DispatchInboxMessage;
}

export interface LiveGpsResult {
  ok: boolean;
  status: RadarLocationStatus;
  fallbackToHome: boolean;
  message: string;
}

export interface ActiveProximityHazard {
  ticket: CivicTicket;
  distanceM: number;
}

export interface CityNotificationItem {
  id: string;
  kind: 'safety_alert' | 'dispatch_confirmation';
  ticketId: string;
  title: string;
  subtitle: string;
  timestamp: string;
  distanceM?: number;
  dispatchCode?: string;
  agency?: string;
  confirmations?: number;
  actionType?: DispatchInboxMessage['actionType'];
  ticket?: CivicTicket;
  read: boolean;
}

interface CityDataContextValue {
  tickets: CivicTicket[];
  userSubmittedTickets: CivicTicket[];
  latestSubmittedTicket: CivicTicket | null;
  metrics: LiveCoreMetrics;
  boroughs: LiveBoroughMetrics[];
  topIssues: TopIssueCategoryStat[];
  ticketStatuses: TicketStatusStat[];
  peakHours: PeakHoursAnalytics;
  webhookConfigured: boolean;
  dispatchInbox: DispatchInboxMessage[];
  unreadDispatchCount: number;
  simulatedHazardActive: boolean;
  setSimulatedHazardActive: (active: boolean) => void;
  userRadarCoords: { lat: number; lng: number; label?: string } | null;
  setUserRadarCoords: (coords: { lat: number; lng: number; label?: string } | null) => void;
  focusedHazardTicketId: string | null;
  setFocusedHazardTicketId: (ticketId: string | null) => void;
  citizenLocation: CitizenLocationProfile;
  radarLocationStatus: RadarLocationStatus;
  activeProximityHazard: ActiveProximityHazard | null;
  soundMuted: boolean;
  toggleSoundMuted: () => void;
  notifications: CityNotificationItem[];
  unreadNotificationCount: number;
  markAllNotificationsRead: () => void;
  saveHomeLocation: (payload: {
    borough: BoroughId;
    address: string;
    zipCode?: string;
    lat?: number;
    lng?: number;
  }) => void;
  enableLiveGpsRadar: () => Promise<LiveGpsResult>;
  disableLiveGpsRadar: () => void;
  dismissLocationSetupPrompt: () => void;
  submitComplaint: (
    input: SubmitComplaintInput,
    options?: { skipWebhook?: boolean }
  ) => Promise<SubmitComplaintOutcome>;
  mergeTicket: (
    ticketId: string,
    normalizedText?: { title?: string; description?: string }
  ) => DispatchInboxMessage | null;
  updateTicketStatus: (ticketId: string, status: CivicTicket['status']) => void;
  assignTicketAgency: (ticketId: string, agency: string) => void;
  mergeDuplicateTickets: (primaryId: string, duplicateId: string) => boolean;
  acknowledgeDispatch: (dispatchId: string) => void;
  contactAccessLogs: ContactAccessAuditEntry[];
  verifiedActiveCitizensCount: number;
  requestReporterUnmask: (payload: {
    ticketId: string;
    officialName: string;
    agency: string;
    reason: string;
  }) => ContactAccessAuditEntry | null;
  statsOverride: PowerBiStatsOverridePayload | null;
  statsLastSyncedAt: string | null;
  importPowerBiStatsJson: (rawJson: string) => { ok: boolean; message: string };
  resetPowerBiStats: () => void;
  getFilteredKpis: (
    boroughFilter: BoroughId | 'all',
    categoryFilter: IncidentCategory | 'all'
  ) => FilteredKpiSnapshot;
  buildLiveAiSnapshot: () => string;
}

const CityDataContext = createContext<CityDataContextValue | null>(null);

function loadStoredCitizenLocation(): CitizenLocationProfile {
  try {
    const raw = localStorage.getItem(CITIZEN_LOCATION_STORAGE_KEY);
    if (!raw) return DEFAULT_CITIZEN_LOCATION;
    const parsed = JSON.parse(raw) as Partial<CitizenLocationProfile>;
    return { ...DEFAULT_CITIZEN_LOCATION, ...parsed };
  } catch {
    return DEFAULT_CITIZEN_LOCATION;
  }
}

function isGibberishOrTestRecord(
  title?: string,
  description?: string,
  address?: string
): boolean {
  const combined = `${title || ''} ${description || ''} ${address || ''}`.trim();
  if (!combined) return true;
  if (
    /sparku{2,}/i.test(combined) ||
    /حريق\s*ضخم\s*بالهرم/i.test(combined) ||
    /بالهرم/.test(combined) ||
    /(.)\1{5,}/.test(combined)
  ) {
    return true;
  }
  const cleanTitle = (title || '').trim();
  if (/^(test|asdf|qwerty|testing|aaa+|xxx+|12345+)$/i.test(cleanTitle)) {
    return true;
  }
  return false;
}

function loadStoredDispatchInbox(): DispatchInboxMessage[] {
  try {
    const raw = localStorage.getItem(DISPATCH_INBOX_STORAGE_KEY);
    if (!raw) return INITIAL_DISPATCH_INBOX;
    const parsed = JSON.parse(raw) as DispatchInboxMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_DISPATCH_INBOX;
    const seenTickets = new Set<string>();
    const cleaned = parsed.filter((msg) => {
      if (isGibberishOrTestRecord(msg.title, undefined, msg.address)) return false;
      if (seenTickets.has(msg.ticketId)) return false;
      seenTickets.add(msg.ticketId);
      return true;
    });
    return cleaned.length > 0 ? cleaned : INITIAL_DISPATCH_INBOX;
  } catch {
    return INITIAL_DISPATCH_INBOX;
  }
}

function ensureCoronaWireHazard(list: CivicTicket[]): CivicTicket[] {
  if (list.some((tk) => tk.id === CORONA_SPARKING_WIRE_HAZARD.id)) {
    return list;
  }
  return [CORONA_SPARKING_WIRE_HAZARD, ...list];
}

function loadStoredTickets(): CivicTicket[] {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) {
      return ensureCoronaWireHazard(INITIAL_TICKETS).map(hydrateTicketPrivacy);
    }
    const parsed = JSON.parse(raw) as CivicTicket[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return ensureCoronaWireHazard(INITIAL_TICKETS).map(hydrateTicketPrivacy);
    }
    const cleaned = parsed.filter(
      (tk) => !isGibberishOrTestRecord(tk.title, tk.description, tk.address)
    );
    const base = cleaned.length > 0 ? cleaned : INITIAL_TICKETS;
    return ensureCoronaWireHazard(base).map(hydrateTicketPrivacy);
  } catch {
    return ensureCoronaWireHazard(INITIAL_TICKETS).map(hydrateTicketPrivacy);
  }
}

function loadStoredPrivacyAuditLogs(): ContactAccessAuditEntry[] {
  try {
    const raw = localStorage.getItem(PRIVACY_AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ContactAccessAuditEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CityDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [tickets, setTickets] = useState<CivicTicket[]>(() =>
    loadStoredTickets()
  );
  const [dispatchInbox, setDispatchInbox] = useState<DispatchInboxMessage[]>(() =>
    loadStoredDispatchInbox()
  );
  const [citizenLocation, setCitizenLocation] = useState<CitizenLocationProfile>(() =>
    loadStoredCitizenLocation()
  );
  const [simulatedHazardActive, setSimulatedHazardActive] = useState<boolean>(false);
  const [userRadarCoords, setUserRadarCoords] = useState<{
    lat: number;
    lng: number;
    label?: string;
  } | null>(null);
  const [focusedHazardTicketId, setFocusedHazardTicketId] = useState<string | null>(
    null
  );
  const [soundMuted, setSoundMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ALERT_SOUND_MUTED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(READ_NOTIFICATIONS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [contactAccessLogs, setContactAccessLogs] = useState<
    ContactAccessAuditEntry[]
  >(() => loadStoredPrivacyAuditLogs());
  const [statsOverrideState, setStatsOverrideState] = useState<{
    payload: PowerBiStatsOverridePayload | null;
    syncedAt: string | null;
  }>(() => {
    try {
      const raw = localStorage.getItem(POWERBI_STATS_OVERRIDE_STORAGE_KEY);
      if (!raw) return { payload: null, syncedAt: null };
      const parsed = JSON.parse(raw) as {
        payload?: PowerBiStatsOverridePayload | null;
        syncedAt?: string | null;
      };
      // Drop legacy 1,230,119 / 928,384 cached baselines so unified 2026 (3,598,826) Verified Records applies cleanly
      if (
        parsed.payload?.totalRequests === 1230119 ||
        parsed.payload?.totalRequests === 928384 ||
        (typeof parsed.payload?.totalRequests === 'number' &&
          parsed.payload.totalRequests < 1500000)
      ) {
        try {
          localStorage.removeItem(POWERBI_STATS_OVERRIDE_STORAGE_KEY);
        } catch {
          // ignore
        }
        return { payload: null, syncedAt: null };
      }
      return {
        payload: parsed.payload ?? null,
        syncedAt: parsed.syncedAt ?? null,
      };
    } catch {
      return { payload: null, syncedAt: null };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        POWERBI_STATS_OVERRIDE_STORAGE_KEY,
        JSON.stringify(statsOverrideState)
      );
    } catch {
      // ignore
    }
  }, [statsOverrideState]);

  useEffect(() => {
    try {
      localStorage.setItem(ALERT_SOUND_MUTED_STORAGE_KEY, String(soundMuted));
    } catch {
      // ignore
    }
  }, [soundMuted]);

  useEffect(() => {
    try {
      localStorage.setItem(
        READ_NOTIFICATIONS_STORAGE_KEY,
        JSON.stringify(readNotificationIds.slice(-80))
      );
    } catch {
      // ignore
    }
  }, [readNotificationIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PRIVACY_AUDIT_STORAGE_KEY,
        JSON.stringify(contactAccessLogs.slice(0, 60))
      );
    } catch {
      // ignore
    }
  }, [contactAccessLogs]);

  const toggleSoundMuted = useCallback(() => {
    setSoundMuted((prev) => !prev);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        CITIZEN_LOCATION_STORAGE_KEY,
        JSON.stringify(citizenLocation)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [citizenLocation]);

  const radarLocationStatus: RadarLocationStatus = useMemo(() => {
    if (
      citizenLocation.gpsEnabled &&
      citizenLocation.liveLat !== null &&
      citizenLocation.liveLng !== null
    ) {
      return 'gps_active';
    }
    if (citizenLocation.homeConfigured && citizenLocation.homeAddress.trim().length > 0) {
      return 'saved_home';
    }
    return 'disabled';
  }, [citizenLocation]);

  const saveHomeLocation = useCallback(
    (payload: {
      borough: BoroughId;
      address: string;
      zipCode?: string;
      lat?: number;
      lng?: number;
    }) => {
      const trimmedAddress = payload.address.trim();
      const trimmedZip = (payload.zipCode ?? '').trim();
      const resolved =
        typeof payload.lat === 'number' && typeof payload.lng === 'number'
          ? { lat: payload.lat, lng: payload.lng }
          : resolveNycHomeCoordinates(payload.borough, trimmedAddress, trimmedZip);

      setCitizenLocation((prev) => ({
        ...prev,
        homeBorough: payload.borough,
        homeAddress: trimmedAddress,
        homeZipCode: trimmedZip,
        homeLat: resolved.lat,
        homeLng: resolved.lng,
        homeConfigured: trimmedAddress.length > 0,
        setupPromptDismissed: trimmedAddress.length > 0 ? true : prev.setupPromptDismissed,
      }));
    },
    []
  );

  const enableLiveGpsRadar = useCallback(async (): Promise<LiveGpsResult> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setCitizenLocation((prev) => ({
        ...prev,
        gpsEnabled: false,
        gpsPermission: 'unavailable',
      }));
      const hasHome =
        citizenLocation.homeConfigured && citizenLocation.homeAddress.trim().length > 0;
      return {
        ok: false,
        status: hasHome ? 'saved_home' : 'disabled',
        fallbackToHome: hasHome,
        message: hasHome
          ? 'Browser geolocation is unavailable. Falling back to your Saved Home Address.'
          : 'Browser geolocation is unavailable on this device.',
      };
    }

    return new Promise<LiveGpsResult>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextLat = Number(pos.coords.latitude.toFixed(6));
          const nextLng = Number(pos.coords.longitude.toFixed(6));
          const updatedAt = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setSimulatedHazardActive(false);
          setUserRadarCoords({ lat: nextLat, lng: nextLng, label: 'Live GPS' });
          setCitizenLocation((prev) => ({
            ...prev,
            gpsEnabled: true,
            gpsPermission: 'granted',
            liveLat: nextLat,
            liveLng: nextLng,
            liveUpdatedAt: updatedAt,
            setupPromptDismissed: true,
          }));
          resolve({
            ok: true,
            status: 'gps_active',
            fallbackToHome: false,
            message: 'Live GPS Safety Radar enabled.',
          });
        },
        () => {
          setCitizenLocation((prev) => ({
            ...prev,
            gpsEnabled: false,
            gpsPermission: 'denied',
          }));
          const hasHome =
            citizenLocation.homeConfigured &&
            citizenLocation.homeAddress.trim().length > 0;
          resolve({
            ok: false,
            status: hasHome ? 'saved_home' : 'disabled',
            fallbackToHome: hasHome,
            message: hasHome
              ? 'GPS permission denied — gracefully using your Saved Home Address for the 200m Safety Radar.'
              : 'GPS permission denied. Save a Home Address below to activate the 200m Safety Radar.',
          });
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
      );
    });
  }, [citizenLocation.homeConfigured, citizenLocation.homeAddress]);

  const disableLiveGpsRadar = useCallback(() => {
    setCitizenLocation((prev) => ({
      ...prev,
      gpsEnabled: false,
    }));
    setUserRadarCoords(null);
  }, []);

  const dismissLocationSetupPrompt = useCallback(() => {
    setCitizenLocation((prev) => ({
      ...prev,
      setupPromptDismissed: true,
    }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
    } catch {
      // If base64 photo previews exceed browser localStorage quota, keep full photos in memory
      // and persist the newest 5 previews + all ticket metadata cleanly.
      try {
        const trimmed = tickets.map((t, idx) =>
          idx < 5 ? t : { ...t, evidencePreviewUrl: undefined }
        );
        localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [tickets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        DISPATCH_INBOX_STORAGE_KEY,
        JSON.stringify(dispatchInbox.slice(0, 50))
      );
    } catch {
      // ignore storage quota errors
    }
  }, [dispatchInbox]);

  const unreadDispatchCount = useMemo(
    () => dispatchInbox.filter((m) => m.status === 'unread').length,
    [dispatchInbox]
  );

  // Centralized 200m Proximity Safety Hazard detection (shared between Safety Radar Banner & Navbar Bell)
  const activeProximityHazard: ActiveProximityHazard | null = useMemo(() => {
    const activeHighRisk = tickets.filter(
      (tk) =>
        tk.status !== 'Resolved' &&
        (tk.severity === 'Critical' || tk.severity === 'High')
    );
    const highRiskPool = activeHighRisk.some(
      (tk) => tk.id === CORONA_SPARKING_WIRE_HAZARD.id
    )
      ? activeHighRisk
      : [CORONA_SPARKING_WIRE_HAZARD, ...activeHighRisk];

    const demoTarget =
      highRiskPool.find((tk) => tk.id === CORONA_SPARKING_WIRE_HAZARD.id) ??
      highRiskPool.find(
        (tk) =>
          tk.category === 'electrical_wire' ||
          tk.category === 'fire_smoke' ||
          tk.category === 'gas_leak'
      ) ??
      highRiskPool[0] ??
      null;

    // Guaranteed live ~142m detection when Queens / 37-18 Junction Blvd / ZIP 11368 is saved
    const isCoronaDemoHome =
      radarLocationStatus === 'saved_home' &&
      citizenLocation.homeBorough === 'queens' &&
      citizenLocation.homeZipCode.trim() === '11368' &&
      (citizenLocation.homeAddress.toLowerCase().includes('37-18') ||
        citizenLocation.homeAddress.toLowerCase().includes('junction') ||
        citizenLocation.homeAddress.toLowerCase().includes('corona'));

    if (isCoronaDemoHome) {
      const coronaHazard =
        highRiskPool.find((tk) => tk.id === CORONA_SPARKING_WIRE_HAZARD.id) ??
        CORONA_SPARKING_WIRE_HAZARD;
      const dist = haversineMeters(
        40.75265,
        -73.86145,
        coronaHazard.lat,
        coronaHazard.lng
      );
      return {
        ticket: coronaHazard,
        distanceM: dist || 142,
      };
    }

    let refCoords: { lat: number; lng: number } | null = null;
    if (simulatedHazardActive && demoTarget) {
      refCoords = {
        lat: demoTarget.lat + 0.00105,
        lng: demoTarget.lng + 0.00095,
      };
    } else if (
      radarLocationStatus === 'gps_active' &&
      citizenLocation.liveLat !== null &&
      citizenLocation.liveLng !== null
    ) {
      refCoords = {
        lat: citizenLocation.liveLat,
        lng: citizenLocation.liveLng,
      };
    } else if (radarLocationStatus === 'saved_home') {
      refCoords = {
        lat: citizenLocation.homeLat,
        lng: citizenLocation.homeLng,
      };
    }

    if (!refCoords) return null;

    let best: ActiveProximityHazard | null = null;
    for (const tk of highRiskPool) {
      const dist = haversineMeters(refCoords.lat, refCoords.lng, tk.lat, tk.lng);
      if (dist <= 500 && (!best || dist < best.distanceM)) {
        best = { ticket: tk, distanceM: dist };
      }
    }
    return best;
  }, [tickets, radarLocationStatus, citizenLocation, simulatedHazardActive]);

  // Unified Notification Center feed (Active 200m Safety Alerts + Recent Report Dispatch Confirmations)
  const notifications: CityNotificationItem[] = useMemo(() => {
    const readSet = new Set(readNotificationIds);
    const items: CityNotificationItem[] = [];

    if (activeProximityHazard) {
      const id = `notif-radar-${activeProximityHazard.ticket.id}-${activeProximityHazard.distanceM}`;
      items.push({
        id,
        kind: 'safety_alert',
        ticketId: activeProximityHazard.ticket.id,
        title: activeProximityHazard.ticket.title,
        subtitle: activeProximityHazard.ticket.address,
        timestamp: activeProximityHazard.ticket.createdAt,
        distanceM: activeProximityHazard.distanceM,
        agency: activeProximityHazard.ticket.agency,
        ticket: activeProximityHazard.ticket,
        read: readSet.has(id),
      });
    }

    const seenTicketIds = new Set<string>();
    for (const msg of dispatchInbox) {
      if (seenTicketIds.has(msg.ticketId)) continue;
      seenTicketIds.add(msg.ticketId);
      const matchingTicket = tickets.find((tk) => tk.id === msg.ticketId);
      const id = `notif-dispatch-${msg.ticketId}`;
      items.push({
        id,
        kind: 'dispatch_confirmation',
        ticketId: msg.ticketId,
        title: msg.title,
        subtitle: msg.address,
        timestamp: msg.timestamp,
        dispatchCode: msg.dispatchCode,
        agency: msg.agency,
        confirmations: Math.max(
          msg.confirmations ?? 1,
          matchingTicket?.confirmations ?? 1
        ),
        actionType: msg.actionType,
        read: readSet.has(id),
      });
      if (seenTicketIds.size >= 6) break;
    }

    return items;
  }, [activeProximityHazard, dispatchInbox, tickets, readNotificationIds]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setReadNotificationIds((prev) => {
      const merged = new Set(prev);
      for (const item of notifications) {
        merged.add(item.id);
      }
      return Array.from(merged);
    });
  }, [notifications]);

  const userSubmittedTickets = useMemo(() => {
    return tickets.filter(
      (t) => t.isUserSubmitted || !INITIAL_TICKET_IDS.has(t.id)
    );
  }, [tickets]);

  const latestSubmittedTicket = useMemo(() => {
    return userSubmittedTickets[0] ?? tickets[0] ?? null;
  }, [userSubmittedTickets, tickets]);

  const importPowerBiStatsJson = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(rawJson) as PowerBiStatsOverridePayload;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            ok: false,
            message: 'JSON must be an object with Power BI aggregate metrics.',
          };
        }

        const hasValidField =
          typeof parsed.totalRequests === 'number' ||
          typeof parsed.resolutionRatePct === 'number' ||
          typeof parsed.avgWaitTimeHrs === 'number' ||
          (parsed.boroughs && typeof parsed.boroughs === 'object') ||
          (parsed.categories && typeof parsed.categories === 'object');

        if (!hasValidField) {
          return {
            ok: false,
            message:
              'Provide at least one metric field (totalRequests, resolutionRatePct, avgWaitTimeHrs, boroughs, or categories).',
          };
        }

        const stamped = new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });

        setStatsOverrideState({
          payload: parsed,
          syncedAt: stamped,
        });

        return {
          ok: true,
          message: `Synced Power BI warehouse metrics (${(
            parsed.totalRequests ?? CORE_POWERBI_METRICS.totalRequests
          ).toLocaleString()} records).`,
        };
      } catch {
        return {
          ok: false,
          message: 'Invalid JSON syntax. Please check brackets, quotes, and numbers.',
        };
      }
    },
    []
  );

  const resetPowerBiStats = useCallback(() => {
    setStatsOverrideState({ payload: null, syncedAt: null });
  }, []);

  const statsOverride = statsOverrideState.payload;

  const effectiveBoroughBaselines = useMemo(() => {
    const result = {} as Record<
      BoroughId,
      {
        totalRequests: number;
        resolutionRatePct: number;
        avgWaitTimeHrs: number;
        openTickets: number;
      }
    >;
    (Object.keys(BOROUGH_POWERBI_BASELINE) as BoroughId[]).forEach((bid) => {
      const base = BOROUGH_POWERBI_BASELINE[bid];
      const ov = statsOverride?.boroughs?.[bid];
      const totalRequests =
        typeof ov?.totalRequests === 'number' && ov.totalRequests >= 0
          ? Math.round(ov.totalRequests)
          : base.totalRequests;
      const resolutionRatePct =
        typeof ov?.resolutionRatePct === 'number' &&
        ov.resolutionRatePct >= 0 &&
        ov.resolutionRatePct <= 100
          ? ov.resolutionRatePct
          : base.resolutionRatePct;
      const avgWaitTimeHrs =
        typeof ov?.avgWaitTimeHrs === 'number' && ov.avgWaitTimeHrs >= 0
          ? ov.avgWaitTimeHrs
          : base.avgWaitTimeHrs;
      const openTickets =
        typeof ov?.openTickets === 'number' && ov.openTickets >= 0
          ? Math.round(ov.openTickets)
          : Math.max(0, Math.round(totalRequests * (1 - resolutionRatePct / 100)));

      result[bid] = {
        totalRequests,
        resolutionRatePct,
        avgWaitTimeHrs,
        openTickets,
      };
    });
    return result;
  }, [statsOverride]);

  const effectiveCoreBaseline = useMemo(() => {
    const boroughSum = (Object.keys(effectiveBoroughBaselines) as BoroughId[]).reduce(
      (sum, bid) => sum + effectiveBoroughBaselines[bid].totalRequests,
      0
    );
    const totalRequests =
      typeof statsOverride?.totalRequests === 'number' &&
      statsOverride.totalRequests > 0
        ? Math.round(statsOverride.totalRequests)
        : statsOverride?.boroughs
        ? boroughSum
        : CORE_POWERBI_METRICS.totalRequests;
    const resolutionRatePct =
      typeof statsOverride?.resolutionRatePct === 'number' &&
      statsOverride.resolutionRatePct >= 0 &&
      statsOverride.resolutionRatePct <= 100
        ? statsOverride.resolutionRatePct
        : CORE_POWERBI_METRICS.resolutionRatePct;
    const avgWaitTimeHrs =
      typeof statsOverride?.avgWaitTimeHrs === 'number' &&
      statsOverride.avgWaitTimeHrs >= 0
        ? statsOverride.avgWaitTimeHrs
        : CORE_POWERBI_METRICS.avgWaitTimeHrs;
    const closedRequests =
      typeof statsOverride?.closedRequests === 'number' &&
      statsOverride.closedRequests >= 0
        ? Math.round(statsOverride.closedRequests)
        : Math.round((totalRequests * resolutionRatePct) / 100);
    const activeOpenRequests =
      typeof statsOverride?.activeOpenRequests === 'number' &&
      statsOverride.activeOpenRequests >= 0
        ? Math.round(statsOverride.activeOpenRequests)
        : Math.max(0, totalRequests - closedRequests);

    return {
      totalRequests,
      resolutionRatePct,
      avgWaitTimeHrs,
      closedRequests,
      activeOpenRequests,
    };
  }, [statsOverride, effectiveBoroughBaselines]);

  // Real-time counts of resolved & critical tickets across the live queue
  const liveResolvedTickets = useMemo(
    () => tickets.filter((tk) => tk.status === 'Resolved'),
    [tickets]
  );

  const activeCriticalCount = useMemo(
    () =>
      tickets.filter(
        (tk) => tk.severity === 'Critical' && tk.status !== 'Resolved'
      ).length,
    [tickets]
  );

  const metrics: LiveCoreMetrics = useMemo(() => {
    const newlySubmittedCount = userSubmittedTickets.length;
    const liveResolvedCount = liveResolvedTickets.length;
    const totalRequests = effectiveCoreBaseline.totalRequests + newlySubmittedCount;
    const closedRequests = Math.min(
      totalRequests,
      effectiveCoreBaseline.closedRequests + liveResolvedCount
    );
    const openRequests = Math.max(0, totalRequests - closedRequests);
    const rawClosurePct =
      totalRequests > 0 ? (closedRequests / totalRequests) * 100 : 0;
    // Reflect live resolutions / new open reports visibly in Closure Rate %
    const resolutionRatePct =
      newlySubmittedCount === 0 && liveResolvedCount === 0
        ? effectiveCoreBaseline.resolutionRatePct
        : Number(rawClosurePct.toFixed(2));
    const avgWaitTimeHrs = Math.max(
      1.5,
      Number(
        (
          effectiveCoreBaseline.avgWaitTimeHrs -
          liveResolvedCount * 0.15 +
          Math.max(0, newlySubmittedCount - liveResolvedCount) * 0.08
        ).toFixed(2)
      )
    );

    return {
      totalRequests,
      baselineTotalRequests: effectiveCoreBaseline.totalRequests,
      resolutionRatePct,
      avgWaitTimeHrs,
      closedRequests,
      openRequests,
      newlySubmittedCount,
      liveResolvedCount,
      activeCriticalCount,
    };
  }, [
    effectiveCoreBaseline,
    userSubmittedTickets,
    liveResolvedTickets,
    activeCriticalCount,
  ]);

  const boroughs: LiveBoroughMetrics[] = useMemo(() => {
    const perBoroughNew: Record<BoroughId, number> = {
      manhattan: 0,
      brooklyn: 0,
      queens: 0,
      bronx: 0,
      staten_island: 0,
    };
    const perBoroughResolved: Record<BoroughId, number> = {
      manhattan: 0,
      brooklyn: 0,
      queens: 0,
      bronx: 0,
      staten_island: 0,
    };

    for (const tk of userSubmittedTickets) {
      if (perBoroughNew[tk.borough] !== undefined) {
        perBoroughNew[tk.borough] += 1;
      }
    }
    for (const tk of liveResolvedTickets) {
      if (perBoroughResolved[tk.borough] !== undefined) {
        perBoroughResolved[tk.borough] += 1;
      }
    }

    return BOROUGH_DATA.map((base) => {
      const pbi = effectiveBoroughBaselines[base.id];
      const deltaNew = perBoroughNew[base.id] || 0;
      const deltaResolved = perBoroughResolved[base.id] || 0;
      const totalRequests = pbi.totalRequests + deltaNew;
      const baseClosed = Math.round(
        (pbi.totalRequests * pbi.resolutionRatePct) / 100
      );
      const closedCount = Math.min(totalRequests, baseClosed + deltaResolved);
      const openTickets = Math.max(0, totalRequests - closedCount);
      const resolutionRatePct =
        deltaNew === 0 && deltaResolved === 0
          ? pbi.resolutionRatePct
          : Number(((closedCount / Math.max(1, totalRequests)) * 100).toFixed(2));
      const avgWaitTimeHrs = Math.max(
        1.5,
        Number(
          (
            pbi.avgWaitTimeHrs -
            deltaResolved * 0.2 +
            Math.max(0, deltaNew - deltaResolved) * 0.1
          ).toFixed(1)
        )
      );

      return {
        ...base,
        totalRequests,
        resolutionRatePct,
        avgWaitTimeHrs,
        openTickets,
        newlySubmittedCount: deltaNew,
        liveResolvedCount: deltaResolved,
      };
    });
  }, [effectiveBoroughBaselines, userSubmittedTickets, liveResolvedTickets]);

  // Unified reactive KPI selector for any Borough × Category slice
  const getFilteredKpis = useCallback(
    (
      boroughFilter: BoroughId | 'all',
      categoryFilter: IncidentCategory | 'all'
    ): FilteredKpiSnapshot => {
      const matchingNew = userSubmittedTickets.filter((tk) => {
        const bOk = boroughFilter === 'all' || tk.borough === boroughFilter;
        const cOk = categoryFilter === 'all' || tk.category === categoryFilter;
        return bOk && cOk;
      }).length;

      const matchingResolved = liveResolvedTickets.filter((tk) => {
        const bOk = boroughFilter === 'all' || tk.borough === boroughFilter;
        const cOk = categoryFilter === 'all' || tk.category === categoryFilter;
        return bOk && cOk;
      }).length;

      const matchingCriticalActive = tickets.filter((tk) => {
        const bOk = boroughFilter === 'all' || tk.borough === boroughFilter;
        const cOk = categoryFilter === 'all' || tk.category === categoryFilter;
        return bOk && cOk && tk.severity === 'Critical' && tk.status !== 'Resolved';
      }).length;

      // Case 1: All Boroughs & All Categories -> exact global live metrics
      if (boroughFilter === 'all' && categoryFilter === 'all') {
        return {
          totalRequests: metrics.totalRequests,
          resolutionRatePct: metrics.resolutionRatePct,
          avgWaitTimeHrs: metrics.avgWaitTimeHrs,
          criticalActiveCount: matchingCriticalActive,
          newlySubmittedCount: matchingNew,
          liveResolvedCount: matchingResolved,
          openTicketsCount: metrics.openRequests,
        };
      }

      // Case 2: Specific Borough & All Categories -> exact borough live metrics
      if (boroughFilter !== 'all' && categoryFilter === 'all') {
        const bMetric =
          boroughs.find((b) => b.id === boroughFilter) ?? boroughs[0];
        return {
          totalRequests: bMetric.totalRequests,
          resolutionRatePct: bMetric.resolutionRatePct,
          avgWaitTimeHrs: bMetric.avgWaitTimeHrs,
          criticalActiveCount: matchingCriticalActive,
          newlySubmittedCount: matchingNew,
          liveResolvedCount: matchingResolved,
          openTicketsCount: bMetric.openTickets,
        };
      }

      // Case 3: Category selected (either citywide or specific borough)
      const catId = categoryFilter as IncidentCategory;
      const catBase = CATEGORY_POWERBI_METRICS[catId];
      const catOv = statsOverride?.categories?.[catId];

      const citywideCatTotal =
        typeof catOv?.totalRequests === 'number' && catOv.totalRequests >= 0
          ? Math.round(catOv.totalRequests)
          : Math.round(effectiveCoreBaseline.totalRequests * catBase.shareOfTotal);

      const baseSliceTotal =
        boroughFilter === 'all'
          ? citywideCatTotal
          : Math.round(citywideCatTotal * (catBase.boroughWeights[boroughFilter] ?? 0.2));

      const boroughBiasRes =
        boroughFilter === 'all'
          ? 0
          : effectiveBoroughBaselines[boroughFilter].resolutionRatePct -
            effectiveCoreBaseline.resolutionRatePct;
      const boroughBiasWait =
        boroughFilter === 'all'
          ? 1
          : effectiveBoroughBaselines[boroughFilter].avgWaitTimeHrs /
            Math.max(1, effectiveCoreBaseline.avgWaitTimeHrs);

      const baseSliceResPct = Math.min(
        99.6,
        Math.max(
          75,
          Number(
            (
              (typeof catOv?.resolutionRatePct === 'number'
                ? catOv.resolutionRatePct
                : catBase.resolutionRatePct) +
              boroughBiasRes * 0.65
            ).toFixed(2)
          )
        )
      );

      const baseSliceWaitHrs = Math.max(
        1.5,
        Number(
          (
            (typeof catOv?.avgWaitTimeHrs === 'number'
              ? catOv.avgWaitTimeHrs
              : catBase.avgWaitTimeHrs) * boroughBiasWait
          ).toFixed(1)
        )
      );

      const totalRequests = baseSliceTotal + matchingNew;
      const baseClosed = Math.round((baseSliceTotal * baseSliceResPct) / 100);
      const closedCount = Math.min(totalRequests, baseClosed + matchingResolved);
      const openTicketsCount = Math.max(0, totalRequests - closedCount);
      const resolutionRatePct =
        matchingNew === 0 && matchingResolved === 0
          ? Number(baseSliceResPct.toFixed(1))
          : Number(((closedCount / Math.max(1, totalRequests)) * 100).toFixed(2));
      const avgWaitTimeHrs = Math.max(
        1.2,
        Number(
          (
            baseSliceWaitHrs -
            matchingResolved * 0.25 +
            Math.max(0, matchingNew - matchingResolved) * 0.12
          ).toFixed(1)
        )
      );

      return {
        totalRequests,
        resolutionRatePct,
        avgWaitTimeHrs,
        criticalActiveCount: matchingCriticalActive,
        newlySubmittedCount: matchingNew,
        liveResolvedCount: matchingResolved,
        openTicketsCount,
      };
    },
    [
      tickets,
      userSubmittedTickets,
      liveResolvedTickets,
      metrics,
      boroughs,
      statsOverride,
      effectiveCoreBaseline,
      effectiveBoroughBaselines,
    ]
  );

  const topIssues: TopIssueCategoryStat[] = useMemo(() => {
    return TOP_ISSUE_CATEGORIES.map((issue) => {
      const matchingNew = userSubmittedTickets.filter((tk) => {
        if (tk.complaintType) {
          return (
            tk.complaintType.toLowerCase() === issue.complaintType.toLowerCase()
          );
        }
        return tk.category === issue.categoryKey;
      }).length;

      const updatedCount = issue.count + matchingNew;
      return {
        ...issue,
        count: updatedCount,
        shortCount:
          matchingNew === 0
            ? issue.shortCount
            : `${(updatedCount / 1000).toFixed(1)}K`,
      };
    });
  }, [userSubmittedTickets]);

  const ticketStatuses: TicketStatusStat[] = useMemo(() => {
    const deltaNew = userSubmittedTickets.length;
    const deltaResolved = liveResolvedTickets.length;
    const total = effectiveCoreBaseline.totalRequests + deltaNew;
    return TICKET_STATUS_BASELINE.map((st) => {
      const count =
        st.status === 'Closed'
          ? st.count + deltaResolved
          : st.status === 'Open'
          ? Math.max(0, st.count + deltaNew - deltaResolved)
          : st.count;
      const percentage =
        deltaNew === 0 && deltaResolved === 0
          ? st.percentage
          : Number(((count / Math.max(1, total)) * 100).toFixed(2));
      return { ...st, count, percentage };
    });
  }, [effectiveCoreBaseline, userSubmittedTickets, liveResolvedTickets]);

  const submitComplaint = useCallback(
    async (
      input: SubmitComplaintInput,
      options?: { skipWebhook?: boolean }
    ): Promise<SubmitComplaintOutcome> => {
      const existingIds = new Set(tickets.map((t) => t.id));
      const ticketId = generateCityPulseTicketId(existingIds);
      const meta = CATEGORY_META[input.category];
      const defaults = CATEGORY_TO_SECTOR_DEFAULTS[input.category];
      const resolvedSector = input.serviceSector || defaults.serviceSector;
      const resolvedComplaintType =
        input.complaintType?.trim() || meta.label || defaults.complaintType;

      const createdDisplay = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const webhookConfigured = GOOGLE_SHEET_WEBHOOK_URL.trim().length > 0;

      const nowMs = Date.now();
      const prediction = predictHistoricalResolution(input.category, input.borough);
      const existingDispatchCodes = new Set(dispatchInbox.map((m) => m.dispatchCode));
      const dispatchCode = generateDispatchCode(existingDispatchCodes);

      const isAnonymous = Boolean(input.isAnonymous);
      const maskedAlias = isAnonymous
        ? 'Anonymous Reporter'
        : generateVerifiedCitizenAlias(
            input.reporterContact?.email ||
              input.reporterContact?.fullName ||
              ticketId
          );

      const newTicket: CivicTicket = {
        id: ticketId,
        title: input.title.trim() || resolvedComplaintType,
        category: input.category,
        complaintType: resolvedComplaintType,
        serviceSector: resolvedSector,
        borough: input.borough,
        address: input.address.trim(),
        lat: input.lat,
        lng: input.lng,
        severity: input.severity,
        status: 'Open',
        confirmations: 1,
        createdAt: createdDisplay,
        createdAtMs: nowMs,
        agency: prediction.agencyShort || meta.agency,
        description:
          input.description.trim() || 'Citizen street safety report.',
        evidencePreviewUrl: input.evidencePreviewUrl,
        evidenceFileName: input.evidenceFileName,
        landmark: input.landmark?.trim() || undefined,
        zipCode: input.zipCode?.trim() || undefined,
        locationVerificationSource: input.locationVerificationSource,
        syncStatus: webhookConfigured ? 'synced-webhook' : 'local-pipeline',
        isUserSubmitted: true,
        isAnonymous,
        reporterAlias: maskedAlias,
        reporterTrustTier: isAnonymous ? 'anonymous_shield' : 'verified_citizen',
        reporterContact: isAnonymous
          ? undefined
          : input.reporterContact
          ? {
              fullName: input.reporterContact.fullName || 'Verified NYC Citizen',
              phone: input.reporterContact.phone || '(212) 555-0194',
              email: input.reporterContact.email || 'citizen@citypulse.nyc.example',
            }
          : {
              fullName: 'Verified NYC Citizen',
              phone: '(212) 555-0194',
              email: 'citizen@citypulse.nyc.example',
            },
      };

      const dispatchMessage: DispatchInboxMessage = {
        id: `disp-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        dispatchCode,
        ticketId: newTicket.id,
        title: newTicket.title,
        category: newTicket.category,
        borough: newTicket.borough,
        address: newTicket.address,
        lat: newTicket.lat,
        lng: newTicket.lng,
        severity: newTicket.severity,
        agency: prediction.agencyShort,
        agencyFull: prediction.agencyFull,
        predictedEtaHours: prediction.etaHours,
        actionType: 'new_report',
        confirmations: 1,
        timestamp: createdDisplay,
        status: 'unread',
      };

      // Immediately update live state, dispatch inbox & localStorage
      setTickets((prev) => [newTicket, ...prev]);
      setDispatchInbox((prev) => [dispatchMessage, ...prev]);

      if (options?.skipWebhook) {
        return {
          ticket: newTicket,
          syncResult: {
            synced: true,
            mode: webhookConfigured ? 'synced-webhook' : 'local-pipeline',
            webhookConfigured,
            timestamp: new Date().toISOString(),
          },
          dispatchMessage,
        };
      }

      // Ensure outgoing Google Sheets free-text fields are normalized to English even if called directly
      const normalizedForSheet = await normalizeReportTextToEnglish(
        newTicket.title,
        newTicket.description
      );

      // Asynchronous Google Sheets / Power BI Webhook Sync (exact 12 Google Sheet columns incl. PhotoBase64)
      const syncResult = await syncComplaintToGoogleSheet({
        'Unique Key': ticketId,
        'Created Date': createdDisplay,
        Borough: normalizeBoroughToEnglish(input.borough),
        'Incident Title': normalizedForSheet.title || newTicket.title,
        'Complaint Type': meta.label,
        Status: 'Open',
        Descriptor: normalizedForSheet.description || newTicket.description,
        Severity: input.severity,
        'Street Address': newTicket.address,
        Latitude: input.lat,
        Longitude: input.lng,
        PhotoBase64: input.evidencePreviewUrl || '',
      });

      return { ticket: newTicket, syncResult, dispatchMessage };
    },
    [tickets, dispatchInbox]
  );

  const mergeTicket = useCallback(
    (
      ticketId: string,
      normalizedText?: { title?: string; description?: string }
    ): DispatchInboxMessage | null => {
      const target = tickets.find((t) => t.id === ticketId);
      if (!target) return null;

      const resolvedTitle = normalizedText?.title?.trim() || target.title;
      const resolvedDescription =
        normalizedText?.description?.trim() || target.description;

      const nextConfirmations = target.confirmations + 1;
      const nextSeverity: 'Critical' | 'High' | 'Moderate' =
        nextConfirmations >= 5
          ? 'Critical'
          : target.severity === 'Moderate' && nextConfirmations >= 3
          ? 'High'
          : target.severity;

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                title: resolvedTitle,
                description: resolvedDescription,
                confirmations: nextConfirmations,
                severity: nextSeverity,
              }
            : t
        )
      );

      const nowMs = Date.now();
      const createdDisplay = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const prediction = predictHistoricalResolution(target.category, target.borough);
      const existingForTicket = dispatchInbox.find((m) => m.ticketId === target.id);
      const existingDispatchCodes = new Set(dispatchInbox.map((m) => m.dispatchCode));
      const dispatchMessage: DispatchInboxMessage = existingForTicket
        ? {
            ...existingForTicket,
            title: resolvedTitle,
            severity: nextSeverity,
            actionType: 'community_escalation',
            confirmations: nextConfirmations,
            timestamp: createdDisplay,
            status: 'unread',
          }
        : {
            id: `disp-esc-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
            dispatchCode: generateDispatchCode(existingDispatchCodes),
            ticketId: target.id,
            title: resolvedTitle,
            category: target.category,
            borough: target.borough,
            address: target.address,
            lat: target.lat,
            lng: target.lng,
            severity: nextSeverity,
            agency: prediction.agencyShort,
            agencyFull: prediction.agencyFull,
            predictedEtaHours: prediction.etaHours,
            actionType: 'community_escalation',
            confirmations: nextConfirmations,
            timestamp: createdDisplay,
            status: 'unread',
          };

      // Update consolidated dispatch entry in place (no duplicate rows for the same ticket)
      setDispatchInbox((prev) => [
        dispatchMessage,
        ...prev.filter((m) => m.ticketId !== target.id),
      ]);
      // Surface updated confirmation count as unread on the single consolidated notification
      const consolidatedNotifId = `notif-dispatch-${target.id}`;
      setReadNotificationIds((prev) =>
        prev.filter((id) => id !== consolidatedNotifId)
      );
      return dispatchMessage;
    },
    [tickets, dispatchInbox]
  );

  const updateTicketStatus = useCallback(
    (ticketId: string, status: CivicTicket['status']) => {
      setTickets((prev) =>
        prev.map((tk) => (tk.id === ticketId ? { ...tk, status } : tk))
      );
      if (status === 'Dispatched' || status === 'In Progress' || status === 'Resolved') {
        const stamped = new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setDispatchInbox((prev) =>
          prev.map((m) =>
            m.ticketId === ticketId && m.status === 'unread'
              ? { ...m, status: 'acknowledged', acknowledgedAt: stamped }
              : m
          )
        );
      }
    },
    []
  );

  const assignTicketAgency = useCallback((ticketId: string, agency: string) => {
    setTickets((prev) =>
      prev.map((tk) => (tk.id === ticketId ? { ...tk, agency } : tk))
    );
    setDispatchInbox((prev) =>
      prev.map((m) => (m.ticketId === ticketId ? { ...m, agency } : m))
    );
  }, []);

  const mergeDuplicateTickets = useCallback(
    (primaryId: string, duplicateId: string): boolean => {
      if (primaryId === duplicateId) return false;
      const primary = tickets.find((tk) => tk.id === primaryId);
      const dup = tickets.find((tk) => tk.id === duplicateId);
      if (!primary || !dup) return false;

      const combinedConfirmations = primary.confirmations + dup.confirmations;
      const nextSeverity: 'Critical' | 'High' | 'Moderate' =
        primary.severity === 'Critical' ||
        dup.severity === 'Critical' ||
        combinedConfirmations >= 5
          ? 'Critical'
          : primary.severity === 'High' ||
            dup.severity === 'High' ||
            combinedConfirmations >= 3
          ? 'High'
          : 'Moderate';

      setTickets((prev) =>
        prev
          .filter((tk) => tk.id !== duplicateId)
          .map((tk) =>
            tk.id === primaryId
              ? {
                  ...tk,
                  confirmations: combinedConfirmations,
                  severity: nextSeverity,
                  description: `${tk.description} [200m Duplicate Merged: ${dup.id}]`,
                }
              : tk
          )
      );

      return true;
    },
    [tickets]
  );

  const acknowledgeDispatch = useCallback((dispatchId: string) => {
    const acknowledgedTime = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setDispatchInbox((prev) => {
      const targetMsg = prev.find((m) => m.id === dispatchId);
      if (targetMsg) {
        setTickets((currTickets) =>
          currTickets.map((tk) =>
            tk.id === targetMsg.ticketId && tk.status !== 'Resolved'
              ? { ...tk, status: 'Dispatched' }
              : tk
          )
        );
      }
      return prev.map((m) =>
        m.id === dispatchId
          ? {
              ...m,
              status: 'acknowledged',
              acknowledgedAt: acknowledgedTime,
            }
          : m
      );
    });
  }, []);

  const requestReporterUnmask = useCallback(
    (payload: {
      ticketId: string;
      officialName: string;
      agency: string;
      reason: string;
    }): ContactAccessAuditEntry | null => {
      const target = tickets.find((tk) => tk.id === payload.ticketId);
      if (!target || target.isAnonymous || !target.reporterContact) {
        return null;
      }

      const entry: ContactAccessAuditEntry = {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ticketId: target.id,
        reporterAlias: target.reporterAlias || 'Verified Citizen',
        officialName: payload.officialName.trim() || 'Duty Dispatcher',
        agency: payload.agency.trim() || target.agency,
        reason: payload.reason.trim() || 'Field crew directions & hazard verification',
        accessedAt: new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setContactAccessLogs((prev) => [entry, ...prev]);
      return entry;
    },
    [tickets]
  );

  const verifiedActiveCitizensCount = useMemo(() => {
    const verifiedUserReports = userSubmittedTickets.filter(
      (tk) => !tk.isAnonymous
    ).length;
    return VERIFIED_ACTIVE_CITIZENS_BASELINE + verifiedUserReports;
  }, [userSubmittedTickets]);

  const buildLiveAiSnapshot = useCallback(() => {
    const boroughLines = boroughs
      .map(
        (b) =>
          `  - ${b.name} (${b.code}): ${b.totalRequests.toLocaleString()} total requests | ${b.openTickets.toLocaleString()} open | ${b.resolutionRatePct}% resolution rate | ${b.avgWaitTimeHrs} hrs avg wait | Equity Index ${b.equityIndex}/100 | Top: ${b.topIssue}`
      )
      .join('\n');

    const issueLines = topIssues
      .map(
        (i) =>
          `  - ${i.complaintType}: ${i.count.toLocaleString()} (${i.shortCount}) — Sector: ${i.serviceSector}`
      )
      .join('\n');

    const statusLines = ticketStatuses
      .map((s) => `${s.status}: ${s.percentage}% (${s.count.toLocaleString()})`)
      .join(' | ');

    const submittedLines =
      userSubmittedTickets.length > 0
        ? userSubmittedTickets
            .slice(0, 15)
            .map(
              (tk) =>
                `  - Ticket ID: ${tk.id} | Status: ${tk.status} | Borough: ${tk.borough.toUpperCase()} | Sector: ${tk.serviceSector || CATEGORY_TO_SECTOR_DEFAULTS[tk.category].serviceSector} | Complaint Type: ${tk.complaintType || tk.title} | Severity: ${tk.severity} | Created: ${tk.createdAt} | Address: ${tk.address} | Sync: ${tk.syncStatus === 'synced-webhook' ? 'Synced to Live Civic Pipeline (Google Sheets Webhook)' : 'Synced to Live Civic Pipeline'} | Description: ${tk.description}`
            )
            .join('\n')
        : '  - None submitted in this browser session yet.';

    const recentQueueLines = tickets
      .slice(0, 12)
      .map(
        (tk) =>
          `  - ${tk.id} [${tk.status}] ${tk.borough.toUpperCase()} · ${tk.complaintType || tk.title} · ${tk.agency} · ${tk.address} (${tk.confirmations} merged)`
      )
      .join('\n');

    return `LIVE CITY PULSE DATA CONTEXT (AUTHORITATIVE · 2026 BASELINE):
CORE METRICS:
- Total NYC 311 Requests: ${metrics.totalRequests.toLocaleString()} (baseline ${metrics.baselineTotalRequests.toLocaleString()} / 3.60M + ${metrics.newlySubmittedCount} newly submitted live citizen reports; ${metrics.liveResolvedCount} resolved live)
- Overall Closure Rate: ${metrics.resolutionRatePct}% (Closed share: ${ticketStatuses[0]?.percentage ?? 93.86}%) · Open Backlog: 6.1%
- SLA Compliance: 60.5% vs 85.0% Target (-24.5% shortfall)
- Average Resolution Time: ${metrics.avgWaitTimeHrs} hrs | Median Resolution Time: 7.32 hrs
- Active / Non-Closed Requests: ${metrics.openRequests.toLocaleString()} (${metrics.activeCriticalCount} active critical)

BOROUGH BREAKDOWN (LIVE):
${boroughLines}

TOP REPORTED ISSUE CATEGORIES & SECTORS:
${issueLines}

PEAK REPORTING HOURS:
- Quietest window: ${PEAK_HOURS_ANALYTICS.quietestWindow}
- Peak reporting window: ${PEAK_HOURS_ANALYTICS.peakWindow}
- Pattern: ${PEAK_HOURS_ANALYTICS.summary}

TICKET STATUS BREAKDOWN:
- ${statusLines}

NEWLY SUBMITTED CITIZEN TICKETS IN THIS SESSION (CHECK HERE FIRST FOR USER TICKET LOOKUPS):
${submittedLines}

RECENT LIVE TICKET LEDGER (TOP 12):
${recentQueueLines}`;
  }, [boroughs, metrics, ticketStatuses, tickets, topIssues, userSubmittedTickets]);

  const value: CityDataContextValue = useMemo(
    () => ({
      tickets,
      userSubmittedTickets,
      latestSubmittedTicket,
      metrics,
      boroughs,
      topIssues,
      ticketStatuses,
      peakHours: PEAK_HOURS_ANALYTICS,
      webhookConfigured: GOOGLE_SHEET_WEBHOOK_URL.trim().length > 0,
      dispatchInbox,
      unreadDispatchCount,
      simulatedHazardActive,
      setSimulatedHazardActive,
      userRadarCoords,
      setUserRadarCoords,
      focusedHazardTicketId,
      setFocusedHazardTicketId,
      citizenLocation,
      radarLocationStatus,
      activeProximityHazard,
      soundMuted,
      toggleSoundMuted,
      notifications,
      unreadNotificationCount,
      markAllNotificationsRead,
      saveHomeLocation,
      enableLiveGpsRadar,
      disableLiveGpsRadar,
      dismissLocationSetupPrompt,
      submitComplaint,
      mergeTicket,
      updateTicketStatus,
      assignTicketAgency,
      mergeDuplicateTickets,
      acknowledgeDispatch,
      contactAccessLogs,
      verifiedActiveCitizensCount,
      requestReporterUnmask,
      statsOverride,
      statsLastSyncedAt: statsOverrideState.syncedAt,
      importPowerBiStatsJson,
      resetPowerBiStats,
      getFilteredKpis,
      buildLiveAiSnapshot,
    }),
    [
      tickets,
      userSubmittedTickets,
      latestSubmittedTicket,
      metrics,
      boroughs,
      topIssues,
      ticketStatuses,
      dispatchInbox,
      unreadDispatchCount,
      simulatedHazardActive,
      userRadarCoords,
      focusedHazardTicketId,
      citizenLocation,
      radarLocationStatus,
      activeProximityHazard,
      soundMuted,
      toggleSoundMuted,
      notifications,
      unreadNotificationCount,
      markAllNotificationsRead,
      saveHomeLocation,
      enableLiveGpsRadar,
      disableLiveGpsRadar,
      dismissLocationSetupPrompt,
      submitComplaint,
      mergeTicket,
      updateTicketStatus,
      assignTicketAgency,
      mergeDuplicateTickets,
      acknowledgeDispatch,
      contactAccessLogs,
      verifiedActiveCitizensCount,
      requestReporterUnmask,
      statsOverride,
      statsOverrideState.syncedAt,
      importPowerBiStatsJson,
      resetPowerBiStats,
      getFilteredKpis,
      buildLiveAiSnapshot,
    ]
  );

  return (
    <CityDataContext.Provider value={value}>
      {children}
    </CityDataContext.Provider>
  );
};

export function useCityData(): CityDataContextValue {
  const ctx = useContext(CityDataContext);
  if (!ctx) {
    throw new Error('useCityData must be used inside a CityDataProvider');
  }
  return ctx;
}
