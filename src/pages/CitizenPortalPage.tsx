import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  MapPin,
  GitMerge,
  PlusCircle,
  Trash2,
  CheckCircle2,
  Shield,
  FileDown,
  Loader2,
  Maximize2,
  Minimize2,
  Sparkles,
  CloudUpload,
  X,
  ZoomIn,
  Clock,
  Building2,
  ThumbsUp,
  AlertTriangle,
  Home,
  ShieldCheck,
  EyeOff,
  Lock,
  LocateFixed,
  Camera,
  ImagePlus,
  ScanEye,
  Video,
  Languages,
} from 'lucide-react';
import {
  AppRole,
  BoroughId,
  CivicTicket,
  DispatchInboxMessage,
  IncidentCategory,
  Language,
  SafetyBadge,
  UserProfile,
} from '../types';
import {
  BOROUGH_DATA,
  CATEGORY_META,
  NYC_ADDRESS_PRESETS,
  haversineMeters,
} from '../data/nycData';
import {
  CATEGORY_TO_SECTOR_DEFAULTS,
  COMPLAINT_TYPE_CATALOG,
  GOOGLE_SHEET_WEBHOOK_URL,
  GoogleSheet311Payload,
  normalizeBoroughToEnglish,
  SERVICE_SECTORS,
  ServiceSector,
  SheetSyncResult,
} from '../data/cityPulseData';
import {
  inferBoroughFromNycAddress,
  isTicketWithinLast24Hours,
  predictHistoricalResolution,
} from '../data/civicFeaturesData';
import { TRANSLATIONS, localizeSeverity, localizeStatus } from '../i18n';
import { useCityData } from '../context/CityDataContext';
import { CITIZEN_2026_CORE } from '../data/citizen2026Baseline';
import GameApp from '../game/GameApp';
import { GpsLocationMode, IncidentPinMap } from '../components/IncidentPinMap';
import {
  PrimaryCivicSector,
  VoiceComplaintRecorder,
  VoiceTranscriptionResult,
} from '../components/VoiceComplaintRecorder';
import { AutomatedDispatchCard } from '../components/AutomatedDispatchCard';
import {
  downloadIncidentReportPdf,
  IncidentPdfOptions,
} from '../utils/generateIncidentPdf';
import { compressImageToDataUrl } from '../utils/compressImage';
import { normalizeReportTextToEnglish } from '../utils/normalizeReportText';

interface CitizenPortalPageProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey: boolean;
  activeRole: AppRole;
  activeTab: 'report' | 'academy';
  onTabChange: (tab: 'report' | 'academy') => void;
  tickets: CivicTicket[];
  badges: SafetyBadge[];
  userProfile?: UserProfile;
  initialMissionId?: number;
  onMergeTicket: (ticketId: string) => void;
  onCompleteMission: (missionId: number, score: number) => void;
}

const PRIMARY_SECTOR_LABELS_AR: Record<PrimaryCivicSector, string> = {
  'Water & Sewer': 'المياه والصرف الصحي',
  'Roads & Traffic': 'الطرق والمرور',
  'Housing & Buildings': 'الإسكان والمباني',
  'Public Health & Environment': 'الصحة العامة والبيئة',
};

const AGENCY_FULL_NAMES: Record<string, { en: string; ar: string }> = {
  DEP: {
    en: 'DEP — Dept. of Environmental Protection',
    ar: 'DEP — هيئة المياه والصرف والبيئة',
  },
  DOT: {
    en: 'DOT — Dept. of Transportation',
    ar: 'DOT — هيئة الطرق والنقل',
  },
  DSNY: {
    en: 'DSNY — Dept. of Sanitation',
    ar: 'DSNY — هيئة النظافة العامة',
  },
  HPD: {
    en: 'HPD — Housing Preservation & Dev.',
    ar: 'HPD — هيئة الإسكان والمباني',
  },
  NYPD: {
    en: 'NYPD — Police Dept. Precinct Desk',
    ar: 'NYPD — مركز شرطة نيويورك الأقرب',
  },
  FDNY: {
    en: 'FDNY — Fire & HazMat Command',
    ar: 'FDNY — الإطفاء والطوارئ',
  },
  ConEd: {
    en: 'ConEd — Emergency Electrical / Gas',
    ar: 'ConEd — طوارئ الكهرباء والغاز',
  },
  DPR: {
    en: 'DPR — NYC Parks & Recreation',
    ar: 'DPR — هيئة الحدائق والمنتزهات',
  },
  TLC: {
    en: 'TLC — Taxi & Limousine Commission',
    ar: 'TLC — هيئة النقل وسيارات الأجرة',
  },
};

function mapCategoryToPrimarySector(
  category: IncidentCategory,
  serviceSector?: ServiceSector
): PrimaryCivicSector {
  if (category === 'flooded_manhole') return 'Water & Sewer';
  if (
    category === 'housing_heat' ||
    category === 'gas_leak' ||
    category === 'fire_smoke' ||
    serviceSector === 'Housing & Buildings'
  ) {
    return 'Housing & Buildings';
  }
  if (
    category === 'sanitation' ||
    category === 'noise_complaint' ||
    category === 'park_hazards' ||
    serviceSector === 'Public Health & Environment'
  ) {
    return 'Public Health & Environment';
  }
  return 'Roads & Traffic';
}

