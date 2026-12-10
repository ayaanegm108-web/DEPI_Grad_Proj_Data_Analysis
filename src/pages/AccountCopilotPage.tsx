import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Filter,
  LogIn,
  LogOut,
  Mail,
  Save,
  Trash2,
  User,
  Webhook,
  Send,
  AlertCircle,
  Loader2,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  X,
  Database,
  Upload,
  Download,
  RotateCcw,
} from 'lucide-react';
import {
  AppRole,
  BoroughId,
  CivicTicket,
  Language,
  PageId,
  SafetyBadge,
  UserProfile,
} from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import { DEFAULT_POWERBI_SYNC_TEMPLATE } from '../data/cityPulseData';
import {
  buildOfficialLiveMetrics,
  DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE,
  OFFICIAL_2026_CORE,
} from '../data/official2026Baseline';
import {
  inferBoroughFromNycAddress,
  isValidFiveDigitZip,
  NYC_DEMO_LOCATIONS,
} from '../data/civicFeaturesData';
import { useCityData } from '../context/CityDataContext';
import { useFirebase } from '../context/FirebaseContext';
import {
  getFirebaseAuthStrings,
  getUiStrings,
  getWorkspaceShellStrings,
  TRANSLATIONS,
} from '../i18n';
import { ANIMAL_AVATARS, CitizenAvatar } from '../components/CitizenAvatar';

export type ProfilePageTab = 'details' | 'activity' | 'signout';

interface AccountCopilotPageProps {
  language: Language;
  activeRole: AppRole;
  viewMode?: 'profile' | 'official_settings';
  initialTab?: ProfilePageTab;
  profile: UserProfile;
  badges: SafetyBadge[];
  tickets: CivicTicket[];
  onSaveProfile: (updated: UserProfile) => void;
  onLaunchMission: (missionId: number) => void;
  onNavigate: (page: PageId) => void;
}

