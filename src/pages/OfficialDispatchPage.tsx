import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  FileDown,
  Gauge,
  GitMerge,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Plus,
  Printer,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  AiTriageDecision,
  AiTriagePriority,
  BoroughId,
  CivicTicket,
  IncidentCategory,
  Language,
  PageId,
} from '../types';
import { BOROUGH_DATA, CATEGORY_META, haversineMeters } from '../data/nycData';
import { useCityData } from '../context/CityDataContext';
import { OFFICIAL_2026_CORE } from '../data/official2026Baseline';
import {
  getDispatchTriageStrings,
  getFirebaseAuthStrings,
  getUiStrings,
  localizeSeverity,
  localizeStatus,
} from '../i18n';
import { computeTicketSla, SlaHealthStatus } from '../utils/slaUtils';
import {
  downloadDispatchSummaryPdf,
  downloadIncidentReportPdf,
} from '../utils/generateIncidentPdf';
import {
  AiDispatchTriagePanel,
  getPriorityBadgeClasses,
  SandboxReportDraft,
} from '../components/AiDispatchTriagePanel';
import {
  SavedFilterPresetDoc,
  useFirebase,
} from '../context/FirebaseContext';
import { SavedWatchlistPresetsPanel } from '../components/SavedWatchlistPresetsPanel';

interface OfficialDispatchPageProps {
  language: Language;
  officialProfile?: {
    fullName: string;
    agency: string;
  };
  onNavigate: (page: PageId) => void;
}

const MUNICIPAL_AGENCIES = [
  { code: 'NYPD', labelEn: 'NYPD — Police Dept', labelAr: 'NYPD — شرطة نيويورك' },
  { code: 'HPD', labelEn: 'HPD — Housing Preservation', labelAr: 'HPD — الإسكان والمباني' },
  { code: 'DOT', labelEn: 'DOT — Transportation', labelAr: 'DOT — النقل والطرق' },
  { code: 'DSNY', labelEn: 'DSNY — Sanitation', labelAr: 'DSNY — النظافة العامة' },
  { code: 'FDNY', labelEn: 'FDNY — Fire & HazMat', labelAr: 'FDNY — الإطفاء والطوارئ' },
  { code: 'DEP', labelEn: 'DEP — Water & Environment', labelAr: 'DEP — المياه والبيئة' },
  { code: 'ConEd', labelEn: 'ConEd — Utility Grid', labelAr: 'ConEd — شبكة الكهرباء' },
];

interface DuplicatePair {
  id: string;
  primary: CivicTicket;
  duplicate: CivicTicket;
  distanceM: number;
}

function normalizeAgencyCode(agency: string): string {
  const upper = agency.toUpperCase();
  if (upper.includes('NYPD')) return 'NYPD';
  if (upper.includes('HPD')) return 'HPD';
  if (upper.includes('DOT')) return 'DOT';
  if (upper.includes('DSNY')) return 'DSNY';
  if (upper.includes('FDNY')) return 'FDNY';
  if (upper.includes('DEP')) return 'DEP';
  if (upper.includes('CONED') || upper.includes('CON ED')) return 'ConEd';
  return 'NYPD';
}

function mapSeverityToPriority(severity: CivicTicket['severity']): AiTriagePriority {
  if (severity === 'Critical') return 'Critical';
  if (severity === 'High') return 'High';
  return 'Medium';
}

function baseSeverityRank(severity: CivicTicket['severity']): number {
  if (severity === 'Critical') return 85;
  if (severity === 'High') return 60;
  return 35;
}

function inferCategoryFromDecision(decision: AiTriageDecision): IncidentCategory {
  if (decision.recommendedAgency === 'FDNY') return 'gas_leak';
  if (decision.recommendedAgency === 'ConEd') return 'electrical_wire';
  if (decision.recommendedAgency === 'DEP') return 'flooded_manhole';
  if (decision.recommendedAgency === 'HPD') return 'housing_heat';
  if (decision.recommendedAgency === 'DSNY') return 'sanitation';
  if (decision.recommendedAgency === 'DOT') return 'street_infrastructure';
  if (decision.serviceSector === 'Water & Sewer') return 'flooded_manhole';
  if (decision.serviceSector === 'Housing & Buildings') return 'housing_heat';
  if (decision.serviceSector === 'Public Health & Environment') return 'noise_complaint';
  return 'street_infrastructure';
}

type DispatchSortMode = 'priority_score' | 'confidence_score' | 'report_time';

