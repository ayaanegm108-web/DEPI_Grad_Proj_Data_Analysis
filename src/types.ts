export type PageId =
  | 'home'
  | 'explorer'
  | 'citizen'
  | 'analytics'
  | 'pricing'
  | 'account'
  | 'official_overview'
  | 'official_dispatch'
  | 'official_settings'
  | 'researcher_trends'
  | 'researcher_schema';

export type Language =
  | 'ar'
  | 'en'
  | 'es'
  | 'zh'
  | 'ru'
  | 'bn'
  | 'ht'
  | 'ko'
  | 'it'
  | 'fr';
export type AccentTheme = 'emerald' | 'cobalt' | 'teal' | 'amber' | 'crimson';
export type FontPreset = 'institutional' | 'modern' | 'editorial';
export type FontScale = 'standard' | 'comfortable' | 'large';

export type AppRole = 'citizen' | 'official' | 'researcher';
export type PersonaRole = 'mayor' | 'dispatch' | 'analyst' | 'citizen';

export type BoroughId =
  | 'manhattan'
  | 'brooklyn'
  | 'queens'
  | 'bronx'
  | 'staten_island';

export type IncidentCategory =
  | 'noise_complaint'
  | 'sanitation'
  | 'street_infrastructure'
  | 'illegal_parking'
  | 'housing_heat'
  | 'park_hazards'
  | 'taxi_tlc'
  | 'fire_smoke'
  | 'electrical_wire'
  | 'gas_leak'
  | 'flooded_manhole';

export interface CivicTicket {
  id: string;
  title: string;
  category: IncidentCategory;
  complaintType?: string;
  serviceSector?: string;
  borough: BoroughId;
  address: string;
  lat: number;
  lng: number;
  severity: 'Critical' | 'High' | 'Moderate';
  status:
    | 'Open'
    | 'Dispatched'
    | 'Triaged'
    | 'In Progress'
    | 'Pending Review'
    | 'Resolved';
  confirmations: number;
  createdAt: string;
  createdAtMs?: number;
  agency: string;
  description: string;
  evidencePreviewUrl?: string;
  evidenceFileName?: string;
  landmark?: string;
  zipCode?: string;
  locationVerificationSource?: 'live_gps' | 'map_pin' | 'saved_home' | 'preset';
  syncStatus?: 'synced-webhook' | 'local-pipeline';
  isUserSubmitted?: boolean;
  isAnonymous?: boolean;
  reporterAlias?: string;
  reporterTrustTier?: 'verified_citizen' | 'trusted_steward' | 'anonymous_shield';
  reporterContact?: {
    fullName: string;
    phone: string;
    email: string;
  };
}

export type AiTriagePriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type AiServiceSector =
  | 'Roads & Traffic'
  | 'Housing & Buildings'
  | 'Public Health & Environment'
  | 'Water & Sewer';

export interface AiTriageDecision {
  ticketId: string;
  priorityLevel: AiTriagePriority;
  priorityScore: number;
  serviceSector: AiServiceSector;
  confidenceScore: number;
  recommendedAgency: string;
  recommendedUnit: string;
  rationale: string;
  signals: {
    lifeSafetyRisk: number;
    infrastructureOutage: number;
    communityImpact: number;
  };
  model: string;
  evaluatedAt: string;
}

export interface ContactAccessAuditEntry {
  id: string;
  ticketId: string;
  reporterAlias: string;
  officialName: string;
  agency: string;
  reason: string;
  accessedAt: string;
}

export type RadarLocationStatus = 'gps_active' | 'saved_home' | 'disabled';

export interface CitizenLocationProfile {
  homeBorough: BoroughId;
  homeAddress: string;
  homeZipCode: string;
  homeLat: number;
  homeLng: number;
  homeConfigured: boolean;
  gpsEnabled: boolean;
  gpsPermission: 'prompt' | 'granted' | 'denied' | 'unavailable';
  liveLat: number | null;
  liveLng: number | null;
  liveUpdatedAt: string | null;
  setupPromptDismissed: boolean;
}

export interface DispatchInboxMessage {
  id: string;
  dispatchCode: string;
  ticketId: string;
  title: string;
  category: IncidentCategory;
  borough: BoroughId;
  address: string;
  lat: number;
  lng: number;
  severity: 'Critical' | 'High' | 'Moderate';
  agency: string;
  agencyFull: string;
  predictedEtaHours: number;
  actionType: 'new_report' | 'community_escalation';
  confirmations: number;
  timestamp: string;
  status: 'unread' | 'acknowledged';
  acknowledgedAt?: string;
}

export interface BoroughMetrics {
  id: BoroughId;
  name: string;
  nameAr: string;
  code: string;
  population: number;
  totalRequests?: number;
  resolutionRatePct?: number;
  avgWaitTimeHrs?: number;
  openTickets: number;
  avgResolutionHours: number;
  equityIndex: number;
  crewAllocation: number;
  vulnerableCorridors: number;
  centerLat: number;
  centerLng: number;
  topIssue: string;
  topIssueAr: string;
  slaCompliancePct: number;
  perCapitaCoverage: number;
}

export interface SafetyBadge {
  id: string;
  missionId: number;
  title: string;
  titleAr: string;
  agency: string;
  description: string;
  descriptionAr: string;
  earned: boolean;
  earnedAt?: string;
  score?: number;
}

export interface UserProfile {
  fullName: string;
  roleTitle: string;
  agency: string;
  borough: BoroughId;
  homeAddress?: string;
  homeZipCode?: string;
  email: string;
  phone?: string;
  avatar?: string;
  avatarDataUrl?: string;
  avatarPresetId?: string;
  bio: string;
  planId: string;
  copilotMode: 'gemini' | 'n8n';
  n8nWebhookUrl: string;
  n8nApiHeader: string;
}

export interface GroundingLink {
  title: string;
  uri: string;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  source: 'gemini-4-hydrogen' | 'n8n-webhook' | 'system-error';
  mapsGrounded?: boolean;
  groundingLinks?: GroundingLink[];
}

export interface ThemeSettings {
  darkMode: boolean;
  language: Language;
  accent: AccentTheme;
  fontPreset: FontPreset;
  fontScale: FontScale;
}