function resizeAvatarDataUrl(dataUrl: string, maxDim = 320): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      if (scale >= 1) {
        resolve(dataUrl);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const AccountCopilotPage: React.FC<AccountCopilotPageProps> = ({
  language,
  activeRole,
  viewMode,
  initialTab = 'details',
  profile,
  badges,
  tickets,
  onSaveProfile,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const ui = getUiStrings(language);
  const authStrings = getFirebaseAuthStrings(language);
  const shell = getWorkspaceShellStrings(language);
  const isAr = language === 'ar';
  const isCitizen = activeRole === 'citizen';
  const isOfficial = activeRole === 'official';
  const showOfficialSettings = viewMode ? viewMode === 'official_settings' : isOfficial;

  const {
    metrics,
    citizenLocation,
    radarLocationStatus,
    saveHomeLocation,
    enableLiveGpsRadar,
    disableLiveGpsRadar,
    dismissLocationSetupPrompt,
    statsOverride,
    statsLastSyncedAt,
    importPowerBiStatsJson,
    resetPowerBiStats,
  } = useCityData();

  const {
    user: firebaseUser,
    authBusy,
    authError,
    savedReports,
    bookmarkedTickets,
    filterPresets,
    signInWithGoogle,
    signOutUser,
    saveUserProfileInfo,
    deleteSavedReport,
    toggleTicketBookmark,
    deleteFilterPreset,
  } = useFirebase();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const statsFileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeProfileTab, setActiveProfileTab] = useState<ProfilePageTab>(initialTab);
  const [draft, setDraft] = useState<UserProfile>({
    ...profile,
    borough: citizenLocation.homeBorough || profile.borough,
    homeAddress: citizenLocation.homeAddress || profile.homeAddress || '',
    homeZipCode: citizenLocation.homeZipCode || profile.homeZipCode || '',
    phone: profile.phone ?? '',
    avatar: profile.avatar || profile.avatarDataUrl || '/avatars/avatar-1.png',
  });
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const [placeholderIdx, setPlaceholderIdx] = useState<number>(0);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatusNote, setGpsStatusNote] = useState<string | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const officialMetrics = buildOfficialLiveMetrics(metrics, statsOverride);
  const [statsJsonDraft, setStatsJsonDraft] = useState<string>(() =>
    JSON.stringify(
      statsOverride ??
        (isOfficial
          ? DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE
          : DEFAULT_POWERBI_SYNC_TEMPLATE),
      null,
      2
    )
  );
  const [statsSyncFeedback, setStatsSyncFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setActiveProfileTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      fullName: profile.fullName || prev.fullName,
      email: profile.email || prev.email,
      avatar: profile.avatar || prev.avatar,
      avatarDataUrl: profile.avatarDataUrl,
      avatarPresetId: profile.avatarPresetId,
    }));
  }, [profile.fullName, profile.email, profile.avatar, profile.avatarDataUrl, profile.avatarPresetId]);

  useEffect(() => {
    if (!statsOverride) {
      setStatsJsonDraft(
        JSON.stringify(
          isOfficial
            ? DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE
            : DEFAULT_POWERBI_SYNC_TEMPLATE,
          null,
          2
        )
      );
    }
  }, [isOfficial, statsOverride]);

  // Cycle realistic NYC placeholders (defaults to Corona Queens 11368 -> cycles with Bronx 10451)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % NYC_DEMO_LOCATIONS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!saveToast) return;
    const timer = window.setTimeout(() => setSaveToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [saveToast]);

  const activePlaceholderDemo = NYC_DEMO_LOCATIONS[placeholderIdx];

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError(
        isAr
          ? 'يرجى اختيار ملف صورة صالح (PNG أو JPG أو WebP).'
          : 'Please select a valid image file (PNG, JPG, or WebP).'
      );
      return;
    }

    setAvatarError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const optimized = await resizeAvatarDataUrl(reader.result, 320);
      setDraft((prev) => ({
        ...prev,
        avatar: optimized,
        avatarDataUrl: optimized,
        avatarPresetId: undefined,
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSelectAnimalAvatar = (avatarPath: string, avatarId: string) => {
    setAvatarError(null);
    setDraft((prev) => ({
      ...prev,
      avatar: avatarPath,
      avatarDataUrl: undefined,
      avatarPresetId: avatarId,
    }));
  };

  const handleClearAvatar = () => {
    setAvatarError(null);
    setDraft((prev) => ({
      ...prev,
      avatar: '',
      avatarDataUrl: undefined,
      avatarPresetId: undefined,
    }));
  };

  const handleAddressChange = (value: string) => {
    const inferred = inferBoroughFromNycAddress(value, draft.homeZipCode);
    setDraft((prev) => ({
      ...prev,
      homeAddress: value,
      borough: inferred ?? prev.borough,
    }));
  };

  const handleZipChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 5);
    setZipError(null);
    const inferred =
      digitsOnly.length === 5
        ? inferBoroughFromNycAddress(draft.homeAddress ?? '', digitsOnly)
        : null;
    setDraft((prev) => ({
      ...prev,
      homeZipCode: digitsOnly,
      borough: inferred ?? prev.borough,
    }));
  };

  const handleFillDemoLocation = (demoIdx: number) => {
    const demo = NYC_DEMO_LOCATIONS[demoIdx];
    if (!demo) return;
    setZipError(null);
    setDraft((prev) => ({
      ...prev,
      borough: demo.borough,
      homeAddress: demo.address,
      homeZipCode: demo.zipCode,
    }));
  };

  const isValidEmailAddress = (raw: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());

  const handleSaveEmailOnly = () => {
    const trimmedEmail = draft.email.trim();
    if (!isValidEmailAddress(trimmedEmail)) {
      setEmailError(shell.emailInvalidError);
      return;
    }
    setEmailError(null);
    const updated: UserProfile = { ...draft, email: trimmedEmail };
    setDraft(updated);
    onSaveProfile(updated);
    if (firebaseUser) {
      void saveUserProfileInfo({
        displayName: updated.fullName,
        email: trimmedEmail,
      }).catch(() => undefined);
    }
    setSaveToast(shell.emailSavedToast);
  };

  const handleEmailSignIn = async () => {
    const trimmedEmail = draft.email.trim();
    if (trimmedEmail && !isValidEmailAddress(trimmedEmail)) {
      setEmailError(shell.emailInvalidError);
      return;
    }
    setEmailError(null);
    if (trimmedEmail) {
      const updated: UserProfile = { ...draft, email: trimmedEmail };
      setDraft(updated);
      onSaveProfile(updated);
    }
    const ok = await signInWithGoogle(trimmedEmail || undefined);
    if (ok && trimmedEmail) {
      setSaveToast(shell.emailSavedToast);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedAddress = (draft.homeAddress ?? '').trim();
    const trimmedZip = (draft.homeZipCode ?? '').trim();
    const trimmedEmail = draft.email.trim();

    if (trimmedEmail.length > 0 && !isValidEmailAddress(trimmedEmail)) {
      setEmailError(shell.emailInvalidError);
      return;
    }
    setEmailError(null);

    // Enforce strict 5-digit NYC ZIP validation whenever an address or ZIP is entered
    if ((trimmedAddress.length > 0 || trimmedZip.length > 0) && !isValidFiveDigitZip(trimmedZip)) {
      setZipError(
        isAr
          ? 'يجب أن يتكوّن الرمز البريدي من 5 أرقام صحيحة (مثال: 11368).'
          : 'ZIP Code must be exactly 5 digits (e.g., 11368 or 10451).'
      );
      return;
    }

    setZipError(null);
    const syncedBorough =
      inferBoroughFromNycAddress(trimmedAddress, trimmedZip) ?? draft.borough;

    const normalizedProfile: UserProfile = {
      ...draft,
      email: trimmedEmail,
      borough: syncedBorough,
      homeAddress: trimmedAddress,
      homeZipCode: trimmedZip,
    };

    setDraft(normalizedProfile);
    onSaveProfile(normalizedProfile);
    saveHomeLocation({
      borough: syncedBorough,
      address: trimmedAddress,
      zipCode: trimmedZip,
    });
    if (firebaseUser) {
      void saveUserProfileInfo({
        displayName: normalizedProfile.fullName,
        email: trimmedEmail,
      }).catch(() => undefined);
    }
    setSaveToast(t.profileSavedToast);
  };

  const handleToggleProfileGps = async () => {
    if (citizenLocation.gpsEnabled) {
      disableLiveGpsRadar();
      setGpsStatusNote(
        citizenLocation.homeConfigured
          ? isAr
            ? 'تم إيقاف GPS الحي — يعمل رادار السلامة الآن باستخدام عنوان منزلك المحفوظ.'
            : 'Live GPS disabled — Safety Radar gracefully fell back to your Saved Home Address.'
          : isAr
          ? 'تم إيقاف تتبع الموقع.'
          : 'Live GPS tracking disabled.'
      );
      return;
    }

    setGpsLoading(true);
    setGpsStatusNote(null);
    const res = await enableLiveGpsRadar();
    setGpsLoading(false);
    setGpsStatusNote(res.message);
  };

  const handleTestWebhook = async () => {
    const url = draft.n8nWebhookUrl.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      setWebhookStatus({
        ok: false,
        message: isAr
          ? 'أدخل رابط n8n Webhook يبدأ بـ https:// قبل الاختبار.'
          : 'Enter a valid https:// n8n Webhook URL before testing.',
      });
      return;
    }

    setTestingWebhook(true);
    setWebhookStatus(null);
    onSaveProfile(draft);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (draft.n8nApiHeader.trim()) {
        headers['X-CityPulse-Token'] = draft.n8nApiHeader.trim();
      }
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event: 'citypulse_webhook_ping',
          user: draft.fullName,
          borough: draft.borough,
          earnedBadges: badges.filter((b) => b.earned).map((b) => b.id),
        }),
      });
      if (res.ok) {
        setWebhookStatus({
          ok: true,
          message: isAr
            ? `تم الاتصال بنجاح! استجاب الرابط بالحالة HTTP ${res.status}. اختر وضع "رابط n8n Webhook مخصص" لتوجيه الدرج الذكي إليه.`
            : `Connected! Webhook responded with HTTP ${res.status}. Switch Copilot Mode to "Custom n8n Webhook" to route the floating drawer here.`,
        });
      } else {
        setWebhookStatus({
          ok: false,
          message: isAr
            ? `تم الوصول للرابط لكنه أعاد الحالة HTTP ${res.status}. تأكد من تفعيل عقدة Webhook لطلبات POST.`
            : `Endpoint reachable but returned HTTP ${res.status}. Verify your n8n Webhook node is listening for POST requests.`,
        });
      }
    } catch {
      setWebhookStatus({
        ok: false,
        message: isAr
          ? 'تم حفظ الرابط، لكن فشل الاتصال من المتصفح (تحقق من الإنترنت أو إعدادات CORS).'
          : 'Saved URL, but browser fetch failed (network offline or CORS blocked by webhook host).',
      });
    } finally {
      setTestingWebhook(false);
    }
  };

  const activeBoroughMeta =
    BOROUGH_DATA.find((b) => b.id === draft.borough) ?? BOROUGH_DATA[2];

  // Dedicated Government Official View: Agency & Copilot Settings (only when in official_settings mode)
  if (showOfficialSettings) {
    const handleOfficialSave = (e: React.FormEvent) => {
      e.preventDefault();
      onSaveProfile(draft);
      setSaveToast(
        isAr
          ? 'تم حفظ إعدادات الجهة ومحرك الذكاء الاصطناعي بنجاح.'
          : 'Agency & AI Copilot settings saved successfully.'
      );
    };

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-10 sm:pt-12 pb-14 space-y-8">
        {saveToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 end-5 z-50 max-w-sm rounded-xl border border-emerald-500/40 bg-[#0F172A] text-white px-4 py-3 shadow-2xl flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed flex-1">{saveToast}</div>
            <button
              type="button"
              onClick={() => setSaveToast(null)}
              aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notification'}
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-[#059669] dark:text-[#10B981]">
              {isAr
                ? 'تكوين الجهة الحكومية · تكامل n8n والذكاء الاصطناعي'
                : 'Municipal Command Configuration · n8n Webhook & AI Copilot Engine'}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {ui.accountOfficialTitle}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {ui.accountOfficialSubtitle}
            </p>
          </div>

          <div className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300 shrink-0">
            {isAr ? 'المحرك النشط:' : 'Active Engine:'}{' '}
            <strong className="text-[#10B981]">
              {draft.copilotMode === 'n8n' ? 'n8n Webhook' : 'Gemini 4'}
            </strong>
          </div>
        </div>

        <form onSubmit={handleOfficialSave} className="space-y-6">
          {/* Card 1: Copilot Engine & n8n Webhook Integration */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <Webhook className="w-4 h-4 text-[#38BDF8]" />
              <div>
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                  {ui.accountWebhookTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'اختر بين محرك Gemini 4 المدمج أو توجيه استعلامات المسؤولين إلى سير عمل n8n مخصص.'
                    : 'Switch between the built-in Gemini 4 urban intelligence engine or route queries to your agency n8n workflow.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                {isAr ? 'محرك الدرج الذكي النشط' : 'Active Floating Copilot Engine'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, copilotMode: 'gemini' })}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    draft.copilotMode === 'gemini'
                      ? 'border-[#38BDF8] bg-sky-50/70 dark:bg-sky-950/35'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {isAr ? 'Gemini 4 المدمج (افتراضي)' : 'Gemini 4 Built-in Engine (Default)'}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr
                      ? `ثنائي اللغة (عربي/إنجليزي) ومربوط ببيانات ${officialMetrics.totalRequests.toLocaleString()} سجل 311 (${OFFICIAL_2026_CORE.shortTotalCompact}) وخرائط Google`
                      : `Bilingual EN/AR · Live ${officialMetrics.totalRequests.toLocaleString()} (${OFFICIAL_2026_CORE.shortTotalCompact}) NYC 311 telemetry & Google Maps Grounding`}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, copilotMode: 'n8n' })}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    draft.copilotMode === 'n8n'
                      ? 'border-[#38BDF8] bg-sky-50/70 dark:bg-sky-950/35'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {isAr ? 'رابط n8n Webhook مخصص' : 'Custom Agency n8n Webhook'}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'إرسال استعلامات POST مباشرة إلى مسار أتمتة الجهة الحكومية'
                      : 'Route executive POST payloads to your internal n8n automation workflow'}
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'رابط n8n Webhook (POST)' : 'n8n Webhook URL (POST)'}
                </label>
                <input
                  type="url"
                  value={draft.n8nWebhookUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, n8nWebhookUrl: e.target.value })
                  }
                  placeholder="https://your-n8n-host.app/webhook/city-pulse-copilot"
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr
                    ? 'رمز الترويسة المشترك (X-CityPulse-Token)'
                    : 'Shared Header Token (X-CityPulse-Token)'}
                </label>
                <input
                  type="text"
                  value={draft.n8nApiHeader}
                  onChange={(e) =>
                    setDraft({ ...draft, n8nApiHeader: e.target.value })
                  }
                  placeholder={isAr ? 'رمز مصادقة اختياري للترويسة' : 'Optional authentication header'}
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>
            </div>

            {webhookStatus && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  webhookStatus.ok
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
                }`}
              >
                {webhookStatus.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                )}
                <span>{webhookStatus.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-[#10B981] hover:bg-[#059669] text-[#06130E] transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t.profileSaveOfficialBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleTestWebhook()}
                disabled={testingWebhook}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>
                  {testingWebhook
                    ? isAr
                      ? 'جارٍ الاختبار...'
                      : 'Testing...'
                    : ui.accountWebhookTestBtn}
                </span>
              </button>
            </div>
          </div>

          {/* Card 2: Import / Sync Power BI Warehouse Stats JSON */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Database className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                    {ui.accountPowerBiSyncTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'الصق أو ارفع ملف JSON بأرقام مستودع Power BI الدقيقة لتحديث مؤشرات الأحياء الخمسة والتصنيفات فوراً عبر المنصة.'
                      : 'Paste or upload exact Power BI warehouse aggregates (JSON) to instantly update Executive Overview KPIs and borough benchmarks.'}
                  </p>
                </div>
              </div>

              <div className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300 shrink-0 text-start sm:text-end">
                <div>
                  {isAr ? 'الأساس النشط:' : 'Active Baseline:'}{' '}
                  <strong className="text-[#10B981]">
                    {officialMetrics.baselineTotalRequests.toLocaleString()}
                  </strong>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {statsLastSyncedAt
                    ? isAr
                      ? `آخر مزامنة: ${statsLastSyncedAt}`
                      : `Synced: ${statsLastSyncedAt}`
                    : isAr
                    ? `مستودع ${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} سجل (${OFFICIAL_2026_CORE.shortTotalCompact} · إغلاق ${OFFICIAL_2026_CORE.resolutionRatePct}% · متوسط ${OFFICIAL_2026_CORE.avgResolutionHrs} س)`
                    : `${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} Verified Records (${OFFICIAL_2026_CORE.shortTotalCompact} · ${OFFICIAL_2026_CORE.resolutionRatePct}% Closure · ${OFFICIAL_2026_CORE.avgResolutionHrs}h Avg)`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => statsFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-xs font-semibold text-[#0F172A] dark:text-white hover:border-[#38BDF8]/60 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{ui.accountUploadJsonBtn}</span>
              </button>
              <input
                ref={statsFileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setStatsJsonDraft(reader.result);
                      const outcome = importPowerBiStatsJson(reader.result);
                      setStatsSyncFeedback(outcome);
                      if (outcome.ok) setSaveToast(outcome.message);
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => {
                  const blob = new Blob(
                    [JSON.stringify(DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE, null, 2)],
                    { type: 'application/json;charset=utf-8' }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'city-pulse-powerbi-2026-stats-template.json';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#10B981]" />
                <span>{ui.accountDownloadTemplateBtn}</span>
              </button>

              {statsOverride && (
                <button
                  type="button"
                  onClick={() => {
                    resetPowerBiStats();
                    setStatsJsonDraft(
                      JSON.stringify(DEFAULT_OFFICIAL_2026_SYNC_TEMPLATE, null, 2)
                    );
                    setStatsSyncFeedback({
                      ok: true,
                      message: isAr
                        ? `تمت استعادة مستودع بيانات 2026 الافتراضي (${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} سجل موثق · ${OFFICIAL_2026_CORE.resolutionRatePct}% إغلاق · ${OFFICIAL_2026_CORE.avgResolutionHrs} ساعة).`
                        : `Restored default 2026 warehouse baseline (${OFFICIAL_2026_CORE.totalRequests.toLocaleString()} records · ${OFFICIAL_2026_CORE.resolutionRatePct}% closure · ${OFFICIAL_2026_CORE.avgResolutionHrs}h avg).`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.accountResetJsonBtn}</span>
                </button>
              )}
            </div>

            <textarea
              rows={8}
              value={statsJsonDraft}
              onChange={(e) => setStatsJsonDraft(e.target.value)}
              spellCheck={false}
              dir="ltr"
              className="w-full px-3.5 py-2.5 text-[11px] font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />

            {statsSyncFeedback && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  statsSyncFeedback.ok
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200'
                }`}
              >
                {statsSyncFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                )}
                <span>{statsSyncFeedback.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const outcome = importPowerBiStatsJson(statsJsonDraft);
                  setStatsSyncFeedback(outcome);
                  if (outcome.ok) {
                    setSaveToast(outcome.message);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#06130E] transition-colors cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{ui.accountApplyJsonBtn}</span>
              </button>
            </div>
          </div>

          {/* Card 3: Agency Identity & Executive Contact */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                {isAr ? 'بيانات الجهة والمسؤول التنفيذي' : 'Agency Identity & Executive Profile'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تُدرج هذه البيانات تلقائياً في التقارير التنفيذية (PDF) وإشعارات الفرز.'
                  : 'Used on exported Executive Borough PDF Briefings and official dispatch payloads.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profileFullName}
                </label>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'المسمى الوظيفي' : 'Executive Role / Title'}
                </label>
                <input
                  type="text"
                  value={draft.roleTitle}
                  onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'الجهة / الدائرة البلدية' : 'Municipal Agency'}
                </label>
                <input
                  type="text"
                  value={draft.agency}
                  onChange={(e) => setDraft({ ...draft, agency: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isAr ? 'نطاق الإشراف الأساسي' : 'Primary Jurisdiction Borough'}
                </label>
                <select
                  value={draft.borough}
                  onChange={(e) =>
                    setDraft({ ...draft, borough: e.target.value as BoroughId })
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                >
                  {BOROUGH_DATA.map((b) => (
                    <option key={b.id} value={b.id}>
                      {isAr ? b.nameAr : b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profileEmail}
                </label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profilePhone}
                </label>
                <input
                  type="tel"
                  value={draft.phone ?? ''}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  const activeRoleLabel =
    activeRole === 'citizen'
      ? shell.roleCitizenTitle
      : activeRole === 'official'
      ? shell.roleOfficialTitle
      : shell.roleResearcherTitle;

  const totalSavedItems =
    savedReports.length + bookmarkedTickets.length + filterPresets.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-10 sm:pt-12 pb-14 space-y-8">
      {/* Success Toast Notification */}
      {saveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 end-5 z-50 max-w-sm rounded-xl border border-emerald-500/40 bg-[#0F172A] text-white px-4 py-3 shadow-2xl shadow-emerald-950/40 flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed flex-1">{saveToast}</div>
          <button
            type="button"
            onClick={() => setSaveToast(null)}
            aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notification'}
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Focused Header + Compact Profile Tabs (including small Sign out tab) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-[#059669] dark:text-[#10B981]">
            {activeRoleLabel} · {isAr ? activeBoroughMeta.nameAr : activeBoroughMeta.name}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {t.profileEditorTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {t.profileEditorSubtitle}
          </p>
        </div>

        {/* Compact Segmented Tab Strip Inside Profile (Details | Saved Activity | Small Sign Out Tab) */}
        <div
          role="tablist"
          aria-label={shell.profileModalTitle}
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1624] border border-slate-200 dark:border-slate-800 self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeProfileTab === 'details'}
            onClick={() => setActiveProfileTab('details')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeProfileTab === 'details'
                ? 'bg-white dark:bg-[#172136] text-[#0F172A] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{shell.tabProfileDetails}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeProfileTab === 'activity'}
            onClick={() => setActiveProfileTab('activity')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeProfileTab === 'activity'
                ? 'bg-white dark:bg-[#172136] text-[#0F172A] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{shell.tabSavedActivity}</span>
            {firebaseUser && totalSavedItems > 0 && (
              <span className="font-mono-tabular text-[11px] text-[#059669] dark:text-[#10B981]">
                ({totalSavedItems})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeProfileTab === 'signout'}
            onClick={() => setActiveProfileTab('signout')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeProfileTab === 'signout'
                ? 'bg-white dark:bg-[#172136] text-rose-600 dark:text-rose-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{shell.tabSignOut}</span>
          </button>
        </div>
      </div>

      {/* ================= TAB 2: SAVED ACTIVITY ================= */}
      {activeProfileTab === 'activity' && (
        <div className="space-y-6">
          {!firebaseUser ? (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  {shell.activityGuestBannerTitle}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                  {shell.activityGuestBannerBody}
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleEmailSignIn()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{shell.emailSignInBtn}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Saved Citizen Reports */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                      {shell.activityReportsTitle}
                    </h2>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {savedReports.length}
                  </span>
                </div>
                {savedReports.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {shell.activityReportsEmpty}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedReports.map((rep) => {
                      const liveMatch = tickets.find((tk) => tk.id === rep.ticketId);
                      const statusLabel = liveMatch?.status ?? rep.status;
                      return (
                        <div
                          key={rep.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                              {rep.title}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
                              {rep.ticketId} · {statusLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void deleteSavedReport(rep.id)}
                            aria-label={authStrings.myReportsDeleteBtn}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bookmarked Tickets */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Bookmark className="w-4 h-4 text-amber-500 shrink-0" />
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                      {shell.activityBookmarksTitle}
                    </h2>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {bookmarkedTickets.length}
                  </span>
                </div>
                {bookmarkedTickets.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {shell.activityBookmarksEmpty}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bookmarkedTickets.map((bm) => (
                      <div
                        key={bm.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                            {bm.title}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
                            {bm.priorityLevel} · {bm.agency}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void toggleTicketBookmark({
                              ticketId: bm.ticketId,
                              title: bm.title,
                              borough: bm.borough,
                              address: bm.address,
                              priorityLevel: bm.priorityLevel,
                              priorityScore: bm.priorityScore,
                              agency: bm.agency,
                              status: bm.status,
                              savedRole: bm.savedRole,
                            })
                          }
                          aria-label={authStrings.removeBookmarkAria}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Filter Presets */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Filter className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
                      {shell.activityPresetsTitle}
                    </h2>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {filterPresets.length}
                  </span>
                </div>
                {filterPresets.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {shell.activityPresetsEmpty}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filterPresets.map((preset) => (
                      <div
                        key={preset.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                            {preset.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {preset.scope === 'official_dispatch'
                              ? shell.presetScopeOfficial
                              : shell.presetScopeResearcher}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate(
                                preset.scope === 'official_dispatch'
                                  ? 'official_dispatch'
                                  : 'researcher_trends'
                              )
                            }
                            aria-label={shell.goToSectionBtn}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteFilterPreset(preset.id)}
                            aria-label={authStrings.deletePresetAria}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: SMALL SIGN OUT / SESSION TAB ================= */}
      {activeProfileTab === 'signout' && (
        <div className="max-w-xl p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-5">
          <div className="flex items-center gap-3.5">
            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt={draft.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
              />
            ) : (
              <CitizenAvatar
                avatar={draft.avatar}
                avatarDataUrl={draft.avatarDataUrl}
                avatarPresetId={draft.avatarPresetId}
                fullName={draft.fullName}
                size="md"
              />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white truncate">
                {firebaseUser ? shell.signOutTabTitle : shell.guestSessionTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {firebaseUser
                  ? `${shell.signedInAsLabel}: ${firebaseUser.email || draft.email}`
                  : draft.email || shell.guestExplorerSubtitle}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {firebaseUser ? shell.signOutTabDesc : shell.guestSessionDesc}
          </p>

          {authError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {authError === 'popup_blocked'
                ? authStrings.authPopupBlocked
                : authStrings.authGenericError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            {firebaseUser ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-semibold text-rose-700 dark:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>{authStrings.signOutBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleEmailSignIn()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>
                  {authBusy ? authStrings.signingInBtn : shell.emailSignInBtn}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 1: RESTORED PROFILE DETAILS & EMAIL SIGN-IN ================= */}
      {activeProfileTab === 'details' && (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: 3D Animal Avatars & Personal Information */}
          <div className="lg:col-span-6 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-5">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                {isAr ? 'الصورة الرمزية والبيانات الشخصية' : 'Avatar & Personal Details'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'اختر شخصية ثلاثية الأبعاد أو ارفع صورتك الخاصة لتظهر في شريط التنقل فوراً.'
                  : 'Pick a 3D City Pulse animal avatar or upload your own photo to update the navbar badge.'}
              </p>
            </div>

            {/* Active Circular Avatar Preview + Upload Photo */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16] space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <CitizenAvatar
                    avatar={draft.avatar}
                    avatarDataUrl={draft.avatarDataUrl}
                    avatarPresetId={draft.avatarPresetId}
                    fullName={draft.fullName}
                    size="xl"
                    className="ring-2 ring-[#10B981]/40 shadow-lg"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={t.profileUploadPhoto}
                    className="absolute -bottom-1 -end-1 w-7 h-7 rounded-full bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#090D16] cursor-pointer transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {t.profileAvatarLabel}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{t.profileUploadPhoto}</span>
                    </button>

                    {(draft.avatar || draft.avatarDataUrl) && (
                      <button
                        type="button"
                        onClick={handleClearAvatar}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.profileRemovePhoto}</span>
                      </button>
                    )}
                  </div>
                  {avatarError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      {avatarError}
                    </p>
                  )}
                </div>
              </div>

              {/* 6 Modern 3D Illustrative Animal Avatars */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
                  {t.profilePresetAvatars}
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {ANIMAL_AVATARS.map((animal) => {
                    const isSelected = draft.avatar === animal.path;
                    return (
                      <button
                        key={animal.id}
                        type="button"
                        onClick={() => handleSelectAnimalAvatar(animal.path, animal.id)}
                        className={`group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#10B981] bg-emerald-50/80 dark:bg-emerald-950/40 ring-2 ring-[#10B981]/35 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-teal-400/70 dark:hover:border-teal-500/60'
                        }`}
                      >
                        <div className="relative">
                          <span className="inline-flex w-14 h-14 rounded-full overflow-hidden border border-teal-500/35 bg-[#091224] shadow-sm">
                            <img
                              src={animal.path}
                              alt={`${animal.labelEn} (${animal.labelAr})`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </span>
                          {isSelected && (
                            <span className="absolute -bottom-0.5 -end-0.5 w-5 h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center border-2 border-white dark:border-[#0F172A] shadow">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="text-center leading-tight">
                          <div className="text-[11px] font-bold text-[#0F172A] dark:text-white">
                            {isAr ? animal.labelAr : animal.labelEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Personal Identity & Contact Fields */}
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profileFullName}
                </label>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  required
                  placeholder="Maya Lin-Rodriguez"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                />
              </div>

              {/* Email Sign-In & Save Email Card */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="profile-email-input"
                    className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                    <span>{t.profileEmail}</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {firebaseUser ? authStrings.cloudSyncedBadge : authStrings.guestDemoBadge}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="profile-email-input"
                    type="email"
                    value={draft.email}
                    onChange={(e) => {
                      setEmailError(null);
                      setDraft({ ...draft, email: e.target.value });
                    }}
                    placeholder="resident@nyc.example.com"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveEmailOnly}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-[#0F172A] dark:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                    <span>{shell.saveEmailBtn}</span>
                  </button>
                </div>

                {emailError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {emailError}
                  </p>
                )}

                {!firebaseUser ? (
                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {shell.emailSignInSubtitle}
                    </span>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleEmailSignIn()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {authBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LogIn className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {authBusy ? authStrings.signingInBtn : shell.emailSignInBtn}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-[#059669] dark:text-[#10B981]">
                    <span className="truncate">
                      {shell.signedInAsLabel}: {firebaseUser.email || draft.email}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  </div>
                )}

                {authError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {authError === 'popup_blocked'
                      ? authStrings.authPopupBlocked
                      : authStrings.authGenericError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profilePhone}
                </label>
                <input
                  type="tel"
                  value={draft.phone ?? ''}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="(212) 555-0194"
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                />
              </div>

              {!isCitizen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {isAr ? 'المسمى الوظيفي' : 'Role / Title'}
                    </label>
                    <input
                      type="text"
                      value={draft.roleTitle}
                      onChange={(e) =>
                        setDraft({ ...draft, roleTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {isAr ? 'الجهة / المجلس المجتمعي' : 'Agency / Community Board'}
                    </label>
                    <input
                      type="text"
                      value={draft.agency}
                      onChange={(e) =>
                        setDraft({ ...draft, agency: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Home Location & 200m Safety Radar */}
          <div className="lg:col-span-6 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[#10B981] shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                    {isAr
                      ? 'موقع المنزل ورادار السلامة (200 متر)'
                      : 'Home Location & 200m Safety Radar'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'يُستخدم لحساب المسافة الفورية لأقرب المخاطر الحرجة في حيّك.'
                      : 'Syncs with your Home page Safety Radar and 1-tap 311 reporting.'}
                  </p>
                </div>
              </div>

              {/* Live Location Status Badge */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold shrink-0 ${
                  radarLocationStatus === 'gps_active'
                    ? 'bg-emerald-500/15 text-[#059669] dark:text-[#10B981] border-emerald-500/35'
                    : radarLocationStatus === 'saved_home'
                    ? 'bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8] border-sky-500/35'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    radarLocationStatus === 'gps_active'
                      ? 'bg-[#10B981]'
                      : radarLocationStatus === 'saved_home'
                      ? 'bg-[#38BDF8]'
                      : 'bg-slate-400'
                  }`}
                />
                <span>
                  {radarLocationStatus === 'gps_active'
                    ? isAr
                      ? 'GPS نشط (تتبع مباشر)'
                      : 'GPS Active (Live Tracking)'
                    : radarLocationStatus === 'saved_home'
                    ? isAr
                      ? 'استخدام عنوان المنزل المحفوظ'
                      : 'Using Saved Home Address'
                    : isAr
                    ? 'الموقع غير مفعّل'
                    : 'Location Disabled'}
                </span>
              </span>
            </div>

            {radarLocationStatus === 'disabled' &&
              !citizenLocation.setupPromptDismissed && (
                <div className="p-3 rounded-xl border border-sky-300/60 dark:border-[#38BDF8]/30 bg-sky-50 dark:bg-sky-950/30 flex items-center justify-between gap-2 text-xs text-sky-900 dark:text-sky-200">
                  <span>
                    {isAr
                      ? 'أضف عنوان منزلك والرمز البريدي (5 أرقام) أو فعّل GPS الحي أدناه لتفعيل تنبيهات 200 متر.'
                      : 'Save your NYC Home Street Address & 5-digit ZIP Code or enable Live GPS below to activate 200m hazard alerts.'}
                  </span>
                  <button
                    type="button"
                    onClick={dismissLocationSetupPrompt}
                    className="p-0.5 text-sky-600 dark:text-sky-300 hover:opacity-75 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

            {/* Home Borough + Street Address + Strict 5-Digit ZIP */}
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.profileHomeBorough}
                </label>
                <select
                  value={draft.borough}
                  onChange={(e) =>
                    setDraft({ ...draft, borough: e.target.value as BoroughId })
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                >
                  {BOROUGH_DATA.map((b) => (
                    <option key={b.id} value={b.id}>
                      {isAr ? b.nameAr : b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.profileHomeAddress}
                  </label>
                  <input
                    type="text"
                    value={draft.homeAddress ?? ''}
                    onChange={(e) => handleAddressChange(e.target.value)}
                    placeholder={activePlaceholderDemo.address}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.profileZipCode} ({isAr ? '5 أرقام' : '5 digits'})
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.homeZipCode ?? ''}
                    onChange={(e) => handleZipChange(e.target.value)}
                    placeholder={activePlaceholderDemo.zipCode}
                    maxLength={5}
                    className={`w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-white ${
                      zipError
                        ? 'border-red-500 ring-1 ring-red-500/40'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                </div>
              </div>

              {zipError && (
                <div className="p-2.5 rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{zipError}</span>
                </div>
              )}

              {/* Helpful NYC Demo Coordinates Callout for Live 200m Radar Simulation */}
              <div className="p-3.5 rounded-xl border border-teal-500/25 bg-teal-50/60 dark:bg-[#0B1726] space-y-2.5">
                <div className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  <Sparkles className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'لتجربة محاكاة رادار السلامة (200 متر) مباشرةً على الصفحة الرئيسية، جرّب إدخال: 37-18 Junction Blvd, Corona (كوينز 11368) لرصد "سلك كهربائي يُصدر شراراً" على بُعد ~142م، أو 880 Grand Concourse, Bronx (10451).'
                      : 'Want to test the live 200m Safety Radar? Try saving "37-18 Junction Blvd, Corona" (Queens, ZIP 11368) to detect a live "Sparking utility wire" ~142m away, or "880 Grand Concourse, Bronx" (ZIP 10451).'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {NYC_DEMO_LOCATIONS.map((demo, idx) => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => handleFillDemoLocation(idx)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-teal-500/35 bg-white dark:bg-[#0F172A] text-[11px] font-semibold text-[#0F172A] dark:text-teal-200 hover:border-[#10B981] hover:text-[#059669] dark:hover:text-[#10B981] transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-[#10B981]" />
                      <span>{isAr ? demo.labelAr : demo.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Privacy-First Live GPS Toggle */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090D16] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-200 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>
                      {isAr
                        ? 'خصوصية أولاً: يعود تلقائياً لعنوان منزلك عند رفض GPS.'
                        : 'Privacy-First: Gracefully falls back to your Saved Home Address if GPS is denied.'}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleToggleProfileGps()}
                  disabled={gpsLoading}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
                    citizenLocation.gpsEnabled
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-[#0F172A] dark:bg-[#1E293B] hover:bg-slate-800 text-white border border-slate-700'
                  }`}
                >
                  {gpsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5 text-[#38BDF8]" />
                  )}
                  <span>
                    {citizenLocation.gpsEnabled
                      ? isAr
                        ? 'إيقاف رادار GPS الحي'
                        : 'Disable Live GPS Radar'
                      : isAr
                      ? 'تفعيل رادار السلامة عبر GPS الحي'
                      : 'Enable Live GPS Safety Radar'}
                  </span>
                </button>
              </div>

              {gpsStatusNote && (
                <div className="text-[11px] text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/60 rounded-lg px-3 py-2">
                  {gpsStatusNote}
                </div>
              )}
            </div>

            {/* Save Profile Primary Action Bar */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                style={{ backgroundColor: 'var(--cp-accent)' }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white hover:opacity-95 shadow-md transition-opacity cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{t.profileSaveBtn}</span>
              </button>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'يُحفظ في متصفحك ويُحدّث الشريط العلوي والرادار فوراً'
                  : 'Persisted locally · updates Navbar & Safety Radar instantly'}
              </span>
            </div>
          </div>
        </div>
      </form>
      )}
    </div>
  );
};