export const OfficialDispatchPage: React.FC<OfficialDispatchPageProps> = ({
  language,
  officialProfile,
  onNavigate,
}) => {
  const isAr = language === 'ar';
  const ui = getUiStrings(language);
  const triageStrings = getDispatchTriageStrings(language);
  const authStrings = getFirebaseAuthStrings(language);
  const {
    user: firebaseUser,
    isTicketBookmarked,
    toggleTicketBookmark,
    saveFilterPreset,
    signInWithGoogle,
  } = useFirebase();
  const {
    tickets,
    updateTicketStatus,
    assignTicketAgency,
    mergeDuplicateTickets,
    submitComplaint,
    setFocusedHazardTicketId,
    contactAccessLogs,
    verifiedActiveCitizensCount,
    requestReporterUnmask,
  } = useCityData();

  const [searchQuery, setSearchQuery] = useState('');
  const [boroughFilter, setBoroughFilter] = useState<BoroughId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<AiTriagePriority | 'all'>('all');
  const [sortMode, setSortMode] = useState<DispatchSortMode>('priority_score');
  const [slaFilter, setSlaFilter] = useState<SlaHealthStatus | 'all'>('all');
  const [triageDecisions, setTriageDecisions] = useState<Record<string, AiTriageDecision>>({});
  const [isBatchScoring, setIsBatchScoring] = useState(false);
  const [scoringTicketIds, setScoringTicketIds] = useState<Record<string, boolean>>({});
  const [triageError, setTriageError] = useState<string | null>(null);
  const [mergeRadiusM, setMergeRadiusM] = useState<200 | 500>(200);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [exportingTicketId, setExportingTicketId] = useState<string | null>(null);
  const [revealedTicketIds, setRevealedTicketIds] = useState<Record<string, boolean>>({});
  const [unmaskModalTicket, setUnmaskModalTicket] = useState<CivicTicket | null>(null);
  const [unmaskReason, setUnmaskReason] = useState<string>(
    'Field crew needs exact street entrance / directions'
  );
  const [auditPanelOpen, setAuditPanelOpen] = useState<boolean>(true);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
    ticketId: string;
  } | null>(null);

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  // Detect active duplicate pairs within the selected Haversine radius (default 200m)
  const duplicatePairs = useMemo<DuplicatePair[]>(() => {
    const active = tickets.filter((tk) => tk.status !== 'Resolved');
    const pairs: DuplicatePair[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const dist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
        if (dist <= mergeRadiusM) {
          const pairKey = [a.id, b.id].sort().join('::');
          if (!seen.has(pairKey)) {
            seen.add(pairKey);
            const primary = a.confirmations >= b.confirmations ? a : b;
            const duplicate = primary.id === a.id ? b : a;
            pairs.push({
              id: pairKey,
              primary,
              duplicate,
              distanceM: dist,
            });
          }
        }
      }
    }

    return pairs.sort((x, y) => x.distanceM - y.distanceM);
  }, [tickets, mergeRadiusM]);

  const queueStats = useMemo(() => {
    const openCount = tickets.filter(
      (tk) => tk.status === 'Open' || tk.status === 'Pending Review' || tk.status === 'Triaged'
    ).length;
    const inProgressCount = tickets.filter(
      (tk) => tk.status === 'In Progress' || tk.status === 'Dispatched'
    ).length;
    const resolvedCount = tickets.filter((tk) => tk.status === 'Resolved').length;
    const criticalActive = tickets.filter(
      (tk) => tk.severity === 'Critical' && tk.status !== 'Resolved'
    ).length;
    return {
      openCount,
      inProgressCount,
      resolvedCount,
      criticalActive,
    };
  }, [tickets]);

  const ticketSlaMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeTicketSla>> = {};
    for (const tk of tickets) {
      map[tk.id] = computeTicketSla(tk);
    }
    return map;
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = tickets.filter((tk) => {
      if (boroughFilter !== 'all' && tk.borough !== boroughFilter) return false;
      if (statusFilter !== 'all' && tk.status !== statusFilter) return false;
      if (priorityFilter !== 'all') {
        const effectivePriority =
          triageDecisions[tk.id]?.priorityLevel ?? mapSeverityToPriority(tk.severity);
        if (effectivePriority !== priorityFilter) return false;
      }
      if (slaFilter !== 'all' && ticketSlaMap[tk.id]?.status !== slaFilter) {
        return false;
      }
      if (!q) return true;
      const aiSector = triageDecisions[tk.id]?.serviceSector?.toLowerCase() ?? '';
      const aiAgency = triageDecisions[tk.id]?.recommendedAgency?.toLowerCase() ?? '';
      return (
        tk.id.toLowerCase().includes(q) ||
        tk.title.toLowerCase().includes(q) ||
        tk.address.toLowerCase().includes(q) ||
        tk.agency.toLowerCase().includes(q) ||
        aiSector.includes(q) ||
        aiAgency.includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      const decA = triageDecisions[a.id];
      const decB = triageDecisions[b.id];
      const timeA = a.createdAtMs ?? 0;
      const timeB = b.createdAtMs ?? 0;

      if (sortMode === 'priority_score') {
        const scoreA = decA ? decA.priorityScore : baseSeverityRank(a.severity);
        const scoreB = decB ? decB.priorityScore : baseSeverityRank(b.severity);
        if (scoreB !== scoreA) return scoreB - scoreA;
        if (Boolean(decB) !== Boolean(decA)) return decB ? 1 : -1;
        return timeB - timeA;
      }

      if (sortMode === 'confidence_score') {
        const confA = decA ? decA.confidenceScore : -1;
        const confB = decB ? decB.confidenceScore : -1;
        if (confB !== confA) return confB - confA;
        return timeB - timeA;
      }

      return timeB - timeA;
    });
  }, [
    tickets,
    searchQuery,
    boroughFilter,
    statusFilter,
    priorityFilter,
    sortMode,
    slaFilter,
    ticketSlaMap,
    triageDecisions,
  ]);

  const callTriageApi = async (
    payloadReports: Array<{
      id: string;
      title: string;
      description?: string;
      borough?: string;
      address?: string;
      category?: string;
      confirmations?: number;
      currentSeverity?: string;
      currentAgency?: string;
      createdAt?: string;
    }>
  ): Promise<AiTriageDecision[]> => {
    const res = await fetch('/api/gemini/triage-decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reports: payloadReports,
        language,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        `Unexpected triage service response (HTTP ${res.status}). Please refresh and try again.`
      );
    }

    const data = (await res.json()) as {
      decisions?: AiTriageDecision[];
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || `AI triage request failed (HTTP ${res.status}).`);
    }

    if (!Array.isArray(data.decisions)) {
      throw new Error('AI triage response did not include decision results.');
    }

    return data.decisions;
  };

  const handleRunBatchTriage = async () => {
    if (isBatchScoring || tickets.length === 0) return;
    setIsBatchScoring(true);
    setTriageError(null);
    try {
      const targetSlice = tickets.slice(0, 25);
      const decisions = await callTriageApi(
        targetSlice.map((tk) => ({
          id: tk.id,
          title: tk.title,
          description: tk.description,
          borough: tk.borough,
          address: tk.address,
          category: tk.category,
          confirmations: tk.confirmations,
          currentSeverity: tk.severity,
          currentAgency: tk.agency,
          createdAt: tk.createdAt,
        }))
      );

      setTriageDecisions((prev) => {
        const next = { ...prev };
        for (const d of decisions) {
          next[d.ticketId] = d;
        }
        return next;
      });
      setSortMode('priority_score');
      triggerToast(
        triageStrings.batchDoneToast.replace('{count}', String(decisions.length))
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to score tickets right now.';
      setTriageError(msg);
    } finally {
      setIsBatchScoring(false);
    }
  };

  const handleScoreSingleTicket = async (ticket: CivicTicket) => {
    if (scoringTicketIds[ticket.id]) return;
    setScoringTicketIds((prev) => ({ ...prev, [ticket.id]: true }));
    setTriageError(null);
    try {
      const decisions = await callTriageApi([
        {
          id: ticket.id,
          title: ticket.title,
          description: ticket.description,
          borough: ticket.borough,
          address: ticket.address,
          category: ticket.category,
          confirmations: ticket.confirmations,
          currentSeverity: ticket.severity,
          currentAgency: ticket.agency,
          createdAt: ticket.createdAt,
        },
      ]);
      if (decisions[0]) {
        setTriageDecisions((prev) => ({ ...prev, [ticket.id]: decisions[0] }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to score this ticket.';
      setTriageError(msg);
    } finally {
      setScoringTicketIds((prev) => ({ ...prev, [ticket.id]: false }));
    }
  };

  const handleScoreCustomReport = async (
    draft: SandboxReportDraft
  ): Promise<AiTriageDecision | null> => {
    setTriageError(null);
    try {
      const tempId = `SANDBOX-${Date.now()}`;
      const decisions = await callTriageApi([
        {
          id: tempId,
          title: draft.title,
          description: draft.description,
          borough: draft.borough,
          address: draft.address,
          confirmations: 1,
        },
      ]);
      return decisions[0] ?? null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to score sample report.';
      setTriageError(msg);
      return null;
    }
  };

  const handleAddSandboxToQueue = async (
    draft: SandboxReportDraft,
    decision: AiTriageDecision
  ) => {
    const bMeta = BOROUGH_DATA.find((b) => b.id === draft.borough) ?? BOROUGH_DATA[0];
    const mappedSeverity: CivicTicket['severity'] =
      decision.priorityLevel === 'Critical'
        ? 'Critical'
        : decision.priorityLevel === 'High'
        ? 'High'
        : 'Moderate';

    const outcome = await submitComplaint(
      {
        title: draft.title,
        description: draft.description || draft.title,
        borough: draft.borough,
        address: draft.address || `${bMeta.name}, NY`,
        category: inferCategoryFromDecision(decision),
        severity: mappedSeverity,
        lat: Number((bMeta.centerLat + (Math.random() - 0.5) * 0.01).toFixed(6)),
        lng: Number((bMeta.centerLng + (Math.random() - 0.5) * 0.01).toFixed(6)),
        locationVerificationSource: 'preset',
      },
      { skipWebhook: true }
    );

    const createdId = outcome?.ticket?.id;
    if (createdId) {
      assignTicketAgency(createdId, decision.recommendedAgency);
      setTriageDecisions((prev) => ({
        ...prev,
        [createdId]: {
          ...decision,
          ticketId: createdId,
        },
      }));
      triggerToast(triageStrings.addedToQueueToast);
    }
  };

  const handleApplyRecommendedAgency = (
    ticket: CivicTicket,
    decision: AiTriageDecision
  ) => {
    assignTicketAgency(ticket.id, decision.recommendedAgency);
    triggerToast(
      triageStrings.appliedActionToast
        .replace('{agency}', decision.recommendedAgency)
        .replace('{ticketId}', ticket.id)
    );
  };

  const handleAssignAgency = (ticket: CivicTicket, agency: string) => {
    assignTicketAgency(ticket.id, agency);
    triggerToast(
      isAr
        ? `تم تعيين جهة ${agency} للبلاغ ${ticket.id}`
        : `Assigned ${agency} to ticket ${ticket.id}`
    );
  };

  const handleSetStatus = (ticket: CivicTicket, nextStatus: CivicTicket['status']) => {
    updateTicketStatus(ticket.id, nextStatus);
    triggerToast(
      isAr
        ? `تم تحديث حالة البلاغ ${ticket.id} إلى "${localizeStatus(nextStatus, language)}"`
        : `Updated ${ticket.id} status to ${nextStatus}`
    );
  };

  const handleAssignFieldCrew = (ticket: CivicTicket) => {
    const agencyCode = normalizeAgencyCode(ticket.agency);
    assignTicketAgency(ticket.id, agencyCode);
    updateTicketStatus(ticket.id, 'Dispatched');
    triggerToast(
      isAr
        ? `تم إرسال الفريق الميداني (${agencyCode}) إلى البلاغ ${ticket.id}`
        : `Field crew assigned & dispatched (${agencyCode}) for ${ticket.id}`
    );
  };

  const handleExportDispatchPdf = () => {
    const rows = filteredTickets.map((tk) => {
      const sla = ticketSlaMap[tk.id] ?? computeTicketSla(tk);
      return {
        ticket: tk,
        slaStatus: sla.status,
        slaCountdown: `${sla.statusLabelEn} · ${sla.countdownLabelEn}`,
      };
    });
    const filterParts = [
      boroughFilter !== 'all' ? `Borough: ${boroughFilter}` : 'All Boroughs',
      statusFilter !== 'all' ? `Status: ${statusFilter}` : 'All Statuses',
      slaFilter !== 'all' ? `SLA: ${slaFilter}` : '',
    ].filter(Boolean);

    const fileName = downloadDispatchSummaryPdf(rows, {
      officialName: officialProfile?.fullName,
      agency: officialProfile?.agency,
      filterNote: filterParts.join(' · '),
    });
    triggerToast(
      isAr
        ? `تم تصدير ملخص العمليات ومستوى الخدمة SLA بصيغة PDF (${fileName})`
        : `Exported Official Dispatch & SLA Summary PDF (${fileName})`
    );
  };

  const handleExportSingleTicketPdf = async (ticket: CivicTicket) => {
    if (exportingTicketId) return;
    setExportingTicketId(ticket.id);
    try {
      const fileName = await downloadIncidentReportPdf(ticket);
      triggerToast(
        isAr
          ? `تم تحميل ملخص البلاغ ${ticket.id} (${fileName})`
          : `Downloaded incident dossier PDF (${fileName})`
      );
    } finally {
      setExportingTicketId(null);
    }
  };

  const handlePrintSummary = () => {
    window.print();
  };

  const handleMergePair = (pair: DuplicatePair) => {
    const ok = mergeDuplicateTickets(pair.primary.id, pair.duplicate.id);
    if (ok) {
      triggerToast(
        isAr
          ? `تم دمج البلاغ المكرر ${pair.duplicate.id} داخل ${pair.primary.id} (${pair.distanceM}م)`
          : `Merged duplicate ${pair.duplicate.id} into ${pair.primary.id} (${pair.distanceM}m apart)`
      );
    }
  };

  const handleSimulateNearbyDuplicate = async () => {
    const seed =
      tickets.find((tk) => tk.status !== 'Resolved' && tk.severity === 'Critical') ??
      tickets[0];
    if (!seed) return;
    await submitComplaint(
      {
        title: `${seed.title} (Neighbor Follow-Up)`,
        category: seed.category,
        borough: seed.borough,
        address: seed.address,
        lat: Number((seed.lat + 0.00055).toFixed(6)),
        lng: Number((seed.lng + 0.00048).toFixed(6)),
        severity: seed.severity,
        description: `Secondary resident call logged ~74m from ${seed.id} for 200m spatial triage demonstration.`,
        locationVerificationSource: 'map_pin',
      },
      { skipWebhook: true }
    );
    triggerToast(
      isAr
        ? `تم رصد بلاغ مكرر ضمن نطاق 200 متر بجوار ${seed.id} — جاهز للدمج.`
        : `Incoming duplicate detected ~74m from ${seed.id} — ready for 200m cluster merge.`
    );
  };

  const handleInspectOnMap = (ticketId: string) => {
    setFocusedHazardTicketId(ticketId);
    onNavigate('official_overview');
  };

  const handleApplyDispatchPreset = (preset: SavedFilterPresetDoc) => {
    const validBoroughs: Array<BoroughId | 'all'> = [
      'all',
      'manhattan',
      'brooklyn',
      'queens',
      'bronx',
      'staten_island',
    ];
    if (validBoroughs.includes(preset.borough as BoroughId | 'all')) {
      setBoroughFilter(preset.borough as BoroughId | 'all');
    }
    if (preset.statusFilter) {
      setStatusFilter(preset.statusFilter);
    }
    const validPriorities: Array<AiTriagePriority | 'all'> = [
      'all',
      'Critical',
      'High',
      'Medium',
      'Low',
    ];
    if (validPriorities.includes(preset.priorityFilter as AiTriagePriority | 'all')) {
      setPriorityFilter(preset.priorityFilter as AiTriagePriority | 'all');
    }
    const validSla: Array<SlaHealthStatus | 'all'> = [
      'all',
      'on_track',
      'at_risk',
      'breached',
      'resolved',
    ];
    if (validSla.includes(preset.slaFilter as SlaHealthStatus | 'all')) {
      setSlaFilter(preset.slaFilter as SlaHealthStatus | 'all');
    }
    const validSortModes: DispatchSortMode[] = [
      'priority_score',
      'confidence_score',
      'report_time',
    ];
    if (validSortModes.includes(preset.sortMode as DispatchSortMode)) {
      setSortMode(preset.sortMode as DispatchSortMode);
    }
    setSearchQuery(preset.searchQuery ?? '');
  };

  const handleSaveDispatchPreset = async (name: string): Promise<boolean> => {
    return saveFilterPreset({
      name,
      scope: 'official_dispatch',
      borough: boroughFilter,
      statusFilter,
      priorityFilter,
      slaFilter,
      sortMode,
      searchQuery,
    });
  };

  const handleToggleBookmark = async (ticket: CivicTicket) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    const aiDecision = triageDecisions[ticket.id];
    const priorityLevel = aiDecision
      ? aiDecision.priorityLevel
      : mapSeverityToPriority(ticket.severity);
    const priorityScore = aiDecision
      ? aiDecision.priorityScore
      : baseSeverityRank(ticket.severity);

    const outcome = await toggleTicketBookmark({
      ticketId: ticket.id,
      title: ticket.title,
      borough: ticket.borough,
      address: ticket.address,
      priorityLevel,
      priorityScore,
      agency: aiDecision?.recommendedAgency ?? ticket.agency,
      status: ticket.status,
      note: aiDecision?.rationale ?? '',
      savedRole: 'official',
    });

    if (outcome === 'added') {
      triggerToast(authStrings.bookmarkAddedToast);
    } else if (outcome === 'removed') {
      triggerToast(authStrings.bookmarkRemovedToast);
    }
  };

  const handleOpenUnmaskModal = (ticket: CivicTicket) => {
    setUnmaskReason(
      isAr
        ? 'الفريق الميداني بحاجة إلى توجيهات دقيقة للمدخل أو موقع الخطر'
        : 'Field crew needs exact street entrance / directions'
    );
    setUnmaskModalTicket(ticket);
  };

  const handleConfirmUnmask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unmaskModalTicket) return;
    const entry = requestReporterUnmask({
      ticketId: unmaskModalTicket.id,
      officialName: officialProfile?.fullName || 'Senior Operations Dispatcher',
      agency: officialProfile?.agency || unmaskModalTicket.agency,
      reason: unmaskReason,
    });
    if (entry) {
      setRevealedTicketIds((prev) => ({ ...prev, [unmaskModalTicket.id]: true }));
      setAuditPanelOpen(true);
      triggerToast(
        isAr
          ? `تم كشف بيانات التواصل للبلاغ ${unmaskModalTicket.id} وتسجيل الوصول في سجل التدقيق الأمني.`
          : `Unmasked reporter contact for ${unmaskModalTicket.id} — access logged in Privacy Audit Trail.`
      );
    }
    setUnmaskModalTicket(null);
  };

  const handleReMaskTicket = (ticketId: string) => {
    setRevealedTicketIds((prev) => ({ ...prev, [ticketId]: false }));
  };

  const boroughNameMap = Object.fromEntries(
    BOROUGH_DATA.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Feedback Toast */}
      {actionToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 end-5 z-50 max-w-sm rounded-xl border border-emerald-500/40 bg-[#0F172A]/95 backdrop-blur-xl text-white px-4 py-3 shadow-2xl flex items-center gap-3"
        >
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          <span className="text-xs font-medium flex-1">{actionToast}</span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notification'}
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Executive Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#059669] dark:text-[#10B981]">
            {isAr
              ? `العمليات البلدية المباشرة · خط أساس ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} سجل (${OFFICIAL_2026_CORE.shortTotalCompact}) · إغلاق ${OFFICIAL_2026_CORE.resolutionRatePct}% · متوسط ${OFFICIAL_2026_CORE.avgResolutionHrs} ساعة · SLA ${OFFICIAL_2026_CORE.slaCompliancePct}%`
              : `Municipal Operations Console · ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} Records (${OFFICIAL_2026_CORE.shortTotalCompact}) · ${OFFICIAL_2026_CORE.resolutionRatePct}% Closure · ${OFFICIAL_2026_CORE.avgResolutionHrs}h Avg · ${OFFICIAL_2026_CORE.slaCompliancePct}% SLA`}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {ui.dispatchTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {ui.dispatchSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handleExportDispatchPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/20 text-teal-800 dark:text-teal-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{ui.dispatchExportSummary}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة' : 'Print'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSimulateNearbyDuplicate()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? 'محاكاة بلاغ مكرر (200م)'
                : 'Simulate 200m Duplicate Call'}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Strip (Aggregated Metrics Only — Zero User Directory Clutter) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'حالات حرجة نشطة' : 'Active Critical Queue'}</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular text-rose-600 dark:text-rose-400">
            {queueStats.criticalActive}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {isAr ? 'أولوية قصوى للاستجابة' : 'Immediate agency escalation'}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'قيد المعالجة والتوجيه' : 'In Progress / Dispatched'}</span>
            <Clock className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0284C7] dark:text-[#38BDF8]">
            {queueStats.inProgressCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? `${queueStats.openCount} بانتظار التوجيه`
              : `${queueStats.openCount} awaiting dispatch`}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'بلاغات تم حلها' : 'Resolved Tickets'}</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#059669] dark:text-[#10B981]">
            {queueStats.resolvedCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {isAr ? 'مغلقة وموثقة في السجل' : 'Verified closure in ledger'}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {isAr ? `تكرارات ضمن ${mergeRadiusM}م` : `${mergeRadiusM}m Duplicate Clusters`}
            </span>
            <GitMerge className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular text-amber-600 dark:text-amber-400">
            {duplicatePairs.length}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {isAr ? 'فحص Haversine المكاني' : 'Live Haversine spatial scan'}
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 rounded-xl border border-emerald-500/25 dark:border-emerald-500/30 bg-white dark:bg-[#0F1624]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'المبلّغون الفريدون' : 'Unique Reporters'}</span>
            <Users className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-white">
            {verifiedActiveCitizensCount.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            {isAr
              ? 'عدد المُبلّغين المختلفين (وليس عدد البلاغات)'
              : 'Distinct reporters (not total ticket count)'}
          </p>
          <div className="mt-1 text-[11px] text-emerald-700 dark:text-[#10B981] flex items-center gap-1">
            <Lock className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {isAr ? 'إحصائية مجمّعة · الهوية مقنّعة' : 'Aggregated · PII masked'}
            </span>
          </div>
        </div>
      </div>

      {/* 200m Spatial Duplicate Merger Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0B1221]">
          <div className="flex items-center gap-2.5">
            <GitMerge className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {ui.dispatchDuplicateEngine}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'يرصد البلاغات القريبة جغرافياً لدمج التأكيدات ومنع إرسال فرق ميدانية مزدوجة.'
                  : 'Detects overlapping citizen reports via Haversine distance so dispatchers avoid sending duplicate crews.'}
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-[#090D16] border border-slate-300 dark:border-slate-800">
            {([200, 500] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setMergeRadiusM(r)}
                className={`px-3 py-1 text-xs font-mono-tabular font-semibold rounded-md transition-colors cursor-pointer ${
                  mergeRadiusM === r
                    ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {isAr ? `${r} م` : `${r}m`}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          {duplicatePairs.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <span>
                {isAr
                  ? `لا توجد بلاغات مكررة حالياً ضمن نطاق ${mergeRadiusM} متر. يمكنك محاكاة بلاغ مكرر لاختبار الدمج الفوري.`
                  : `No active duplicate pairs detected within ${mergeRadiusM}m. Use "Simulate 200m Duplicate Call" to test spatial merging live.`}
              </span>
              <button
                type="button"
                onClick={() => void handleSimulateNearbyDuplicate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-[#090D16] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GitMerge className="w-3.5 h-3.5" />
                <span>{isAr ? 'توليد زوج مكرر' : 'Generate Demo Pair'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {duplicatePairs.map((pair) => (
                <div
                  key={pair.id}
                  className="p-4 rounded-lg border border-amber-400/40 dark:border-amber-500/35 bg-amber-50/50 dark:bg-amber-950/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-w-0">
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-mono-tabular font-semibold text-[#059669] dark:text-[#10B981]">
                        {isAr ? 'البلاغ الرئيسي' : 'Primary Ticket'} · {pair.primary.id} ·{' '}
                        {pair.primary.confirmations} {ui.confirmations}
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                        {pair.primary.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {pair.primary.address} · {pair.primary.agency}
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-mono-tabular font-semibold text-amber-700 dark:text-amber-300">
                        {isAr ? 'بلاغ مكرر' : 'Duplicate Candidate'} · {pair.duplicate.id} ·{' '}
                        {isAr ? `على بُعد ${pair.distanceM} م` : `${pair.distanceM}m away`}
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 truncate">
                        {pair.duplicate.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {pair.duplicate.address} · {pair.duplicate.createdAt}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleMergePair(pair)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-[#090D16] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    <span>{ui.dispatchMergeBtn}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AI Triage — Sort, Score & Decide Panel */}
      <AiDispatchTriagePanel
        language={language}
        totalQueueCount={tickets.length}
        decisionsMap={triageDecisions}
        isBatchScoring={isBatchScoring}
        triageError={triageError}
        activePriorityFilter={priorityFilter}
        onFilterByPriority={setPriorityFilter}
        onRunBatchTriage={() => void handleRunBatchTriage()}
        onScoreCustomReport={handleScoreCustomReport}
        onAddSandboxToQueue={handleAddSandboxToQueue}
      />

      {/* Persistent Account Watchlist & Saved Dispatch Filter Presets */}
      <SavedWatchlistPresetsPanel
        language={language}
        scope="official_dispatch"
        showWatchlist={true}
        onInspectTicket={handleInspectOnMap}
        onApplyPreset={handleApplyDispatchPreset}
        onSaveCurrentPreset={handleSaveDispatchPreset}
        onToast={triggerToast}
      />

      {/* Real-Time Live Citizen Ledger */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {isAr
                  ? `سجل البلاغات الحية (${filteredTickets.length})`
                  : `Live Citizen Ledger (${filteredTickets.length} records)`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تحكم مباشر بتوجيه الوكالات وتحديث حالة الإنجاز لكل بلاغ.'
                  : 'Assign responding municipal agencies and update live ticket status inline.'}
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ui.dispatchSearchPlaceholder}
                className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
              />
            </div>

            <select
              aria-label={ui.explorerFilterBorough}
              value={boroughFilter}
              onChange={(e) => setBoroughFilter(e.target.value as BoroughId | 'all')}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              <option value="all">{ui.all5Boroughs}</option>
              {BOROUGH_DATA.map((b) => (
                <option key={b.id} value={b.id}>
                  {isAr ? b.nameAr : b.name}
                </option>
              ))}
            </select>

            <select
              aria-label={ui.dispatchAllStatuses}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              <option value="all">{ui.dispatchAllStatuses}</option>
              <option value="Open">{localizeStatus('Open', language)}</option>
              <option value="Dispatched">{localizeStatus('Dispatched', language)}</option>
              <option value="In Progress">{localizeStatus('In Progress', language)}</option>
              <option value="Resolved">{localizeStatus('Resolved', language)}</option>
            </select>

            <select
              aria-label={triageStrings.filterPriorityAll}
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as AiTriagePriority | 'all')
              }
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              <option value="all">{triageStrings.filterPriorityAll}</option>
              <option value="Critical">{triageStrings.priorities.Critical}</option>
              <option value="High">{triageStrings.priorities.High}</option>
              <option value="Medium">{triageStrings.priorities.Medium}</option>
              <option value="Low">{triageStrings.priorities.Low}</option>
            </select>

            <div className="relative inline-flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] absolute start-2.5 pointer-events-none" />
              <select
                aria-label={triageStrings.sortByLabel}
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as DispatchSortMode)}
                className="ps-8 pe-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-500/40 bg-sky-500/10 text-[#0F172A] dark:text-white"
              >
                <option value="priority_score">{triageStrings.sortPriorityDesc}</option>
                <option value="confidence_score">{triageStrings.sortConfidenceDesc}</option>
                <option value="report_time">{triageStrings.sortReportTime}</option>
              </select>
            </div>

            <select
              aria-label={ui.dispatchAllSla}
              value={slaFilter}
              onChange={(e) => setSlaFilter(e.target.value as SlaHealthStatus | 'all')}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
            >
              <option value="all">{ui.dispatchAllSla}</option>
              <option value="on_track">{isAr ? 'ضمن المسار (<85%)' : 'On Track (<85%)'}</option>
              <option value="at_risk">{isAr ? 'معرض للخطر (85–100%)' : 'At Risk (85–100%)'}</option>
              <option value="breached">{isAr ? 'تجاوز SLA' : 'SLA Breached'}</option>
              <option value="resolved">{isAr ? 'تم الالتزام (مغلق)' : 'SLA Met (Closed)'}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 text-start font-medium">
                  {isAr ? 'البلاغ والتصنيف' : 'Ticket & Incident'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {triageStrings.colAiTriage}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {isAr ? 'الموقع والحي' : 'Location & Borough'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {isAr ? 'المُبلِّغ (خصوصية مقنّعة)' : 'Reporter (Privacy Masked)'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {isAr ? 'تعيين الجهة' : 'Assign Agency'}
                </th>
                <th className="py-3 px-4 text-start font-medium">
                  {isAr ? 'الحالة والعد التنازلي لـ SLA' : 'Status & SLA Countdown'}
                </th>
                <th className="py-3 px-4 text-end font-medium print:hidden">
                  {isAr ? 'إجراءات سريعة' : 'Quick Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-slate-500 dark:text-slate-400"
                  >
                    {isAr
                      ? 'لا توجد بلاغات مطابقة لمرشحات البحث الحالية.'
                      : 'No tickets match the active search and filter criteria.'}
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => {
                  const decision = triageDecisions[ticket.id];
                  const isRowScoring = Boolean(scoringTicketIds[ticket.id]);
                  const activeAgencyCode = normalizeAgencyCode(ticket.agency);
                  const isResolved = ticket.status === 'Resolved';
                  const isDispatched = ticket.status === 'Dispatched';
                  const isInProgress = ticket.status === 'In Progress';
                  const sla = ticketSlaMap[ticket.id] ?? computeTicketSla(ticket);
                  const slaBadgeClass =
                    sla.status === 'breached'
                      ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                      : sla.status === 'at_risk'
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#10B981]';
                  const severityTextClass =
                    ticket.severity === 'Critical'
                      ? 'text-rose-600 dark:text-rose-400 font-bold'
                      : ticket.severity === 'High'
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-[#0284C7] dark:text-[#38BDF8] font-medium';

                  const statusTextClass =
                    ticket.status === 'Resolved'
                      ? 'text-[#059669] dark:text-[#10B981]'
                      : ticket.status === 'In Progress' || ticket.status === 'Dispatched'
                      ? 'text-[#0284C7] dark:text-[#38BDF8]'
                      : 'text-amber-600 dark:text-amber-400';

                  return (
                    <tr
                      key={ticket.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 max-w-[300px]">
                        <div className="flex items-start gap-3">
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
                              className="relative w-11 h-11 rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0 cursor-pointer"
                              title={ui.viewAttachedPhoto}
                            >
                              <img
                                src={ticket.evidencePreviewUrl}
                                alt={ticket.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-0.5 end-0.5 p-0.5 rounded bg-black/70 text-white">
                                <ImageIcon className="w-2.5 h-2.5" />
                              </span>
                            </button>
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                                {ticket.id}
                              </span>
                              <span>·</span>
                              <span className={severityTextClass}>
                                {localizeSeverity(ticket.severity, language)}
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular">
                                {ticket.confirmations}×
                              </span>
                            </div>
                            <div className="font-semibold text-[#0F172A] dark:text-white leading-snug">
                              {ticket.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {isAr
                                ? CATEGORY_META[ticket.category].labelAr
                                : CATEGORY_META[ticket.category].label}{' '}
                              · {ticket.createdAt}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* AI Triage Score, Sector, Confidence, Rationale & Recommended Agency */}
                      <td className="py-3.5 px-4 min-w-[260px] max-w-[320px]">
                        {decision ? (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold ${getPriorityBadgeClasses(
                                  decision.priorityLevel
                                )}`}
                              >
                                <span>{triageStrings.priorities[decision.priorityLevel]}</span>
                                <span className="font-mono-tabular">
                                  · {decision.priorityScore}
                                </span>
                              </span>

                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[10px] font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                                <Gauge className="w-2.5 h-2.5 text-[#38BDF8]" />
                                <span>{decision.confidenceScore}%</span>
                              </span>
                            </div>

                            <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              {triageStrings.sectors[decision.serviceSector]}
                            </div>

                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {decision.rationale}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-[#10B981]">
                                <Building2 className="w-2.5 h-2.5 shrink-0" />
                                <span>{decision.recommendedAgency}</span>
                              </span>

                              {activeAgencyCode === decision.recommendedAgency ? (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-[#10B981]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{triageStrings.agencyAppliedBadge}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyRecommendedAgency(ticket, decision)
                                  }
                                  className="px-2 py-0.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-[10px] font-bold text-[#0284C7] dark:text-[#38BDF8] transition-colors cursor-pointer"
                                >
                                  {triageStrings.applyAgencyBtn}
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${getPriorityBadgeClasses(
                                mapSeverityToPriority(ticket.severity)
                              )}`}
                            >
                              {triageStrings.priorities[mapSeverityToPriority(ticket.severity)]}
                            </span>
                            <div>
                              <button
                                type="button"
                                disabled={isRowScoring || isBatchScoring}
                                onClick={() => void handleScoreSingleTicket(ticket)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#10B981]/40 bg-[#10B981]/10 hover:bg-[#10B981]/20 text-[11px] font-bold text-[#059669] dark:text-[#10B981] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {isRowScoring ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3" />
                                )}
                                <span>
                                  {isRowScoring
                                    ? triageStrings.scoringRowBtn
                                    : triageStrings.scoreRowBtn}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-[230px]">
                        <div className="font-medium text-[#0F172A] dark:text-slate-200">
                          {boroughNameMap[ticket.borough] ?? ticket.borough}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {ticket.address}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInspectOnMap(ticket.id)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>{isAr ? 'عرض على الخريطة' : 'Inspect on Map'}</span>
                        </button>
                      </td>

                      {/* Privacy-by-Design Smart Masked Reporter Cell */}
                      <td className="py-3.5 px-4 min-w-[215px] max-w-[250px]">
                        {(() => {
                          const isAnon = Boolean(ticket.isAnonymous);
                          const isRevealed =
                            !isAnon &&
                            Boolean(revealedTicketIds[ticket.id]) &&
                            Boolean(ticket.reporterContact);
                          const hasPriorAudit = contactAccessLogs.some(
                            (log) => log.ticketId === ticket.id
                          );
                          const rawAlias =
                            ticket.reporterAlias || 'Verified Citizen #CP-8492';
                          const aliasLabel = isAnon
                            ? isAr
                              ? 'مُبلِّغ مجهول الهوية'
                              : 'Anonymous Reporter'
                            : isAr
                            ? rawAlias.replace('Verified Citizen', 'مواطن موثّق')
                            : rawAlias;

                          return (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                {isAnon ? (
                                  <Shield className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                                )}
                                <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white truncate">
                                  {aliasLabel}
                                </span>
                              </div>

                              {/* Compact Trust / Privacy Badge */}
                              <div className="flex flex-wrap items-center gap-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                    isAnon
                                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                      : ticket.reporterTrustTier === 'trusted_steward'
                                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#10B981]'
                                      : 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-[#38BDF8]'
                                  }`}
                                >
                                  {isAnon
                                    ? isAr
                                      ? 'درع الخصوصية · بلا PII'
                                      : 'Trust Shield · Anonymous'
                                    : ticket.reporterTrustTier === 'trusted_steward'
                                    ? isAr
                                      ? 'شارة الثقة · مراقب حي موثّق'
                                      : 'Trust Badge · Civic Steward'
                                    : isAr
                                    ? 'شارة الثقة · مواطن موثّق'
                                    : 'Trust Badge · Verified ID'}
                                </span>
                                {hasPriorAudit && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                    <FileCheck2 className="w-2.5 h-2.5 text-[#38BDF8]" />
                                    <span>{isAr ? 'مُسجّل' : 'Audited'}</span>
                                  </span>
                                )}
                              </div>

                              {/* Revealed Contact Box OR Audited Unmask Trigger */}
                              {isAnon ? (
                                <div className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                                  <Lock className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isAr
                                      ? 'مجهول — الكشف معطّل'
                                      : 'Anonymous — Contact Protected'}
                                  </span>
                                </div>
                              ) : isRevealed && ticket.reporterContact ? (
                                <div className="p-2 rounded-md border border-sky-500/35 bg-sky-50/70 dark:bg-sky-950/30 space-y-1 text-[11px]">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#0F172A] dark:text-white truncate">
                                      {ticket.reporterContact.fullName}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleReMaskTicket(ticket.id)}
                                      className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white cursor-pointer shrink-0"
                                      title={isAr ? 'إعادة حجب بيانات التواصل' : 'Re-mask contact info'}
                                    >
                                      <EyeOff className="w-3 h-3" />
                                      <span>{isAr ? 'إخفاء' : 'Mask'}</span>
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-mono-tabular">
                                    <Phone className="w-3 h-3 text-[#10B981] shrink-0" />
                                    <span>{ticket.reporterContact.phone}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 truncate">
                                    <Mail className="w-3 h-3 text-[#38BDF8] shrink-0" />
                                    <span className="truncate">
                                      {ticket.reporterContact.email}
                                    </span>
                                  </div>
                                </div>
                              ) : !isResolved ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenUnmaskModal(ticket)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] hover:border-[#38BDF8]/60 hover:text-[#0284C7] dark:hover:text-[#38BDF8] text-[10px] font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isAr
                                      ? 'طلب بيانات التواصل / كشف'
                                      : 'Request Contact Info / Unmask'}
                                  </span>
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400">
                                  {isAr
                                    ? 'مغلق — الهوية محجوبة'
                                    : 'Closed — Identity stays masked'}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <select
                            aria-label={isAr ? `تعيين الجهة للبلاغ ${ticket.id}` : `Assign agency for ${ticket.id}`}
                            value={activeAgencyCode}
                            onChange={(e) => handleAssignAgency(ticket, e.target.value)}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white cursor-pointer"
                          >
                            {MUNICIPAL_AGENCIES.map((ag) => (
                              <option key={ag.code} value={ag.code}>
                                {ag.code}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate max-w-[140px]">
                          {ticket.agency}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className={`font-bold ${statusTextClass}`}>
                          {localizeStatus(ticket.status, language)}
                        </div>
                        <div
                          className={`mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-semibold ${slaBadgeClass}`}
                          title={
                            isAr
                              ? `الهدف الزمني SLA: ${sla.targetHours} ساعة (انقضى ${sla.consumedPct}%)`
                              : `SLA Target: ${sla.targetHours}h (${sla.consumedPct}% elapsed)`
                          }
                        >
                          {sla.status === 'breached' ? (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          ) : sla.status === 'resolved' ? (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          <span>{isAr ? sla.statusLabelAr : sla.statusLabelEn}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {isAr ? sla.countdownLabelAr : sla.countdownLabelEn}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 print:hidden">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            disabled={isDispatched || isResolved}
                            onClick={() => handleAssignFieldCrew(ticket)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-default ${
                              isDispatched
                                ? 'border-teal-500/45 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                                : 'border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/20 text-teal-800 dark:text-teal-300'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>
                              {isDispatched
                                ? isAr
                                  ? 'تم توجيه الفريق'
                                  : 'Crew Assigned'
                                : isAr
                                ? 'توجيه فريق ميداني'
                                : 'Assign Field Crew'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isInProgress || isResolved}
                            onClick={() => handleSetStatus(ticket, 'In Progress')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-default ${
                              isInProgress
                                ? 'border-[#38BDF8]/40 bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8]'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#38BDF8] hover:text-[#0284C7] dark:hover:text-[#38BDF8]'
                            }`}
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>{isAr ? 'قيد المعالجة' : 'In Progress'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isResolved}
                            onClick={() => handleSetStatus(ticket, 'Resolved')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-default ${
                              isResolved
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-[#059669] dark:text-[#10B981]'
                                : 'border-emerald-600/40 bg-[#10B981] hover:bg-[#059669] text-[#06130E]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تم الحل' : 'Resolved'}</span>
                          </button>

                          {(() => {
                            const bookmarked = isTicketBookmarked(ticket.id);
                            return (
                              <button
                                type="button"
                                onClick={() => void handleToggleBookmark(ticket)}
                                title={
                                  bookmarked
                                    ? authStrings.bookmarkedBtn
                                    : authStrings.bookmarkBtn
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                                  bookmarked
                                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300'
                                }`}
                              >
                                {bookmarked ? (
                                  <BookmarkCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Bookmark className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {bookmarked
                                    ? authStrings.bookmarkedBtn
                                    : authStrings.bookmarkBtn}
                                </span>
                              </button>
                            );
                          })()}

                          <button
                            type="button"
                            disabled={exportingTicketId === ticket.id}
                            onClick={() => void handleExportSingleTicketPdf(ticket)}
                            title={
                              isAr
                                ? 'تصدير ملخص البلاغ بصيغة PDF'
                                : 'Export ticket summary as PDF'
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:border-slate-400 hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Privacy-by-Design Unmask Access Audit Log */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden">
        <button
          type="button"
          onClick={() => setAuditPanelOpen((prev) => !prev)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0B1221] hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer text-start"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCheck2 className="w-4 h-4 text-[#10B981] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <span>
                  {isAr
                    ? 'سجل تدقيق الوصول لبيانات المواطنين'
                    : 'Privacy-by-Design Contact Access Audit Trail'}
                </span>
                <span className="px-2 py-0.5 rounded font-mono-tabular text-[10px] bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {contactAccessLogs.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isAr
                  ? 'يُوثَّق كل إجراء كشف لبيانات التواصل لضمان عدم التحيز وحماية خصوصية المبلّغين.'
                  : 'Every field-team contact unmask request is permanently timestamped and audited for accountability.'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] shrink-0">
            {auditPanelOpen
              ? isAr
                ? 'إخفاء السجل'
                : 'Hide Log'
              : isAr
              ? 'عرض السجل'
              : 'Show Log'}
          </span>
        </button>

        {auditPanelOpen && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800">
            {contactAccessLogs.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>
                  {isAr
                    ? 'لم يتم كشف أي بيانات شخصية بعد. جميع هويات المواطنين مقنّعة افتراضياً.'
                    : 'Zero personal identities unmasked in this session. All citizen names remain masked by default.'}
                </span>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {contactAccessLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                          {entry.ticketId}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono-tabular font-medium text-[#0F172A] dark:text-white">
                          {entry.reporterAlias}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-[11px] text-emerald-700 dark:text-[#10B981] font-medium">
                          {entry.officialName} ({entry.agency})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {isAr ? 'سبب الوصول:' : 'Field Reason:'} {entry.reason}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                      {entry.accessedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Audited Contact Unmask Modal */}
      {unmaskModalTicket && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setUnmaskModalTicket(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmUnmask}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-xl border border-slate-700 bg-[#0F1624] text-white overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-bold">
                  {isAr
                    ? 'طلب كشف بيانات التواصل (إجراء مسجّل أمنياً)'
                    : 'Audited Contact Info Request / Unmask'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUnmaskModalTicket(null)}
                aria-label={isAr ? 'إغلاق نافذة كشف البيانات' : 'Close unmask dialog'}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-[#090D16] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[#38BDF8] font-semibold">
                    {unmaskModalTicket.id}
                  </span>
                  <span className="font-mono-tabular text-[#10B981]">
                    {unmaskModalTicket.reporterAlias}
                  </span>
                </div>
                <div className="text-slate-300 font-medium">
                  {unmaskModalTicket.title}
                </div>
                <div className="text-[11px] text-slate-400">
                  {unmaskModalTicket.address}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {isAr
                    ? 'مبرّر الوصول الميداني (مطلوب لتسجيل التدقيق):'
                    : 'Operational Field Justification (Required for Audit Log):'}
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    isAr
                      ? 'الفريق الميداني بحاجة إلى توجيهات دقيقة للمدخل أو موقع الخطر'
                      : 'Field crew needs exact street entrance / directions',
                    isAr
                      ? 'التحقق العاجل من خطر يهدد السلامة العامة في الموقع'
                      : 'Clarify active life-safety hazard with caller',
                    isAr
                      ? 'تنسيق فتح بوابة أو الوصول إلى المرفق مع المُبلّغ'
                      : 'Coordinate utility gate / building access',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setUnmaskReason(preset)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] transition-colors cursor-pointer ${
                        unmaskReason === preset
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                          : 'border-slate-700 bg-[#090D16] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  required
                  value={unmaskReason}
                  onChange={(e) => setUnmaskReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-[#090D16] text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                />
              </div>

              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-200 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {isAr
                    ? `سيتم تسجيل هذا الإجراء باسم ${officialProfile?.fullName || 'مسؤول العمليات'} (${officialProfile?.agency || unmaskModalTicket.agency}) مع الطابع الزمني.`
                    : `This access will be permanently logged under ${officialProfile?.fullName || 'Duty Dispatcher'} (${officialProfile?.agency || unmaskModalTicket.agency}) with an audit timestamp.`}
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-800 bg-[#0B1221] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnmaskModalTicket(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!unmaskReason.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {isAr ? 'تأكيد وكشف بيانات التواصل' : 'Authorize & Log Access'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Photo Evidence Lightbox */}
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
                aria-label={isAr ? 'إغلاق معاينة الصورة' : 'Close photo preview'}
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
};