export const CitizenPortalPage: React.FC<CitizenPortalPageProps> = ({
  language,
  darkMode,
  hasMapsKey,
  activeRole,
  activeTab,
  onTabChange,
  tickets,
  userProfile,
  onMergeTicket,
  onCompleteMission,
}) => {
  const t = TRANSLATIONS[language];
  const { submitComplaint, mergeTicket, metrics, citizenLocation } = useCityData();
  const isOfficialOrResearcher =
    activeRole === 'official' || activeRole === 'researcher';

  const [category, setCategory] = useState<IncidentCategory>('electrical_wire');
  const [serviceSector, setServiceSector] = useState<ServiceSector>(
    CATEGORY_TO_SECTOR_DEFAULTS.electrical_wire.serviceSector
  );
  const [complaintType, setComplaintType] = useState<string>(
    CATEGORY_TO_SECTOR_DEFAULTS.electrical_wire.complaintType
  );
  const [borough, setBorough] = useState<BoroughId>('queens');
  const [address, setAddress] = useState<string>(NYC_ADDRESS_PRESETS[0].address);
  const [zipCode, setZipCode] = useState<string>('11368');
  const [landmark, setLandmark] = useState<string>('');
  const [lat, setLat] = useState<number>(NYC_ADDRESS_PRESETS[0].lat);
  const [lng, setLng] = useState<number>(NYC_ADDRESS_PRESETS[0].lng);
  const [gpsMode, setGpsMode] = useState<GpsLocationMode>('preset');
  const [gpsDetecting, setGpsDetecting] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const gpsRequestIdRef = useRef<number>(0);
  const languageRef = useRef<Language>(language);
  languageRef.current = language;
  const [usedSavedHomeAddress, setUsedSavedHomeAddress] = useState<boolean>(false);
  const [title, setTitle] = useState<string>(
    'Sparking utility wire overhanging wet curb'
  );
  const [description, setDescription] = useState<string>(
    'Primary overhead line drooping near storm puddle at bus stop corner.'
  );
  const [severity, setSeverity] = useState<'Critical' | 'High' | 'Moderate'>('Critical');
  const [submitAnonymously, setSubmitAnonymously] = useState<boolean>(false);
  const [aiTranscribedInfo, setAiTranscribedInfo] = useState<{
    detectedLanguage: 'ar' | 'en';
    category: IncidentCategory;
    primarySector: PrimaryCivicSector;
    nearestAgency: string;
    severity: 'Critical' | 'High' | 'Moderate';
  } | null>(null);
  const [visionAnalyzing, setVisionAnalyzing] = useState<boolean>(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const aiEnglishPairRef = useRef<{
    rawTitle: string;
    rawDescription: string;
    enTitle: string;
    enDescription: string;
  } | null>(null);
  const [visionResult, setVisionResult] = useState<{
    complaintType: string;
    category: IncidentCategory;
    serviceSector: ServiceSector;
    responsibleAgency: string;
    severity: 'Low' | 'Moderate' | 'High' | 'Critical';
    confidenceScore: number;
    isCivicHazard: boolean;
    incidentTitle: string;
    additionalDetails: string;
    confidenceNote?: string;
    model?: string;
    previewDataUrl: string;
  } | null>(null);
  const [visionReviewed, setVisionReviewed] = useState<boolean>(false);
  const [cameraModalOpen, setCameraModalOpen] = useState<boolean>(false);
  const [cameraStarting, setCameraStarting] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraModalOpenRef = useRef<boolean>(false);

  const [dragActive, setDragActive] = useState(false);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [evidenceUrl, setEvidenceUrl] = useState<string | null>(null);
  const [evidenceFileName, setEvidenceFileName] = useState<string | null>(null);
  const [evidenceSizeKb, setEvidenceSizeKb] = useState<number | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    ticketId: string;
    title: string;
    address: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);
  const [syncToast, setSyncToast] = useState<{
    ticketId: string;
    syncResult: SheetSyncResult;
  } | null>(null);
  const [lastSubmittedReceipt, setLastSubmittedReceipt] = useState<{
    ticket: CivicTicket;
    wasMergedDuplicate?: boolean;
    mergedDistanceMeters?: number;
    syncResult?: SheetSyncResult;
  } | null>(null);
  const [duplicatePromptMatch, setDuplicatePromptMatch] = useState<{
    ticket: CivicTicket;
    distanceM: number;
  } | null>(null);
  const [latestDispatchConfirmation, setLatestDispatchConfirmation] =
    useState<DispatchInboxMessage | null>(null);
  const [exportingTicketId, setExportingTicketId] = useState<string | null>(null);
  const [isGameFullscreen, setIsGameFullscreen] = useState<boolean>(false);
  const gameContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onFullscreenChange = () => {
      const nativeActive = Boolean(document.fullscreenElement);
      setIsGameFullscreen((prev) => (nativeActive ? true : prev && !document.fullscreenEnabled ? prev : nativeActive));
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (activeTab !== 'academy') return;
    const el = gameContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    observer.observe(el);
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
    return () => observer.disconnect();
  }, [activeTab, isGameFullscreen]);

  const toggleGameFullscreen = async () => {
    const el = gameContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement && !isGameFullscreen) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          setIsGameFullscreen(true);
        } else {
          setIsGameFullscreen(true);
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
        setIsGameFullscreen(false);
      }
    } catch {
      setIsGameFullscreen((prev) => !prev);
    }
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
  };

  // 200m Geospatial Duplicate Detector (for live map visualization & right-hand panel)
  const nearbyDuplicate = useMemo(() => {
    let bestMatch: { ticket: CivicTicket; distanceM: number } | null = null;
    for (const tk of tickets) {
      if (tk.category !== category) continue;
      const d = haversineMeters(lat, lng, tk.lat, tk.lng);
      if (d <= 200 && (!bestMatch || d < bestMatch.distanceM)) {
        bestMatch = { ticket: tk, distanceM: d };
      }
    }
    return bestMatch;
  }, [tickets, category, lat, lng]);

  // Smart Duplicate Prevention Check: matching category within 150m submitted in last 24 hours
  const smartDuplicate150m = useMemo(() => {
    let bestMatch: { ticket: CivicTicket; distanceM: number } | null = null;
    for (const tk of tickets) {
      if (tk.category !== category) continue;
      if (!isTicketWithinLast24Hours(tk)) continue;
      const d = haversineMeters(lat, lng, tk.lat, tk.lng);
      if (d <= 150 && (!bestMatch || d < bestMatch.distanceM)) {
        bestMatch = { ticket: tk, distanceM: d };
      }
    }
    return bestMatch;
  }, [tickets, category, lat, lng]);

  // Historical ETA & Agency Predictor (dynamically computed on Borough + Category change)
  const historicalPrediction = useMemo(
    () => predictHistoricalResolution(category, borough),
    [category, borough]
  );

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setConfirmationMsg('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file, 800, 0.78);
      setEvidenceUrl(compressed.dataUrl);
      setEvidenceFileName(file.name);
      setEvidenceSizeKb(compressed.sizeKb);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        setEvidenceUrl(String(reader.result));
        setEvidenceFileName(file.name);
        setEvidenceSizeKb(Math.max(1, Math.round(file.size / 1024)));
      };
      reader.readAsDataURL(file);
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleAttachSamplePhoto = async () => {
    const samplePath = '/src/assets/images/nyc_field_dispatch_1795028061150.jpg';
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(samplePath, 800, 0.78);
      setEvidenceUrl(compressed.dataUrl);
      setEvidenceFileName('nyc_street_evidence_sample.jpg');
      setEvidenceSizeKb(compressed.sizeKb);
    } catch {
      setEvidenceUrl(samplePath);
      setEvidenceFileName('nyc_street_evidence_sample.jpg');
      setEvidenceSizeKb(284);
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handlePresetChange = (idx: number) => {
    const preset = NYC_ADDRESS_PRESETS[idx];
    if (!preset) return;
    setBorough(preset.borough);
    setAddress(preset.address);
    setZipCode('');
    setLat(preset.lat);
    setLng(preset.lng);
    setGpsMode('preset');
    setUsedSavedHomeAddress(false);
    setCategory(preset.categoryHint);
    const mapped = CATEGORY_TO_SECTOR_DEFAULTS[preset.categoryHint];
    setServiceSector(mapped.serviceSector);
    setComplaintType(mapped.complaintType);
    setSeverity(CATEGORY_META[preset.categoryHint].defaultSeverity);
    setAiTranscribedInfo(null);
    setConfirmationMsg(null);
  };

  const handleUseSavedHomeAddress = () => {
    if (!citizenLocation.homeConfigured || !citizenLocation.homeAddress.trim()) {
      return;
    }
    setBorough(citizenLocation.homeBorough);
    setAddress(citizenLocation.homeAddress);
    setZipCode(citizenLocation.homeZipCode || '');
    setLat(citizenLocation.homeLat);
    setLng(citizenLocation.homeLng);
    setGpsMode('map_pin');
    setUsedSavedHomeAddress(true);
    setGpsStatus(null);
    setConfirmationMsg(null);
  };

  const handleGetMyGpsLocation = () => {
    const activeLang = languageRef.current;
    setGpsStatus(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus({
        type: 'error',
        text:
          activeLang === 'ar'
            ? 'متصفحك لا يدعم تحديد الموقع الجغرافي (GPS).'
            : 'Geolocation is not supported by your browser.',
      });
      return;
    }

    const requestId = ++gpsRequestIdRef.current;
    setGpsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (gpsRequestIdRef.current !== requestId) return;

        const nextLat = Number(position.coords.latitude.toFixed(6));
        const nextLng = Number(position.coords.longitude.toFixed(6));
        const withinNyc =
          nextLat >= 40.4774 &&
          nextLat <= 40.9176 &&
          nextLng >= -74.2591 &&
          nextLng <= -73.7004;

        setLat(nextLat);
        setLng(nextLng);
        setGpsMode(withinNyc ? 'live_nyc' : 'live_outside_nyc');
        setUsedSavedHomeAddress(false);

        let resolvedAddress = '';
        let resolvedZip = '';

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${nextLat}&lon=${nextLng}`,
            {
              headers: {
                Accept: 'application/json',
              },
            }
          );
          if (response.ok) {
            const data = (await response.json()) as {
              display_name?: string;
              address?: {
                house_number?: string;
                road?: string;
                pedestrian?: string;
                footway?: string;
                neighbourhood?: string;
                suburb?: string;
                city?: string;
                town?: string;
                village?: string;
                municipality?: string;
                county?: string;
                state?: string;
                postcode?: string;
              };
            };

            const addr = data?.address;
            const streetPart = [
              addr?.house_number,
              addr?.road ||
                addr?.pedestrian ||
                addr?.footway ||
                addr?.neighbourhood,
            ]
              .filter(Boolean)
              .join(' ')
              .trim();
            const cityPart =
              addr?.city ||
              addr?.town ||
              addr?.village ||
              addr?.municipality ||
              addr?.suburb ||
              addr?.county ||
              addr?.state ||
              '';

            resolvedAddress =
              [streetPart, cityPart].filter(Boolean).join(', ') ||
              (typeof data?.display_name === 'string'
                ? data.display_name
                    .split(',')
                    .slice(0, 3)
                    .map((part) => part.trim())
                    .filter(Boolean)
                    .join(', ')
                : '');

            const rawPostcode = (addr?.postcode || '').replace(/\D/g, '');
            if (rawPostcode.length === 5) {
              resolvedZip = rawPostcode;
            }
          }
        } catch {
          // Reverse geocoding is best-effort; GPS coordinates remain populated.
        }

        if (gpsRequestIdRef.current !== requestId) return;

        if (resolvedAddress) {
          setAddress(resolvedAddress);
          setZipCode(resolvedZip);
          if (withinNyc) {
            const inferred = inferBoroughFromNycAddress(
              resolvedAddress,
              resolvedZip
            );
            if (inferred) setBorough(inferred);
          }
        } else if (!withinNyc) {
          setZipCode('');
        }

        setGpsDetecting(false);
        const currentLang = languageRef.current;
        setGpsStatus({
          type: 'success',
          text: resolvedAddress
            ? currentLang === 'ar'
              ? `تم تحديد الموقع: ${resolvedAddress}`
              : `Location detected: ${resolvedAddress}`
            : currentLang === 'ar'
            ? `تم تحديد الموقع (${nextLat}, ${nextLng})`
            : `Location detected (${nextLat}, ${nextLng})`,
        });
      },
      (err) => {
        if (gpsRequestIdRef.current !== requestId) return;
        setGpsDetecting(false);
        const currentLang = languageRef.current;
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus({
            type: 'error',
            text:
              currentLang === 'ar'
                ? 'تم حظر إذن الموقع الجغرافي. يرجى السماح بالوصول للموقع من إعدادات المتصفح.'
                : 'Location access blocked. Please allow browser location permission and try again.',
          });
        } else if (err.code === err.TIMEOUT) {
          setGpsStatus({
            type: 'error',
            text:
              currentLang === 'ar'
                ? 'انتهت مهلة تحديد الموقع. حاول مرة أخرى.'
                : 'Location request timed out. Please try again.',
          });
        } else {
          setGpsStatus({
            type: 'error',
            text:
              currentLang === 'ar'
                ? 'تعذر تحديد موقعك الحالي. تأكد من تفعيل خدمة الموقع.'
                : 'Unable to detect your location. Please check your device GPS settings.',
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    handleGetMyGpsLocation();
    return () => {
      gpsRequestIdRef.current += 1;
    };
  }, []);

  const stopLiveCamera = () => {
    cameraModalOpenRef.current = false;
    if (cameraStreamRef.current) {
      for (const track of cameraStreamRef.current.getTracks()) {
        track.stop();
      }
      cameraStreamRef.current = null;
    }
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
    setCameraModalOpen(false);
    setCameraStarting(false);
  };

  useEffect(() => {
    if (cameraModalOpen && cameraStreamRef.current && cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = cameraStreamRef.current;
      void cameraVideoRef.current.play().catch(() => undefined);
    }
  }, [cameraModalOpen, cameraStarting]);

  useEffect(() => {
    return () => {
      cameraModalOpenRef.current = false;
      if (cameraStreamRef.current) {
        for (const track of cameraStreamRef.current.getTracks()) {
          track.stop();
        }
        cameraStreamRef.current = null;
      }
    };
  }, []);

  const resizePhotoWithCanvas = (
    file: File,
    maxWidth = 640,
    quality = 0.7
  ): Promise<{ dataUrl: string; sizeKb: number }> =>
    new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const naturalW = img.naturalWidth || img.width || maxWidth;
          const naturalH = img.naturalHeight || img.height || maxWidth;
          const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
          const targetW = Math.max(1, Math.round(naturalW * scale));
          const targetH = Math.max(1, Math.round(naturalH * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Canvas context unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const approxBytes = Math.round((dataUrl.length * 3) / 4);
          URL.revokeObjectURL(objectUrl);
          resolve({
            dataUrl,
            sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
          });
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to decode image for canvas resizing.'));
      };
      img.src = objectUrl;
    });

  const analyzePhotoWithVision = async (
    dataUrl: string,
    mimeType: string,
    fileName: string,
    sizeKb: number
  ) => {
    setVisionError(null);
    setVisionReviewed(false);
    setVisionAnalyzing(true);
    setEvidenceUrl(dataUrl);
    setEvidenceFileName(fileName);
    setEvidenceSizeKb(sizeKb);

    // Automatically trigger browser GPS + Nominatim reverse geocoding on every photo capture/upload
    handleGetMyGpsLocation();

    try {
      const requestPayload = {
        mode: 'photo-report',
        imageBase64: dataUrl,
        mimeType,
        language,
      };

      const callVisionEndpoint = async (url: string) => {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(requestPayload),
        });
        const contentType = res.headers.get('content-type') || '';
        const rawText = await res.text();
        return { res, contentType, rawText };
      };

      const isHtmlPayload = (a: { contentType: string; rawText: string }) =>
        !a.contentType.toLowerCase().includes('application/json') &&
        a.rawText.trim().startsWith('<');

      const isStartingServerHtml = (a: { rawText: string }) =>
        /starting server|loading\.\.\./i.test(a.rawText.slice(0, 600));

      let attempt = await callVisionEndpoint('/api/gemini/photo-report');
      for (let retry = 0; retry < 5 && isHtmlPayload(attempt); retry += 1) {
        const delayMs = isStartingServerHtml(attempt) ? 1800 : 1200;
        await new Promise((resolve) => window.setTimeout(resolve, delayMs));
        attempt = await callVisionEndpoint('/api/gemini/photo-report');
      }

      if (isHtmlPayload(attempt)) {
        attempt = await callVisionEndpoint('/api/gemini/chat');
      }

      const { res: response, contentType, rawText } = attempt;

      if (isHtmlPayload(attempt)) {
        setVisionError(
          language === 'ar'
            ? 'الخادم قيد إعادة التشغيل حالياً. يرجى الانتظار بضع ثوانٍ ثم إعادة رفع الصورة أو تحديث الصفحة.'
            : 'The backend server is finishing startup. Please wait a few seconds and try uploading the photo again.'
        );
        return;
      }

      let payload: {
        complaintType?: string;
        category?: IncidentCategory;
        serviceSector?: ServiceSector;
        responsibleAgency?: string;
        severity?: 'Low' | 'Moderate' | 'High' | 'Critical';
        confidenceScore?: number;
        isCivicHazard?: boolean;
        incidentTitle?: string;
        additionalDetails?: string;
        incidentTitleEn?: string;
        additionalDetailsEn?: string;
        confidenceNote?: string;
        model?: string;
        error?: string;
      } = {};
      try {
        payload = JSON.parse(rawText);
      } catch (parseErr) {
        console.warn('[AI Instant Photo Report] Non-JSON response received:', {
          status: response.status,
          contentType,
          parseErr,
          rawResponsePreview: rawText.slice(0, 200),
        });
        setVisionError(
          language === 'ar'
            ? `استجابة غير متوقعة من خدمة التحليل البصري (HTTP ${response.status}). يرجى إعادة تحديث الصفحة والمحاولة مرة أخرى.`
            : `Unexpected vision service response (HTTP ${response.status}). Please refresh the preview and try again.`
        );
        return;
      }

      if (!response.ok || !payload.category || !payload.complaintType) {
        const isQuotaOrTransient = response.status === 429 || response.status === 503;
        if (isQuotaOrTransient) {
          console.warn('[AI Instant Photo Report] Quota or temporary high-demand response:', {
            status: response.status,
            error: payload.error,
          });
          setVisionError(
            response.status === 429
              ? language === 'ar'
                ? 'تم بلوغ الحد اليومي المجاني لمفتاح Gemini API لتحليل الصور. يمكنك ترقية المفتاح في Settings > Secrets لزيادة الحصة، أو متابعة تعبئة تفاصيل البلاغ يدوياً أدناه.'
                : 'The free-tier Gemini API daily quota has been reached for photo analysis. Select a billing-enabled API key in Settings > Secrets to increase quota, or complete the report fields manually below.'
              : language === 'ar'
              ? 'خدمة التحليل البصري تشهد ضغطاً مؤقتاً حالياً. حاول مرة أخرى بعد لحظات أو أكمل تفاصيل البلاغ يدوياً أدناه.'
              : 'The AI photo analysis service is experiencing temporary high demand. Please retry shortly or complete the report fields manually below.'
          );
          return;
        }
        console.warn('[AI Instant Photo Report] API returned error payload:', {
          status: response.status,
          payload,
        });
        setVisionError(
          payload.error ||
            (language === 'ar'
              ? 'تعذر تحليل الصورة بالذكاء الاصطناعي. حاول مرة أخرى.'
              : 'Failed to classify photo with Gemini Vision. Please try again.')
        );
        return;
      }

      const nextCategory = payload.category;
      const nextSector =
        payload.serviceSector ||
        CATEGORY_TO_SECTOR_DEFAULTS[nextCategory].serviceSector;
      const nextComplaintType =
        payload.complaintType ||
        CATEGORY_TO_SECTOR_DEFAULTS[nextCategory].complaintType;
      const detectedSeverity =
        payload.severity || CATEGORY_META[nextCategory].defaultSeverity;
      const mappedFormSeverity: 'Critical' | 'High' | 'Moderate' =
        detectedSeverity === 'Low' ? 'Moderate' : detectedSeverity;
      const nextTitle = payload.incidentTitle?.trim() || nextComplaintType;
      const nextDetails =
        payload.additionalDetails?.trim() ||
        'Civic hazard detected via AI photo inspection.';
      const nextTitleEn = payload.incidentTitleEn?.trim() || '';
      const nextDetailsEn = payload.additionalDetailsEn?.trim() || '';
      if (nextTitleEn && nextDetailsEn) {
        aiEnglishPairRef.current = {
          rawTitle: nextTitle,
          rawDescription: nextDetails,
          enTitle: nextTitleEn,
          enDescription: nextDetailsEn,
        };
      } else {
        aiEnglishPairRef.current = null;
      }
      const nextAgency =
        payload.responsibleAgency?.trim() || CATEGORY_META[nextCategory].agency;
      const confidenceScore =
        typeof payload.confidenceScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(payload.confidenceScore)))
          : 80;
      const isCivicHazard =
        typeof payload.isCivicHazard === 'boolean'
          ? payload.isCivicHazard
          : confidenceScore >= 55;

      setComplaintType(nextComplaintType);
      setCategory(nextCategory);
      setServiceSector(nextSector);
      setSeverity(mappedFormSeverity);
      setTitle(nextTitle);
      setDescription(nextDetails);
      setAiTranscribedInfo(null);
      setConfirmationMsg(null);
      setVisionResult({
        complaintType: nextComplaintType,
        category: nextCategory,
        serviceSector: nextSector,
        responsibleAgency: nextAgency,
        severity: detectedSeverity,
        confidenceScore,
        isCivicHazard,
        incidentTitle: nextTitle,
        additionalDetails: nextDetails,
        confidenceNote: payload.confidenceNote,
        model: payload.model || 'gemini-4-hydrogen',
        previewDataUrl: dataUrl,
      });
    } catch (err: unknown) {
      console.error('[AI Instant Photo Report] Analysis failed:', err);
      setVisionError(
        err instanceof Error
          ? err.message
          : language === 'ar'
          ? 'حدث خطأ أثناء تحليل الصورة.'
          : 'An error occurred while analyzing the photo.'
      );
    } finally {
      setVisionAnalyzing(false);
    }
  };

  const handleVisionFilePicked = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVisionError(
        language === 'ar'
          ? 'يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP).'
          : 'Please select a valid image file (JPG, PNG, or WebP).'
      );
      return;
    }

    setVisionError(null);
    setVisionAnalyzing(true);
    try {
      // Resize/compress client-side on HTML5 <canvas> (max width 640px, JPEG quality 0.7) for fast <2s analysis
      const compressed = await resizePhotoWithCanvas(file, 640, 0.7);
      await analyzePhotoWithVision(
        compressed.dataUrl,
        'image/jpeg',
        file.name,
        compressed.sizeKb
      );
    } catch {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      await analyzePhotoWithVision(
        dataUrl,
        file.type || 'image/jpeg',
        file.name,
        Math.max(1, Math.round(file.size / 1024))
      );
    }
  };

  const handleOpenLiveCamera = async () => {
    setCameraError(null);
    setVisionError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      cameraInputRef.current?.click();
      return;
    }

    cameraModalOpenRef.current = true;
    setCameraModalOpen(true);
    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (!cameraModalOpenRef.current) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      cameraStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
        await cameraVideoRef.current.play().catch(() => undefined);
      }
      setCameraStarting(false);
    } catch {
      if (!cameraModalOpenRef.current) return;
      setCameraStarting(false);
      setCameraError(
        language === 'ar'
          ? 'تعذر فتح الكاميرا المباشرة. تأكد من منح المتصفح إذن الكاميرا أو استخدم زر "التقاط صورة (كاميرا الهاتف)" أو رفع ملف.'
          : 'Unable to access live webcam. Please allow camera permission in your browser, or use Snap Photo / Upload Photo instead.'
      );
    }
  };

  const handleCaptureWebcamFrame = async () => {
    const video = cameraVideoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError(
        language === 'ar'
          ? 'الكاميرا غير جاهزة بعد. انتظر لحظة وحاول مرة أخرى.'
          : 'Camera feed is still initializing. Please wait a moment and try again.'
      );
      return;
    }

    // Resize live webcam frame on HTML5 <canvas> (max width 640px, JPEG quality 0.7) for fast <2s analysis
    const maxWidth = 640;
    const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Could not initialize image capture canvas.');
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    const base64Bytes = Math.round((dataUrl.length * 3) / 4);
    const sizeKb = Math.max(1, Math.round(base64Bytes / 1024));

    stopLiveCamera();
    await analyzePhotoWithVision(
      dataUrl,
      'image/jpeg',
      `live_camera_capture_${Date.now()}.jpg`,
      sizeKb
    );
  };

  const handleVoiceTranscribed = (result: VoiceTranscriptionResult) => {
    setDescription(result.transcript);
    if (result.suggestedTitle && result.suggestedTitle.trim()) {
      setTitle(result.suggestedTitle.trim());
    }
    setCategory(result.category);
    const mapped = CATEGORY_TO_SECTOR_DEFAULTS[result.category];
    setServiceSector(mapped.serviceSector);
    setComplaintType(mapped.complaintType);
    setSeverity(result.severity);
    const resolvedSector =
      result.primarySector ||
      mapCategoryToPrimarySector(result.category, mapped.serviceSector);
    const resolvedAgency =
      result.nearestAgency || CATEGORY_META[result.category].agency;
    setAiTranscribedInfo({
      detectedLanguage: result.detectedLanguage,
      category: result.category,
      primarySector: resolvedSector,
      nearestAgency: resolvedAgency,
      severity: result.severity,
    });
    setConfirmationMsg(null);
  };

  const handleDownloadPdf = async (
    ticket: CivicTicket,
    opts?: IncidentPdfOptions
  ) => {
    if (exportingTicketId) return;
    setExportingTicketId(ticket.id);
    try {
      await downloadIncidentReportPdf(ticket, opts);
    } finally {
      setExportingTicketId(null);
    }
  };

  const executeUpvoteAndEscalate = async (match: {
    ticket: CivicTicket;
    distanceM: number;
  }) => {
    const nextConfirmations = match.ticket.confirmations + 1;
    const nextSeverity: 'Critical' | 'High' | 'Moderate' =
      nextConfirmations >= 5
        ? 'Critical'
        : match.ticket.severity === 'Moderate' && nextConfirmations >= 3
        ? 'High'
        : match.ticket.severity;

    // Ensure merged/escalated ticket title & description are normalized to English if non-English text is present
    const normalizedMerged = await normalizeReportTextToEnglish(
      match.ticket.title,
      match.ticket.description,
      language
    );

    const updatedMergedTicket: CivicTicket = {
      ...match.ticket,
      title: normalizedMerged.title || match.ticket.title,
      description: normalizedMerged.description || match.ticket.description,
      confirmations: nextConfirmations,
      severity: nextSeverity,
      evidencePreviewUrl: evidenceUrl ?? match.ticket.evidencePreviewUrl,
      evidenceFileName: evidenceFileName ?? match.ticket.evidenceFileName,
    };

    const dispatchMsg = mergeTicket(match.ticket.id, {
      title: updatedMergedTicket.title,
      description: updatedMergedTicket.description,
    });
    if (!dispatchMsg) {
      onMergeTicket(match.ticket.id);
    } else {
      setLatestDispatchConfirmation(dispatchMsg);
    }

    setDuplicatePromptMatch(null);
    setLastSubmittedReceipt({
      ticket: updatedMergedTicket,
      wasMergedDuplicate: true,
      mergedDistanceMeters: match.distanceM,
    });
    setConfirmationMsg(
      language === 'ar'
        ? `تم تأييد وتصعيد البلاغ القائم ${match.ticket.id} (${match.distanceM} متر) إلى ${nextConfirmations} تأكيدات وإرسال إشعار التوجيه الآلي.`
        : `Upvoted & escalated ${match.ticket.id} (${match.distanceM}m away) to ${nextConfirmations} neighbor confirmations and routed an automated escalation notice.`
    );
  };

  const handleMergeDuplicate = () => {
    if (!nearbyDuplicate) return;
    void executeUpvoteAndEscalate(nearbyDuplicate);
  };

  const finalizeNewSubmission = async () => {
    if (!title.trim() || !address.trim() || submitting) return;
    setDuplicatePromptMatch(null);
    setSubmitting(true);
    try {
      const normalizedBorough = normalizeBoroughToEnglish(borough);
      const hazardComplaintType = CATEGORY_META[category].label;
      const trimmedTitle = title.trim();
      const baseAddress = address.trim();
      const trimmedZip = zipCode.trim();
      const trimmedLandmark = landmark.trim();
      const formattedDispatchAddress = [
        baseAddress,
        trimmedZip && !baseAddress.includes(trimmedZip) ? trimmedZip : '',
        trimmedLandmark ? `(${trimmedLandmark})` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const trimmedDescription =
        description.trim() || 'Citizen street safety report.';

      // Automatically standardize the FINAL free-text fields (title & description — including
      // photo/voice auto-filled text) into formal English right before creating the ticket
      // and Google Sheets payload, while keeping canonical enum & structured fields untouched.
      // Safe fallback guarantees submission never blocks, with console.warn diagnostics on fallback.
      const cachedPhotoPair = aiEnglishPairRef.current;
      const matchesCachedPhotoTitle =
        Boolean(cachedPhotoPair?.enTitle) &&
        cachedPhotoPair?.rawTitle === trimmedTitle;
      const matchesCachedPhotoDesc =
        Boolean(cachedPhotoPair?.enDescription) &&
        cachedPhotoPair?.rawDescription === trimmedDescription;

      let officialTitle = trimmedTitle;
      let officialDescription = trimmedDescription;
      let wasTranslated = false;

      if (matchesCachedPhotoTitle && matchesCachedPhotoDesc && cachedPhotoPair) {
        officialTitle = cachedPhotoPair.enTitle;
        officialDescription = cachedPhotoPair.enDescription;
        wasTranslated =
          officialTitle !== trimmedTitle ||
          officialDescription !== trimmedDescription;
      } else {
        const normalizedText = await normalizeReportTextToEnglish(
          trimmedTitle,
          trimmedDescription,
          language
        );
        officialTitle =
          normalizedText.fellBack && matchesCachedPhotoTitle && cachedPhotoPair
            ? cachedPhotoPair.enTitle
            : normalizedText.title;
        officialDescription =
          normalizedText.fellBack && matchesCachedPhotoDesc && cachedPhotoPair
            ? cachedPhotoPair.enDescription
            : normalizedText.description;
        wasTranslated =
          normalizedText.wasTranslated ||
          officialTitle !== trimmedTitle ||
          officialDescription !== trimmedDescription;
      }

      const locationVerificationSource:
        | 'live_gps'
        | 'map_pin'
        | 'saved_home'
        | 'preset' =
        gpsMode === 'live_nyc' || gpsMode === 'live_outside_nyc'
          ? 'live_gps'
          : usedSavedHomeAddress
          ? 'saved_home'
          : gpsMode === 'map_pin' || gpsMode === 'simulated_nyc'
          ? 'map_pin'
          : 'preset';

      // 1. Immediately update CityDataContext, Live Government Dispatch Inbox & localStorage
      const { ticket: newTicket, dispatchMessage } = await submitComplaint(
        {
          title: officialTitle,
          category,
          complaintType: hazardComplaintType,
          serviceSector,
          borough,
          address: formattedDispatchAddress,
          lat,
          lng,
          severity,
          description: officialDescription,
          evidencePreviewUrl: evidenceUrl ?? undefined,
          evidenceFileName: evidenceFileName ?? undefined,
          landmark: trimmedLandmark || undefined,
          zipCode: trimmedZip || undefined,
          locationVerificationSource,
          isAnonymous: submitAnonymously,
          reporterContact: submitAnonymously
            ? undefined
            : {
                fullName: userProfile?.fullName || 'Verified NYC Citizen',
                phone: userProfile?.phone || '(212) 555-0194',
                email: userProfile?.email || 'citizen@citypulse.nyc.example',
              },
        },
        { skipWebhook: true }
      );

      setLatestDispatchConfirmation(dispatchMessage);

      // 2. Build exact Google Sheet payload (exact 12 columns preserved for Google Sheets / Power BI)
      const sheetPayload: GoogleSheet311Payload = {
        'Unique Key': newTicket.id,
        'Created Date': newTicket.createdAt,
        Borough: normalizedBorough,
        'Incident Title': officialTitle,
        'Complaint Type': hazardComplaintType,
        Status: 'Open',
        Descriptor: officialDescription,
        Severity: severity,
        'Street Address': formattedDispatchAddress,
        Latitude: lat,
        Longitude: lng,
        PhotoBase64:
          evidenceUrl && evidenceUrl.startsWith('data:image/') ? evidenceUrl : '',
      };

      let syncResult: SheetSyncResult = {
        synced: true,
        mode: 'local-pipeline',
        webhookConfigured: GOOGLE_SHEET_WEBHOOK_URL.trim().length > 0,
        timestamp: new Date().toISOString(),
      };

      if (GOOGLE_SHEET_WEBHOOK_URL.trim()) {
        try {
          await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify(sheetPayload),
          });
          syncResult = {
            synced: true,
            mode: 'synced-webhook',
            webhookConfigured: true,
            timestamp: new Date().toISOString(),
          };
        } catch (webhookErr) {
          console.warn('Live Google Sheet webhook sync failed:', webhookErr);
          syncResult = {
            synced: false,
            mode: 'local-pipeline',
            webhookConfigured: true,
            timestamp: new Date().toISOString(),
          };
        }
      }

      setLastSubmittedReceipt({
        ticket: newTicket,
        wasMergedDuplicate: false,
        syncResult,
      });
      setSyncToast({ ticketId: newTicket.id, syncResult });
      setConfirmationMsg(
        language === 'ar'
          ? wasTranslated
            ? `تم إنشاء البلاغ ${newTicket.id} بحالة "${localizeStatus(newTicket.status, language)}" في ${normalizedBorough}، وتم توحيد نص البلاغ تلقائياً إلى الإنجليزية الرسمية ومزامنته مع جدول Google المباشر.`
            : `تم إنشاء البلاغ ${newTicket.id} بحالة "${localizeStatus(newTicket.status, language)}" في ${normalizedBorough} ومزامنته مع جدول Google المباشر.`
          : wasTranslated
          ? `Created 311 ticket ${newTicket.id} (Status: Open · ${normalizedBorough}), standardized report text to formal English, and synced to the live Google Sheet.`
          : `Created 311 ticket ${newTicket.id} (Status: Open · ${normalizedBorough}) and synced to the live Google Sheet.`
      );
      window.setTimeout(() => {
        setSyncToast((current) =>
          current?.ticketId === newTicket.id ? null : current
        );
      }, 7500);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !address.trim() || submitting) return;

    // Smart Duplicate Prevention: pause if matching category within 150m in last 24h
    if (smartDuplicate150m) {
      setDuplicatePromptMatch(smartDuplicate150m);
      return;
    }

    await finalizeNewSubmission();
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header & Sub-Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {language === 'ar'
              ? 'بوابة البلاغات الموحدة · أكاديمية السلامة ثلاثية الأبعاد'
              : 'Citizen Street Reporting · Interactive 3D Safety Training'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {language === 'ar'
              ? 'بوابة المواطن وأكاديمية السلامة المدنية'
              : 'Citizen Portal & 3D Civic Safety Academy'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {language === 'ar'
              ? 'أبلغ عن مخاطر الشوارع بالصورة أو الصوت أو الخريطة مع فحص تلقائي للتكرار ضمن 200 متر، أو تدرّب في أكاديمية السلامة.'
              : 'Report street hazards via photo, voice, or map pin with automatic 200m duplicate checks, or train in the 3D Safety Academy.'}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => onTabChange('report')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'report'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {language === 'ar'
              ? 'تقديم بلاغ والدمج ضمن 200 متر'
              : 'Incident Report & 200m Merger'}
          </button>
          <button
            type="button"
            onClick={() => onTabChange('academy')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'academy'
                ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>
              {language === 'ar'
                ? 'أكاديمية السلامة ثلاثية الأبعاد (12 مستوى)'
                : '3D Safety Academy (12 Levels)'}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'report' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Report Form + Drag-and-Drop Photo Evidence */}
          <form
            onSubmit={handleSubmitNew}
            className="lg:col-span-7 p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                {language === 'ar'
                  ? 'تقديم بلاغ 311 عن خطر في الشارع'
                  : 'Submit NYC 311 Street Hazard Report'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'استخدم تحديد موقعك الحالي تلقائياً أو ابحث عن شارع أو انقر على الخريطة — تُسجَّل إحداثيات GPS في الخلفية تلقائياً.'
                  : 'Use your live GPS location, search any NYC street, or drop a map pin — exact coordinates and 200m duplicate checks run automatically.'}
              </p>
            </div>

            {/* AI Instant Photo Report (Computer Vision) */}
            <div className="rounded-xl border border-cyan-300/70 dark:border-[#38BDF8]/40 bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/60 dark:from-[#0B1729] dark:via-[#0D1A2D] dark:to-[#091A1C] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#0284C7]/15 dark:bg-[#38BDF8]/15 border border-[#0284C7]/30 dark:border-[#38BDF8]/30 flex items-center justify-center shrink-0">
                    <ScanEye className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                      {language === 'ar'
                        ? 'التبليغ الفوري بالصورة (الذكاء الاصطناعي البصري)'
                        : 'AI Instant Photo Report (Computer Vision)'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      {language === 'ar'
                        ? 'التقط صورة مباشرة أو ارفع صورة للخطر ليقوم الذكاء الاصطناعي بتحديد النوع والجهة والخطورة وتثبيت موقعك تلقائياً.'
                        : 'Snap a live street photo or upload an image to auto-fill complaint type, agency, severity, summary, and GPS address.'}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono-tabular font-semibold px-2 py-0.5 rounded bg-white/90 dark:bg-[#0F172A] border border-sky-200 dark:border-[#38BDF8]/30 text-[#0284C7] dark:text-[#38BDF8] shrink-0">
                  Gemini 2.5 Flash
                </span>
              </div>

              {/* Hidden native file inputs: direct mobile rear camera & gallery upload */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleVisionFilePicked(file);
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleVisionFilePicked(file);
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={visionAnalyzing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {visionAnalyzing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {language === 'ar' ? 'التقاط صورة (كاميرا)' : 'Snap Live Photo'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={visionAnalyzing}
                  onClick={() => void handleOpenLiveCamera()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-[#10B981]/50 bg-[#10B981]/15 hover:bg-[#10B981]/25 text-emerald-900 dark:text-[#10B981] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {language === 'ar' ? 'فتح الكاميرا المباشرة' : 'Live Webcam Preview'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={visionAnalyzing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[#0F172A] dark:text-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span className="truncate">
                    {language === 'ar' ? 'رفع صورة من الجهاز' : 'Upload from Gallery'}
                  </span>
                </button>
              </div>

              {visionAnalyzing && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3.5 rounded-lg bg-sky-100/70 dark:bg-[#0F243D] border border-sky-200 dark:border-[#38BDF8]/30 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-[#0369A1] dark:text-[#38BDF8]">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {language === 'ar'
                        ? 'جارٍ تحليل الصورة عبر Gemini 2.5 Flash واستخراج القطاع والخطورة والجهة الأقرب...'
                        : 'Analyzing photo with Gemini 2.5 Flash & extracting Sector, Severity, Agency, and live GPS...'}
                    </span>
                  </div>
                  <div className="flex items-start gap-3" aria-hidden="true">
                    <div className="w-20 h-20 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse shrink-0" />
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="h-14 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
                      <div className="h-14 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
                      <div className="h-14 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              {visionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{visionError}</span>
                </div>
              )}

              {visionResult && !visionAnalyzing && (
                <div className="space-y-2.5">
                  <div
                    className={`p-3 rounded-lg bg-white/95 dark:bg-[#0F1624] border flex flex-col sm:flex-row items-start gap-3 ${
                      !visionResult.isCivicHazard || visionResult.confidenceScore < 70
                        ? 'border-amber-400/80 dark:border-amber-500/50'
                        : 'border-emerald-300/70 dark:border-[#10B981]/40'
                    }`}
                  >
                    <img
                      src={visionResult.previewDataUrl}
                      alt="AI analyzed hazard preview"
                      className="w-20 h-20 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-[#10B981]">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>
                            {language === 'ar'
                              ? 'تم تعبئة النموذج تلقائياً بالذكاء الاصطناعي'
                              : 'Form Auto-Filled via AI Vision'}
                          </span>
                        </span>
                        <span
                          className={`text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded ${
                            !visionResult.isCivicHazard ||
                            visionResult.confidenceScore < 70
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-[#10B981]'
                          }`}
                        >
                          {visionResult.confidenceScore}%{' '}
                          {language === 'ar' ? 'ثقة' : 'Confidence'}
                        </span>
                        <span className="text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-[#38BDF8]">
                          {visionResult.responsibleAgency}
                        </span>
                        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {localizeSeverity(visionResult.severity, language)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-white">
                        {visionResult.complaintType} ·{' '}
                        {language === 'ar' ? 'الجهة المسؤولة:' : 'Agency:'}{' '}
                        {visionResult.responsibleAgency}
                      </div>
                      {visionResult.confidenceNote && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                          {visionResult.confidenceNote}
                        </div>
                      )}
                      {(!visionResult.isCivicHazard ||
                        visionResult.confidenceScore < 70) && (
                        <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1 pt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {language === 'ar'
                              ? 'نسبة الثقة منخفضة أو الصورة غير واضحة — يرجى التحقق يدوياً من نوع الشكوى والجهة.'
                              : 'Lower visual confidence detected — please double-check the complaint type and agency dropdowns below.'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Review & Edit before Submit Banner */}
                  <div
                    className={`px-3 py-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs ${
                      visionReviewed
                        ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300/80 dark:border-[#10B981]/40 text-emerald-900 dark:text-emerald-200'
                        : 'bg-amber-50/95 dark:bg-amber-950/35 border-amber-300/80 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      {visionReviewed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold">
                          {visionReviewed
                            ? language === 'ar'
                              ? 'تمت مراجعة وتأكيد حقول الذكاء الاصطناعي — جاهز للإرسال'
                              : 'AI-Detected Fields Reviewed & Confirmed'
                            : language === 'ar'
                            ? 'مراجعة وتعديل الحقول قبل الإرسال'
                            : 'Review & Edit before Submit'}
                        </div>
                        <div className="text-[11px] opacity-90">
                          {language === 'ar'
                            ? 'يرجى التأكد من دقة نوع الشكوى، الجهة المسؤولة، درجة الخطورة، والعنوان ثم تعديل أي حقل إذا لزم الأمر قبل إرسال البلاغ.'
                            : 'Please verify the auto-filled Complaint Type, Agency, Severity, Title, and Details below and edit any field if needed before submitting.'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVisionReviewed((prev) => !prev)}
                      className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                        visionReviewed
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-amber-600 text-white hover:bg-amber-700'
                      }`}
                    >
                      {visionReviewed
                        ? language === 'ar'
                          ? 'تم التأكيد ✓'
                          : 'Confirmed ✓'
                        : language === 'ar'
                        ? 'تأكيد الحقول'
                        : 'Confirm Fields'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {language === 'ar'
                  ? 'تقاطع شوارع تجريبي سريع (لاختبار نطاق الدمج 200 متر)'
                  : 'Quick Street Intersection Preset (Tests 200m Radius)'}
              </label>
              <select
                onChange={(e) => handlePresetChange(Number(e.target.value))}
                defaultValue={0}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
              >
                {NYC_ADDRESS_PRESETS.map((p, idx) => (
                  <option key={p.label} value={idx}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'نوع الشكوى (NYC 311)' : 'Complaint Type (NYC 311)'}
                </label>
                <select
                  value={complaintType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setComplaintType(nextType);
                    const match = COMPLAINT_TYPE_CATALOG.find(
                      (c) => c.complaintType === nextType
                    );
                    if (match) {
                      setCategory(match.category);
                      setServiceSector(match.serviceSector);
                      setSeverity(CATEGORY_META[match.category].defaultSeverity);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
                >
                  {COMPLAINT_TYPE_CATALOG.map((item) => (
                    <option key={item.complaintType} value={item.complaintType}>
                      {language === 'ar' ? item.complaintTypeAr : item.complaintType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'قطاع الخدمة' : 'Service Sector'}
                </label>
                <select
                  value={serviceSector}
                  onChange={(e) =>
                    setServiceSector(e.target.value as ServiceSector)
                  }
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
                >
                  {SERVICE_SECTORS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {language === 'ar' ? sec.labelAr : sec.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'فئة الخطر' : 'Hazard Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const c = e.target.value as IncidentCategory;
                    setCategory(c);
                    const mapped = CATEGORY_TO_SECTOR_DEFAULTS[c];
                    setServiceSector(mapped.serviceSector);
                    setComplaintType(mapped.complaintType);
                    setSeverity(CATEGORY_META[c].defaultSeverity);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
                >
                  {(Object.keys(CATEGORY_META) as IncidentCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {language === 'ar'
                        ? CATEGORY_META[cat].labelAr
                        : CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'الحي' : 'Borough'}
                </label>
                <select
                  value={borough}
                  onChange={(e) => setBorough(e.target.value as BoroughId)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
                >
                  {BOROUGH_DATA.map((b) => (
                    <option key={b.id} value={b.id}>
                      {language === 'ar' ? b.nameAr : b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Historical ETA & Agency Predictor (Data-Driven Form Helper) */}
            <div className="rounded-xl border border-sky-200 dark:border-[#38BDF8]/30 bg-sky-50/70 dark:bg-[#0B1729] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#38BDF8]">
                  {t.etaCardTitle}
                </span>
                <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-white/80 dark:bg-[#0F172A] border border-sky-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  {language === 'ar'
                    ? `متوسط ${(
                        CITIZEN_2026_CORE.totalRequests +
                        metrics.newlySubmittedCount
                      ).toLocaleString()} سجل NYC 311 (${
                        CITIZEN_2026_CORE.shortTotalLabel
                      })`
                    : `${(
                        CITIZEN_2026_CORE.totalRequests +
                        metrics.newlySubmittedCount
                      ).toLocaleString()} NYC 311 Avg (${
                        CITIZEN_2026_CORE.shortTotalLabel
                      })`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-white dark:bg-[#0F1624] border border-slate-200/80 dark:border-slate-800 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.etaPredictedResolution}
                    </div>
                    <div className="text-sm font-bold text-[#0F172A] dark:text-white font-mono-tabular">
                      ~{historicalPrediction.etaHours} {t.kpiHoursUnit}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({t.etaBasedOnPrefix}{' '}
                      {language === 'ar'
                        ? historicalPrediction.boroughNameAr
                        : historicalPrediction.boroughName}
                      {t.etaHistoricalAvgSuffix
                        ? ` ${t.etaHistoricalAvgSuffix}`
                        : ''}
                      )
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-[#0F1624] border border-slate-200/80 dark:border-slate-800 flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.etaAssignedAgency}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white leading-snug">
                      {visionResult?.responsibleAgency || historicalPrediction.agencyFull}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <IncidentPinMap
              language={language}
              darkMode={darkMode}
              hasMapsKey={hasMapsKey}
              lat={lat}
              lng={lng}
              address={address}
              gpsMode={gpsMode}
              hasDuplicateWithin200m={Boolean(nearbyDuplicate)}
              existingTickets={tickets}
              onLocationResolved={({
                lat: nextLat,
                lng: nextLng,
                address: nextAddress,
                borough: nextBorough,
                gpsMode: nextGpsMode,
              }) => {
                setLat(nextLat);
                setLng(nextLng);
                if (nextAddress !== undefined) {
                  setAddress(nextAddress);
                  const detectedZip = nextAddress.match(/\b1\d{4}\b/)?.[0];
                  if (detectedZip) setZipCode(detectedZip);
                }
                if (nextBorough) setBorough(nextBorough);
                if (nextGpsMode) setGpsMode(nextGpsMode);
                setUsedSavedHomeAddress(false);
                setConfirmationMsg(null);
              }}
            />

            {/* Detailed Verified Street Address, ZIP & Nearby Landmark Fields */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-[#0B1220] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {language === 'ar'
                      ? 'تفاصيل العنوان الموثق والمعلم القريب'
                      : 'Verified Street Address & Nearby Landmark'}
                  </span>
                </div>

                {citizenLocation.homeConfigured &&
                  citizenLocation.homeAddress.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={handleUseSavedHomeAddress}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-sky-300/70 dark:border-[#38BDF8]/40 bg-sky-50 dark:bg-[#0F1F35] text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Home className="w-3 h-3" />
                      <span>
                        {language === 'ar'
                          ? 'استخدام عنوان منزلي المحفوظ'
                          : 'Use Saved Home Address'}
                      </span>
                    </button>
                  )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-9">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'ar'
                      ? 'عنوان الشارع الكامل (اسم الشارع، رقم المبنى، التقاطع) *'
                      : 'Full Street Address (Street Name, Building #, Cross Street) *'}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAddress(val);
                      const inferred = inferBoroughFromNycAddress(val, zipCode);
                      if (inferred) setBorough(inferred);
                    }}
                    required
                    placeholder="37-18 Junction Blvd, Corona"
                    className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'ar' ? 'الرمز البريدي' : 'ZIP Code'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={zipCode}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
                      setZipCode(digits);
                      if (digits.length === 5) {
                        const inferred = inferBoroughFromNycAddress(address, digits);
                        if (inferred) setBorough(inferred);
                      }
                    }}
                    placeholder="11368"
                    pattern="\d{5}"
                    maxLength={5}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar'
                    ? 'معلم قريب أو تفاصيل إضافية (اختياري — مثال: بجانب مدخل المترو / شقة 4B)'
                    : 'Nearby Landmark / Cross Street / Unit Details (Optional)'}
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={
                    language === 'ar'
                      ? 'مثال: أمام مدخل قطار 7 أو مقابل صنبور الإطفاء'
                      : 'e.g., Near 7 Train entrance, opposite fire hydrant, Apt 4B'
                  }
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white"
                />
              </div>
            </div>

            {/* Role-Aware Verified Geolocation Lock Summary & Severity */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-8 p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#10B981] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981]">
                      {usedSavedHomeAddress
                        ? language === 'ar'
                          ? 'تم التحقق عبر عنوان المنزل المحفوظ'
                          : 'Verified Geolocation · Saved Home Address'
                        : gpsMode === 'live_nyc'
                        ? language === 'ar'
                          ? 'تم التحقق عبر GPS الحي · نيويورك'
                          : 'Verified Geolocation · Live NYC GPS'
                        : gpsMode === 'live_outside_nyc'
                        ? language === 'ar'
                          ? 'تم تثبيت GPS الحي · خارج نيويورك'
                          : 'Verified Geolocation · Live GPS (Outside NYC)'
                        : gpsMode === 'simulated_nyc'
                        ? language === 'ar'
                          ? 'موقع GPS محاكى · شارع في نيويورك'
                          : 'Verified Geolocation · Simulated NYC Street'
                        : language === 'ar'
                        ? 'الموقع موثق ومربوط بالخريطة تلقائياً'
                        : 'Verified Geolocation · Map Pin Locked'}
                    </div>
                    <div className="text-xs font-medium text-[#0F172A] dark:text-white truncate">
                      {address}
                      {zipCode && !address.includes(zipCode) ? ` ${zipCode}` : ''}
                      {landmark.trim() ? ` · ${landmark.trim()}` : ''}
                    </div>
                  </div>
                </div>
                {isOfficialOrResearcher && (
                  <span className="hidden md:inline text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                    {lat.toFixed(4)}, {lng.toFixed(4)}
                  </span>
                )}
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {language === 'ar' ? 'درجة الخطورة' : 'Severity'}
                </label>
                <select
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as 'Critical' | 'High' | 'Moderate')
                  }
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                >
                  <option value="Critical">{localizeSeverity('Critical', language)}</option>
                  <option value="High">{localizeSeverity('High', language)}</option>
                  <option value="Moderate">{localizeSeverity('Moderate', language)}</option>
                </select>
              </div>
            </div>

            {/* Latitude / Longitude Coordinates + Get My GPS Location Button */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'ar' ? 'خط العرض' : 'Latitude'}
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lat}
                    onChange={(e) => setLat(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'ar' ? 'خط الطول' : 'Longitude'}
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lng}
                    onChange={(e) => setLng(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="button"
                    disabled={gpsDetecting}
                    onClick={handleGetMyGpsLocation}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border border-[#10B981]/50 bg-[#10B981]/15 hover:bg-[#10B981]/25 text-emerald-800 dark:text-[#10B981] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {gpsDetecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {gpsDetecting
                        ? language === 'ar'
                          ? 'جارٍ التحديد...'
                          : 'Detecting...'
                        : language === 'ar'
                        ? 'تحديد موقعي GPS'
                        : 'Get My GPS Location'}
                    </span>
                  </button>
                </div>
              </div>

              {gpsStatus && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-center gap-1.5 text-[11px] font-medium ${
                    gpsStatus.type === 'success'
                      ? 'text-emerald-700 dark:text-[#10B981]'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {gpsStatus.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{gpsStatus.text}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {language === 'ar' ? 'عنوان ملخص البلاغ' : 'Incident Summary Title'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {language === 'ar'
                    ? 'وصف الشكوى والملاحظات الميدانية'
                    : 'Complaint Description & Field Observations'}
                </label>

                {aiTranscribedInfo && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-emerald-400/40 bg-emerald-500/10 text-[11px] font-semibold text-emerald-700 dark:text-[#10B981]">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>
                      {language === 'ar'
                        ? 'تم التفريغ والتصنيف بالذكاء الاصطناعي'
                        : 'AI Transcribed & Categorized'}
                    </span>
                  </span>
                )}
              </div>

              <VoiceComplaintRecorder
                language={language}
                onTranscribed={handleVoiceTranscribed}
              />

              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                dir="auto"
                placeholder={
                  language === 'ar'
                    ? 'اكتب تفاصيل البلاغ أو استخدم التسجيل الصوتي أعلاه بالعربية أو الإنجليزية...'
                    : 'Describe the street hazard or use the Voice Complaint recorder above in Arabic or English...'
                }
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white"
              />
            </div>

            {/* Drag-and-Drop Photo Evidence Preview */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {language === 'ar'
                  ? 'دليل مصوّر (اسحب الصورة هنا أو اختر من جهازك)'
                  : 'Photo Evidence (Drag & Drop or Browse)'}
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  void handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`p-5 rounded-lg border-2 border-dashed transition-colors ${
                  dragActive
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                }`}
              >
                {compressingPhoto ? (
                  <div className="flex flex-col items-center justify-center py-4 gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-5 h-5 animate-spin text-[#38BDF8]" />
                    <span>
                      {language === 'ar'
                        ? 'جارٍ ضغط الصورة وتجهيزها للرفع (حد أقصى 800px)...'
                        : 'Compressing photo evidence (max 800px Base64)...'}
                    </span>
                  </div>
                ) : !evidenceUrl ? (
                  <div className="flex flex-col items-center text-center gap-2">
                    <Upload className="w-6 h-6 text-slate-400" />
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {language === 'ar' ? 'اسحب صورة الخطر إلى هنا، أو ' : 'Drop street hazard photo here, or '}
                      <label className="font-semibold text-blue-700 dark:text-blue-400 underline cursor-pointer">
                        {language === 'ar' ? 'تصفّح الملفات' : 'browse files'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleFile(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAttachSamplePhoto()}
                      className="mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {language === 'ar'
                        ? 'إرفاق صورة تجريبية لشارع في نيويورك'
                        : 'Attach Sample NYC Street Photo'}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <img
                      src={evidenceUrl}
                      alt={language === 'ar' ? 'معاينة صورة الدليل المرفقة' : 'Uploaded incident photo evidence preview'}
                      referrerPolicy="no-referrer"
                      className="w-32 h-24 object-cover rounded border border-slate-300 dark:border-slate-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                        {evidenceFileName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {language === 'ar'
                          ? `${evidenceSizeKb} كيلوبايت · مضغوطة ≤800px · جاهزة للمزامنة مع NYC 311`
                          : `${evidenceSizeKb} KB · Compressed ≤800px Base64 · Ready for Drive & 311 sync`}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEvidenceUrl(null);
                          setEvidenceFileName(null);
                          setEvidenceSizeKb(null);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{language === 'ar' ? 'إزالة الصورة' : 'Remove Photo'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Privacy-by-Design: Optional Submit Anonymously Toggle */}
            <div
              className={`p-4 rounded-lg border transition-colors ${
                submitAnonymously
                  ? 'border-amber-500/45 bg-amber-50/70 dark:bg-amber-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 p-2 rounded-lg border shrink-0 ${
                      submitAnonymously
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-[#10B981]'
                    }`}
                  >
                    {submitAnonymously ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                        {language === 'ar'
                          ? 'تقديم البلاغ كمجهول الهوية'
                          : 'Submit Anonymously'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          submitAnonymously
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-[#10B981]'
                        }`}
                      >
                        <Lock className="w-2.5 h-2.5" />
                        <span>
                          {submitAnonymously
                            ? language === 'ar'
                              ? 'مجهول الهوية بالكامل'
                              : 'Anonymous Shield ON'
                            : language === 'ar'
                            ? 'هوية مقنّعة افتراضياً'
                            : 'Smart Masked Default'}
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {submitAnonymously
                        ? language === 'ar'
                          ? 'لن يتم إرفاق اسمك أو رقم هاتفك أو بريدك الإلكتروني. سيظهر البلاغ للجهة الحكومية باسم "مُبلِّغ مجهول الهوية" مع تعطيل كشف بيانات التواصل نهائياً.'
                          : 'Zero personal contact data attached. Officials see only "Anonymous Reporter" with an Integrity Shield — contact unmasking is permanently disabled.'
                        : language === 'ar'
                        ? 'الخصوصية بالتصميم: يُعرض اسمك للجهة الحكومية بشكل مقنّع افتراضياً (مواطن موثّق #CP-XXXX) ولا يمكن كشف رقم التواصل إلا عبر طلب ميداني مسجّل للتوجيه فقط.'
                        : 'Privacy-by-Design: Officials only see a masked ID ("Verified Citizen #CP-XXXX") by default. Your contact info stays hidden unless field crews file a logged unmask request.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={submitAnonymously}
                  aria-label={language === 'ar' ? 'تقديم البلاغ كمجهول الهوية' : 'Submit Anonymously'}
                  onClick={() => setSubmitAnonymously((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981] ${
                    submitAnonymously
                      ? 'bg-amber-500 border-amber-400'
                      : 'bg-slate-300 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      submitAnonymously
                        ? language === 'ar'
                          ? '-translate-x-5.5'
                          : 'translate-x-5.5'
                        : language === 'ar'
                        ? '-translate-x-1'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 2-Second Animated Automated Agency Dispatch Confirmation Card */}
            {latestDispatchConfirmation && (
              <AutomatedDispatchCard
                dispatch={latestDispatchConfirmation}
                language={language}
                onClose={() => setLatestDispatchConfirmation(null)}
              />
            )}

            {confirmationMsg && (
              <div className="p-4 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-[#10B981]" />
                    <div className="space-y-1">
                      <div className="font-medium">{confirmationMsg}</div>
                      {lastSubmittedReceipt && (
                        <div className="text-[11px] font-mono-tabular text-emerald-800/80 dark:text-emerald-300/80">
                          {language === 'ar' ? 'رقم البلاغ:' : 'Ticket ID:'}{' '}
                          {lastSubmittedReceipt.ticket.id} ·{' '}
                          {language === 'ar'
                            ? (
                                lastSubmittedReceipt.ticket.reporterAlias ||
                                'Verified Citizen'
                              ).replace('Verified Citizen', 'مواطن موثّق')
                            : lastSubmittedReceipt.ticket.reporterAlias ||
                              'Verified Citizen'}{' '}
                          · {language === 'ar' ? 'الحالة:' : 'Status:'}{' '}
                          {localizeStatus(lastSubmittedReceipt.ticket.status, language)} ·{' '}
                          {language === 'ar' ? 'الإجمالي الموثق:' : 'Live Total:'}{' '}
                          {(
                            CITIZEN_2026_CORE.totalRequests +
                            metrics.newlySubmittedCount
                          ).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  {lastSubmittedReceipt && !lastSubmittedReceipt.wasMergedDuplicate && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-800 dark:text-[#10B981] shrink-0">
                      <CloudUpload className="w-3 h-3" />
                      <span>
                        {lastSubmittedReceipt.syncResult?.mode === 'synced-webhook'
                          ? language === 'ar'
                            ? 'تمت المزامنة مع جدول Google المباشر'
                            : 'Synced to Live Google Sheet'
                          : language === 'ar'
                          ? 'تم الحفظ في خط البيانات المباشر'
                          : 'Saved to Live Civic Pipeline'}
                      </span>
                    </span>
                  )}
                </div>
                {lastSubmittedReceipt && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200 dark:border-emerald-800/70">
                    <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      {language === 'ar'
                        ? 'احفظ نسخة رسمية من ملخص البلاغ لسجلاتك الشخصية.'
                        : 'Save a formatted PDF receipt including coordinates & status for your records.'}
                    </span>
                    <button
                      type="button"
                      disabled={
                        exportingTicketId === lastSubmittedReceipt.ticket.id
                      }
                      onClick={() =>
                        void handleDownloadPdf(lastSubmittedReceipt.ticket, {
                          wasMergedDuplicate:
                            lastSubmittedReceipt.wasMergedDuplicate,
                          mergedDistanceMeters:
                            lastSubmittedReceipt.mergedDistanceMeters,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {exportingTicketId === lastSubmittedReceipt.ticket.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileDown className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {language === 'ar'
                          ? 'تحميل ملخص PDF'
                          : 'Download PDF Summary'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Structured Pre-Submission AI Extraction Preview Card (Voice-to-Text or Image Upload) */}
            {(aiTranscribedInfo || visionResult || evidenceUrl) && (() => {
              const extractedSector: PrimaryCivicSector = visionResult
                ? mapCategoryToPrimarySector(
                    visionResult.category,
                    visionResult.serviceSector
                  )
                : aiTranscribedInfo?.primarySector ??
                  mapCategoryToPrimarySector(category, serviceSector);

              const extractedSeverity = visionResult?.severity ?? severity;
              const rawAgencyCode =
                visionResult?.responsibleAgency ||
                aiTranscribedInfo?.nearestAgency ||
                CATEGORY_META[category].agency;
              const agencyDisplay =
                AGENCY_FULL_NAMES[rawAgencyCode]
                  ? language === 'ar'
                    ? AGENCY_FULL_NAMES[rawAgencyCode].ar
                    : AGENCY_FULL_NAMES[rawAgencyCode].en
                  : historicalPrediction.agencyFull;

              const sourceModeLabel = visionResult
                ? language === 'ar'
                  ? 'معاينة التصنيف الذكي بالصورة'
                  : 'AI Photo Extraction Preview'
                : aiTranscribedInfo
                ? language === 'ar'
                  ? 'معاينة التصنيف الصوتي الذكي'
                  : 'Voice-to-Text AI Extraction Preview'
                : language === 'ar'
                ? 'معاينة البلاغ المرفق بصورة قبل الإرسال'
                : 'Photo Attachment Triage Preview';

              const severityAccentClass =
                extractedSeverity === 'Critical'
                  ? 'text-rose-700 dark:text-rose-400 border-rose-500/35 bg-rose-500/10'
                  : extractedSeverity === 'High'
                  ? 'text-amber-700 dark:text-amber-300 border-amber-500/35 bg-amber-500/10'
                  : 'text-teal-700 dark:text-teal-300 border-teal-500/35 bg-teal-500/10';

              return (
                <section
                  aria-label={language === 'ar' ? 'ملخص التصنيف الذكي قبل الإرسال' : 'Pre-Submission AI Extraction Summary'}
                  className="rounded-xl border border-teal-500/40 bg-slate-50 dark:bg-[#0B1424] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                        {sourceModeLabel}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                      {language === 'ar'
                        ? 'راجع الحقول المستخرجة قبل الإرسال النهائي'
                        : 'Verify extracted routing before final submission'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {language === 'ar' ? 'القطاع البلدي المستخرج' : 'Extracted Municipal Sector'}
                      </div>
                      <div className="font-bold text-[#0F172A] dark:text-white leading-snug">
                        {language === 'ar'
                          ? PRIMARY_SECTOR_LABELS_AR[extractedSector]
                          : extractedSector}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {language === 'ar' ? 'مستوى الخطورة' : 'Severity Level'}
                      </div>
                      <div className="pt-0.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-bold ${severityAccentClass}`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{localizeSeverity(extractedSeverity, language)}</span>
                        </span>
                      </div>
                      <div className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        {language === 'ar'
                          ? `المدة المتوقعة ~${historicalPrediction.etaHours} ساعة`
                          : `Est. SLA ~${historicalPrediction.etaHours} hrs`}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {language === 'ar' ? 'الجهة الأقرب المسؤولة' : 'Nearest Responsible Agency'}
                      </div>
                      <div className="font-bold text-[#0284C7] dark:text-[#38BDF8] leading-snug">
                        {agencyDisplay}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {BOROUGH_DATA.find((b) => b.id === borough)?.[
                          language === 'ar' ? 'nameAr' : 'name'
                        ] ?? borough}{' '}
                        · {address}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })()}

            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <Languages className="w-4 h-4 shrink-0 mt-0.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>{t.reportEnglishNormalizationNote}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {nearbyDuplicate && (
                <button
                  type="button"
                  onClick={handleMergeDuplicate}
                  style={{ backgroundColor: 'var(--cp-accent)' }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  <GitMerge className="w-4 h-4" />
                  <span>
                    {language === 'ar'
                      ? `دمج مع البلاغ ${nearbyDuplicate.ticket.id} (على بُعد ${nearbyDuplicate.distanceM} متر)`
                      : `Merge into ${nearbyDuplicate.ticket.id} (${nearbyDuplicate.distanceM}m)`}
                  </span>
                </button>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-[#0F172A] text-white dark:bg-slate-100 dark:text-[#0F172A] hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlusCircle className="w-4 h-4" />
                )}
                <span>
                  {submitting
                    ? language === 'ar'
                      ? 'جارٍ التوحيد والإرسال...'
                      : 'Standardizing & Submitting...'
                    : language === 'ar'
                    ? 'إرسال بلاغ 311 ومزامنته'
                    : 'Submit Complaint & Sync to Civic Pipeline'}
                </span>
              </button>
            </div>
          </form>

          {/* Right: 200m Geospatial Duplicate Ticket Merger + Active Ledger */}
          <div className="lg:col-span-5 space-y-6">
            {/* 200m Geospatial Merger Status */}
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  {language === 'ar'
                    ? 'كاشف البلاغات المكررة ضمن 200 متر'
                    : '200m Geospatial Duplicate Detector'}
                </h2>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'النطاق: 200 متر' : 'Radius: 200m'}
                </span>
              </div>

              {nearbyDuplicate ? (
                <div className="p-4 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-200">
                    <span>
                      {language === 'ar'
                        ? 'تم العثور على بلاغ مطابق نشط'
                        : 'Active Match Found'}
                    </span>
                    <span className="font-mono-tabular">
                      {language === 'ar'
                        ? `على بُعد ${nearbyDuplicate.distanceM} متر`
                        : `${nearbyDuplicate.distanceM} meters away`}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                    {nearbyDuplicate.ticket.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{nearbyDuplicate.ticket.address}</span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
                    {nearbyDuplicate.ticket.id} ·{' '}
                    {language === 'ar'
                      ? `مؤكد من ${nearbyDuplicate.ticket.confirmations} مواطنين`
                      : `${nearbyDuplicate.ticket.confirmations} citizen confirmations`}{' '}
                    · {nearbyDuplicate.ticket.agency}
                  </div>
                  <button
                    type="button"
                    onClick={handleMergeDuplicate}
                    style={{ backgroundColor: 'var(--cp-accent)' }}
                    className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                  >
                    <GitMerge className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? 'دمج ورفع أولوية البلاغ (+1)'
                        : 'Merge & Boost Ticket Priority (+1)'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300">
                  {language === 'ar'
                    ? `لا توجد بلاغات مطابقة مفتوحة ضمن 200 متر من الإحداثيات (${lat.toFixed(4)}, ${lng.toFixed(4)}). سيفتح الإرسال بلاغ 311 رئيسياً جديداً.`
                    : `No open matching tickets within 200 meters of (${lat.toFixed(4)}, ${lng.toFixed(4)}). Submitting will open a new primary 311 dispatch case.`}
                </div>
              )}
            </div>

            {/* Active Citizen Ticket Ledger */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  {language === 'ar'
                    ? `قائمة بلاغات 311 النشطة للأحياء الخمسة (${tickets.length})`
                    : `Active Five-Borough 311 Queue (${tickets.length})`}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'السجل المباشر للبلاغات' : 'Live Client Ledger'}
                </span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[430px] overflow-y-auto">
                {tickets.map((t) => (
                  <div key={t.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          <span>{t.id}</span>
                          <span>
                            {language === 'ar'
                              ? `${
                                  t.severity === 'Critical'
                                    ? 'حرج'
                                    : t.severity === 'High'
                                    ? 'مرتفع'
                                    : 'متوسط'
                                } · ${t.confirmations} تأكيد`
                              : `${t.severity} · ${t.confirmations} merged`}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                          {t.title}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          {t.address}
                        </div>
                      </div>

                      {t.evidencePreviewUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              url: t.evidencePreviewUrl!,
                              ticketId: t.id,
                              title: t.title,
                              address: t.address,
                            })
                          }
                          title={
                            language === 'ar'
                              ? 'انقر لعرض صورة الدليل بالحجم الكامل'
                              : 'Click to inspect full-size photo evidence'
                          }
                          className="group relative w-16 h-12 rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                        >
                          <img
                            src={t.evidencePreviewUrl}
                            alt={`Evidence for ${t.id}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/40 flex items-center justify-center transition-colors">
                            <ZoomIn className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </span>
                        </button>
                      )}
                    </div>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {t.agency} · {localizeStatus(t.status, language)} · ({t.lat.toFixed(4)},{' '}
                        {t.lng.toFixed(4)})
                      </div>
                      <button
                        type="button"
                        disabled={exportingTicketId === t.id}
                        onClick={() => void handleDownloadPdf(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        title={
                          language === 'ar'
                            ? 'تحميل ملخص PDF منسّق لسجلاتك'
                            : 'Download formatted PDF summary for your records'
                        }
                      >
                        {exportingTicketId === t.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <FileDown className="w-3 h-3" />
                        )}
                        <span>{language === 'ar' ? 'ملخص PDF' : 'PDF Summary'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Shield className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="font-semibold text-[#0F172A] dark:text-white">
                {language === 'ar'
                  ? 'أكاديمية نيويورك 311 الميدانية ثلاثية الأبعاد (12 مستوى)'
                  : 'NYC 311 3D Field Academy (12 Playable Levels)'}
              </span>
              <span className="hidden md:inline text-slate-400">·</span>
              <span className="hidden md:inline text-[11px]">
                {language === 'ar'
                  ? 'WASD للحركة · سحب الماوس لتدوير الكاميرا · E للتفاعل · Shift للجري'
                  : 'WASD Move · Mouse Drag Orbit · E / Space Interact · Shift Sprint'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void toggleGameFullscreen()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isGameFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'خروج من ملء الشاشة' : 'Exit Fullscreen'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'ملء الشاشة' : 'Fullscreen'}</span>
                </>
              )}
            </button>
          </div>

          <div
            ref={gameContainerRef}
            className={
              isGameFullscreen
                ? 'fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#cfdae3] [transform:translateZ(0)]'
                : 'h-[680px] min-h-[680px] w-full relative overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700 shadow-lg bg-[#cfdae3] [transform:translateZ(0)]'
            }
          >
            {isGameFullscreen && (
              <button
                type="button"
                onClick={() => void toggleGameFullscreen()}
                className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-950/80 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-900 backdrop-blur-md shadow-xl cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'إغلاق ملء الشاشة' : 'Exit Fullscreen'}</span>
              </button>
            )}
            <GameApp
              initialLanguage={language === 'ar' ? 'ar' : 'en'}
              onCompleteMission={(missionId, score) => {
                const mappedBadge = ((missionId - 1) % 4) + 1;
                onCompleteMission(mappedBadge, score);
              }}
            />
          </div>
        </div>
      )}

      {/* Sleek Live Sync Confirmation Toast */}
      {syncToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-5 z-50 max-w-sm rounded-xl border border-[#10B981]/45 bg-[#0F172A]/95 backdrop-blur-md px-4 py-3 text-white shadow-2xl shadow-emerald-950/40"
        >
          <div className="flex items-start gap-2.5">
            <CloudUpload className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold flex items-center gap-2">
                <span className="font-mono-tabular text-[#38BDF8]">
                  {syncToast.ticketId}
                </span>
                <span className="text-[#10B981]">
                  · {localizeStatus('Open', language)}
                </span>
              </div>
              <div className="text-slate-200">
                {syncToast.syncResult.mode === 'synced-webhook'
                  ? language === 'ar'
                    ? 'تمت المزامنة مع جدول Google المباشر بنجاح'
                    : 'Synced to Live Google Sheet · Civic Pipeline'
                  : language === 'ar'
                  ? 'تم الحفظ في خط البيانات المباشر'
                  : 'Saved to Live Civic Pipeline'}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Full-Size Photo Evidence Lightbox Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo evidence for ${lightboxPhoto.ticketId}`}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-xl border border-[#1E293B] bg-[#0F172A] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#1E293B] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-mono-tabular font-semibold text-[#38BDF8]">
                  {lightboxPhoto.ticketId}
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {lightboxPhoto.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {lightboxPhoto.address}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label={language === 'ar' ? 'إغلاق معاينة الصورة' : 'Close photo preview'}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E293B] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#090D16] flex items-center justify-center">
              <img
                src={lightboxPhoto.url}
                alt={`Full photo evidence for ${lightboxPhoto.ticketId}`}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
      {/* Smart 150m / 24h Duplicate Prevention & Community Upvoting Modal */}
      {duplicatePromptMatch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.dupModalTitle}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDuplicatePromptMatch(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-2xl border border-amber-400/50 dark:border-amber-500/40 bg-white dark:bg-[#0F1624] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-amber-50/80 dark:bg-amber-950/35 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  {t.dupModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDuplicatePromptMatch(null)}
                aria-label={language === 'ar' ? 'إغلاق نافذة التحقق من التكرار' : 'Close duplicate check modal'}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {t.dupModalBodyPrefix} (
                <strong className="font-mono-tabular text-amber-700 dark:text-amber-300">
                  {duplicatePromptMatch.ticket.confirmations}{' '}
                  {t.dupModalNeighborsConfirmed}
                </strong>
                ). {t.dupModalBodyQuestion}
              </p>

              {/* Matched Existing Ticket Summary */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-bold text-[#0284C7] dark:text-[#38BDF8]">
                    {duplicatePromptMatch.ticket.id}
                  </span>
                  <span className="font-mono-tabular text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    {language === 'ar'
                      ? `${duplicatePromptMatch.distanceM} م`
                      : `${duplicatePromptMatch.distanceM}m`}{' '}
                    · {localizeSeverity(duplicatePromptMatch.ticket.severity, language)}
                  </span>
                </div>
                <div className="font-bold text-[#0F172A] dark:text-white">
                  {duplicatePromptMatch.ticket.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {duplicatePromptMatch.ticket.address} ·{' '}
                  {duplicatePromptMatch.ticket.agency}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => executeUpvoteAndEscalate(duplicatePromptMatch)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>{t.dupUpvoteEscalateBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void finalizeNewSubmission()}
                  className="px-3.5 py-2.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white underline underline-offset-4 cursor-pointer text-center"
                >
                  {t.dupSubmitSeparateLink}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Webcam / Camera Capture Preview Modal */}
      {cameraModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Live Camera Photo Capture"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0F172A] text-white shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#38BDF8]" />
                <span className="text-sm font-bold">
                  {language === 'ar'
                    ? 'معاينة الكاميرا المباشرة — التبليغ بالذكاء الاصطناعي'
                    : 'Live Camera Preview — AI Instant Photo Report'}
                </span>
              </div>
              <button
                type="button"
                onClick={stopLiveCamera}
                aria-label={language === 'ar' ? 'إغلاق الكاميرا المباشرة' : 'Close live camera'}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-slate-800 flex items-center justify-center">
                <video
                  ref={cameraVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {cameraStarting && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-xs text-slate-200">
                    <Loader2 className="w-6 h-6 animate-spin text-[#38BDF8]" />
                    <span>
                      {language === 'ar'
                        ? 'جارٍ تشغيل الكاميرا...'
                        : 'Starting live camera...'}
                    </span>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={stopLiveCamera}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={cameraStarting || Boolean(cameraError)}
                  onClick={() => void handleCaptureWebcamFrame()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#10B981] hover:bg-[#059669] text-[#06130E] disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ar'
                      ? 'التقاط وتحليل بالذكاء الاصطناعي'
                      : 'Capture & Analyze Photo'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
