import React, { useEffect, useRef, useState } from 'react';
import {
  Languages,
  Menu,
  Moon,
  Palette,
  Sun,
  X,
  Check,
  ChevronDown,
  Shield,
  Building2,
  Database,
  UserCog,
  Inbox,
  Bell,
  Volume2,
  VolumeX,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  CheckCheck,
  LogIn,
  LogOut,
  Loader2,
  CloudCheck,
} from 'lucide-react';
import {
  AccentTheme,
  AppRole,
  FontPreset,
  FontScale,
  PageId,
  ThemeSettings,
  UserProfile,
} from '../types';
import {
  getFirebaseAuthStrings,
  getUiStrings,
  isRtlLanguage,
  NYC_LANGUAGES,
  TRANSLATIONS,
} from '../i18n';
import { useCityData } from '../context/CityDataContext';
import { useFirebase } from '../context/FirebaseContext';
import { CORONA_SPARKING_WIRE_HAZARD } from '../data/civicFeaturesData';
import { CITIZEN_2026_CORE } from '../data/citizen2026Baseline';
import { OFFICIAL_2026_CORE } from '../data/official2026Baseline';
import { CityPulseLogo } from './CityPulseLogo';
import { LiveAgencyDispatchInbox } from './LiveAgencyDispatchInbox';
import { CitizenAvatar } from './CitizenAvatar';

interface TopNavProps {
  activePage: PageId;
  activeRole: AppRole;
  profile: UserProfile;
  onChangeRole: (role: AppRole) => void;
  onNavigate: (page: PageId) => void;
  theme: ThemeSettings;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
}

const ACCENT_OPTIONS: Array<{
  id: AccentTheme;
  label: string;
  labelAr: string;
  swatch: string;
}> = [
  { id: 'emerald', label: 'Pulse Emerald', labelAr: 'زمردي حيوي', swatch: '#10B981' },
  { id: 'cobalt', label: 'Civic Cobalt', labelAr: 'أزرق مدني', swatch: '#1D4ED8' },
  { id: 'teal', label: 'Municipal Teal', labelAr: 'فيروزي بلدي', swatch: '#0F766E' },
  { id: 'amber', label: 'Transit Amber', labelAr: 'كهرماني مروري', swatch: '#B45309' },
  { id: 'crimson', label: 'FDNY Crimson', labelAr: 'قرمزي للطوارئ', swatch: '#B91C1C' },
];

const FONT_PRESETS: Array<{
  id: FontPreset;
  label: string;
  labelAr: string;
  detail: string;
  detailAr: string;
}> = [
  {
    id: 'institutional',
    label: 'Institutional Sans',
    labelAr: 'خط مؤسسي قياسي',
    detail: 'Plus Jakarta Sans + Public Sans',
    detailAr: 'خط واضح ومريح للتقارير الرسمية',
  },
  {
    id: 'modern',
    label: 'Civic Geometric',
    labelAr: 'خط هندسي حديث',
    detail: 'Manrope + DM Sans',
    detailAr: 'خط عصري للوحات التحكم التفاعلية',
  },
  {
    id: 'editorial',
    label: 'Archival Editorial',
    labelAr: 'خط تحريري أرشيفي',
    detail: 'Outfit + Source Serif 4',
    detailAr: 'خط كلاسيكي للقراءة المطوّلة والأبحاث',
  },
];

const FONT_SCALES: Array<{ id: FontScale; label: string }> = [
  { id: 'standard', label: '100%' },
  { id: 'comfortable', label: '106%' },
  { id: 'large', label: '112%' },
];

const ROLE_OPTIONS: Array<{
  id: AppRole;
  label: string;
  labelAr: string;
  short: string;
  shortAr: string;
  summary: string;
  summaryAr: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'citizen',
    label: 'Citizen / NYC Resident',
    labelAr: 'مواطن / مقيم في نيويورك',
    short: 'Citizen',
    shortAr: 'مواطن',
    summary: '311 Reporting · 12-Level 3D Safety Academy · 200m Safety Radar',
    summaryAr: 'بلاغات 311 · أكاديمية السلامة ثلاثية الأبعاد · رادار 200 متر',
    icon: Shield,
  },
  {
    id: 'official',
    label: 'Government Official / Mayor',
    labelAr: 'مسؤول حكومي / صانع قرار',
    short: 'Gov. Official',
    shortAr: 'مسؤول حكومي',
    summary: 'Executive Overview · Power BI Hub · Live Dispatch · AI Settings',
    summaryAr: 'الرئيسية والمؤشرات · Power BI · البلاغات الحية · إعدادات الجهة',
    icon: Building2,
  },
  {
    id: 'researcher',
    label: 'Data Researcher / Analyst',
    labelAr: 'باحث ومحلل بيانات',
    short: 'Researcher',
    shortAr: 'باحث بيانات',
    summary: 'Data Trends & Heatmaps · Star Schema Lab (3.60M) · Open Data',
    summaryAr: 'مستكشف البيانات والأنماط · مختبر مخطط النجمة (3.60M) · البيانات المفتوحة',
    icon: Database,
  },
];

export const TopNav: React.FC<TopNavProps> = ({
  activePage,
  activeRole,
  profile,
  onChangeRole,
  onNavigate,
  theme,
  onUpdateTheme,
}) => {
  const t = TRANSLATIONS[theme.language];
  const ui = getUiStrings(theme.language);
  const authStrings = getFirebaseAuthStrings(theme.language);
  const isAr = isRtlLanguage(theme.language);
  const {
    user: firebaseUser,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebase();
  const {
    metrics,
    statsOverride,
    unreadDispatchCount,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    soundMuted,
    toggleSoundMuted,
    setFocusedHazardTicketId,
  } = useCityData();
  const isCitizen = activeRole === 'citizen';
  const isOfficial = activeRole === 'official';
  const isResearcher = activeRole === 'researcher';
  const officialTotalRecords =
    (typeof statsOverride?.totalRequests === 'number' &&
    statsOverride.totalRequests > 0
      ? Math.round(statsOverride.totalRequests)
      : OFFICIAL_2026_CORE.totalRequests) + metrics.newlySubmittedCount;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifMenuOpen]);

  const safetyAlerts = notifications.filter((n) => n.kind === 'safety_alert');
  const dispatchAlerts = notifications.filter(
    (n) => n.kind === 'dispatch_confirmation'
  );

  // Strict Role-Specific Navigation Architecture (Zero Cross-Role Overlap)
  const navItems: Array<{ id: PageId; label: string }> = isOfficial
    ? [
        {
          id: 'official_overview',
          label: ui.officialNav.explorer,
        },
        {
          id: 'analytics',
          label: ui.officialNav.analytics,
        },
        {
          id: 'official_dispatch',
          label: ui.officialNav.dispatch,
        },
        {
          id: 'official_settings',
          label: ui.officialNav.account,
        },
      ]
    : isResearcher
    ? [
        {
          id: 'researcher_trends',
          label: ui.researcherNav.trends,
        },
        {
          id: 'researcher_schema',
          label: ui.researcherNav.schema,
        },
        {
          id: 'analytics',
          label: ui.researcherNav.analytics,
        },
      ]
    : [
        { id: 'home', label: t.navHome },
        { id: 'explorer', label: t.navExplorer },
        { id: 'citizen', label: t.navCitizen },
        { id: 'analytics', label: t.navAnalytics },
      ];

  const defaultHomeForRole: PageId = isOfficial
    ? 'official_overview'
    : isResearcher
    ? 'researcher_trends'
    : 'home';

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.id === activeRole) ?? ROLE_OPTIONS[1];

  const activeRoleShort =
    activeRole === 'citizen'
      ? t.roleCitizen
      : activeRole === 'researcher'
      ? t.roleResearcher
      : t.roleOfficial;

  const activeLanguageOption =
    NYC_LANGUAGES.find((l) => l.code === theme.language) ?? NYC_LANGUAGES[1];

  const handleSelectPage = (id: PageId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
    setRoleMenuOpen(false);
    setLangMenuOpen(false);
    setNotifMenuOpen(false);
  };

  const handleJumpToTicketOnMap = (ticketId: string) => {
    setFocusedHazardTicketId(ticketId);
    setNotifMenuOpen(false);
    handleSelectPage(isOfficial ? 'official_overview' : 'explorer');
  };

  return (
    <div className="sticky top-0 z-30 bg-[#F8FAFC] dark:bg-[#090D16] border-b border-slate-200 dark:border-slate-800/90">
      {/* Strict 3-Zone Top Bar */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between gap-3 xl:gap-5">
        {/* Zone 1: Brand Title + Skyline Pulse Logo */}
        <button
          type="button"
          onClick={() => handleSelectPage(defaultHomeForRole)}
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500"
        >
          <span>{t.brandName}</span>
          <CityPulseLogo className="h-8 sm:h-9 w-auto shrink-0" />
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary'}
          className="hidden lg:flex items-center justify-center gap-4 xl:gap-6 min-w-0 text-[13px] xl:text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500 ${
                  isActive
                    ? 'text-[#0F172A] dark:text-white font-semibold'
                    : 'hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-[2px]"
                    style={{ backgroundColor: 'var(--cp-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Government Dispatch Inbox (Official only) + Switch Role / Account Trigger + Mobile Menu */}
        <div className="relative flex items-center gap-2 shrink-0">
          {isOfficial && (
            <button
              type="button"
              onClick={() => {
                setInboxOpen(true);
                setRoleMenuOpen(false);
                setCustomizerOpen(false);
                setLangMenuOpen(false);
                setNotifMenuOpen(false);
              }}
              className="relative inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-[#38BDF8]/40 bg-sky-50 dark:bg-[#0F1F35] text-[#0369A1] dark:text-[#38BDF8] hover:bg-sky-100 dark:hover:bg-[#152B49] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Inbox className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.inboxBtnLabel}</span>
              {unreadDispatchCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold font-mono-tabular shadow-sm">
                  {unreadDispatchCount}
                </span>
              )}
            </button>
          )}

          {/* Notification Center Bell Icon (Citizen Safety Radar & Official Dispatches — hidden for Researcher) */}
          {!isResearcher && (
          <div ref={notifContainerRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifMenuOpen((prev) => !prev);
                setRoleMenuOpen(false);
                setCustomizerOpen(false);
                setLangMenuOpen(false);
              }}
              aria-expanded={notifMenuOpen}
              aria-label={t.notifTitle}
              title={t.notifTitle}
              className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border transition-all shrink-0 cursor-pointer ${
                notifMenuOpen
                  ? 'border-[#38BDF8] bg-sky-50 dark:bg-[#0F1F35] text-[#0284C7] dark:text-[#38BDF8] ring-2 ring-[#38BDF8]/25'
                  : safetyAlerts.length > 0 && unreadNotificationCount > 0
                  ? 'border-red-400/70 dark:border-red-500/60 bg-red-50/70 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100/80 dark:hover:bg-red-950/60'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/80'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -end-1 flex items-center justify-center">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping" />
                  <span className="relative inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold font-mono-tabular shadow-sm ring-2 ring-[#F8FAFC] dark:ring-[#090D16] animate-pulse">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                </span>
              )}
            </button>

            {notifMenuOpen && (
              <div
                className="absolute top-full end-0 mt-2.5 w-[330px] sm:w-[390px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200/85 dark:border-slate-700/80 bg-white/95 dark:bg-[#0B1222]/95 backdrop-blur-xl shadow-2xl shadow-slate-900/20 dark:shadow-black/60 z-50 overflow-hidden"
              >
                {/* Dropdown Header */}
                <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800/90 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#0F172A]/75">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] shrink-0">
                      <Bell className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                        <span className="truncate">{t.notifTitle}</span>
                        {unreadNotificationCount > 0 && (
                          <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 text-[10px] font-bold font-mono-tabular">
                            {unreadNotificationCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={toggleSoundMuted}
                      title={soundMuted ? t.notifUnmuteSound : t.notifMuteSound}
                      aria-label={soundMuted ? t.notifUnmuteSound : t.notifMuteSound}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                        soundMuted
                          ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-[#059669] dark:text-[#10B981]'
                      }`}
                    >
                      {soundMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {soundMuted ? t.notifSoundMuted : t.notifSoundOn}
                      </span>
                    </button>

                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:bg-sky-500/10 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>{t.notifMarkAllRead}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Dropdown Body */}
                <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-200/75 dark:divide-slate-800/80">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      {t.notifEmpty}
                    </div>
                  ) : (
                    <>
                      {/* Active 200m Proximity Safety Alerts */}
                      {safetyAlerts.length > 0 && (
                        <div className="p-3 space-y-2 bg-red-50/45 dark:bg-red-950/20">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400 flex items-center gap-1.5 px-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{t.notifSafetySection}</span>
                          </div>
                          {safetyAlerts.map((item) => {
                            const localizedTitle =
                              item.ticketId === CORONA_SPARKING_WIRE_HAZARD.id && isAr
                                ? 'سلك كهربائي يُصدر شراراً'
                                : item.title;
                            return (
                              <div
                                key={item.id}
                                className="rounded-lg border border-red-300/75 dark:border-red-500/45 bg-white/90 dark:bg-red-950/50 p-3 space-y-2 shadow-sm"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-red-900 dark:text-red-100 leading-snug">
                                      ⚠️ {localizedTitle}
                                      {typeof item.distanceM === 'number'
                                        ? isAr
                                          ? ` — ${item.distanceM} ${t.notifAwaySuffix}`
                                          : ` — ${item.distanceM}${t.notifAwaySuffix.startsWith('m') ? '' : ' '}${t.notifAwaySuffix}`
                                        : ''}
                                    </div>
                                    <div className="text-[11px] text-red-800/80 dark:text-red-200/80 mt-0.5 truncate">
                                      {item.subtitle}
                                    </div>
                                  </div>
                                  {!item.read && (
                                    <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 mt-1 animate-pulse" />
                                  )}
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10px] font-mono-tabular text-red-700/80 dark:text-red-300/80">
                                    {item.ticketId} · {item.timestamp}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToTicketOnMap(item.ticketId)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                                  >
                                    <MapPin className="w-3 h-3" />
                                    <span>{t.radarViewOnMap}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Recent Report Dispatch Confirmations */}
                      {dispatchAlerts.length > 0 && (
                        <div className="p-3 space-y-1.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1 pb-0.5">
                            <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
                            <span>{t.notifDispatchSection}</span>
                          </div>
                          {dispatchAlerts.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleJumpToTicketOnMap(item.ticketId)}
                              className={`w-full text-start rounded-lg px-3 py-2.5 border transition-colors cursor-pointer flex items-start gap-2.5 ${
                                item.read
                                  ? 'border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                                  : 'border-emerald-500/25 bg-emerald-50/55 dark:bg-emerald-950/25 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              }`}
                            >
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-500/15 text-[#059669] dark:text-[#10B981] shrink-0 mt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 leading-snug">
                                    ✅ #{item.ticketId} {t.notifDispatchedToPrefix}{' '}
                                    <span className="text-[#059669] dark:text-[#10B981]">
                                      {item.agency || 'NYC 311'}
                                    </span>
                                  </p>
                                  {!item.read && (
                                    <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0 mt-1" />
                                  )}
                                </div>
                                {typeof item.confirmations === 'number' &&
                                  item.confirmations > 1 && (
                                    <div className="mt-1">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/15 border border-teal-500/35 text-[10px] font-bold text-teal-800 dark:text-teal-300 font-mono-tabular">
                                        {isAr
                                          ? `مؤكد من ${item.confirmations} مواطنين`
                                          : `Confirmed by ${item.confirmations} citizens`}
                                      </span>
                                    </div>
                                  )}
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {item.subtitle}
                                </p>
                                <div className="flex items-center justify-between gap-2 mt-1 text-[10px] font-mono-tabular text-slate-400 dark:text-slate-500">
                                  <span>{item.dispatchCode || item.ticketId}</span>
                                  <span>{item.timestamp}</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Sleek Citizen User Profile Pill (Avatar + Name) -> Citizen role only */}
          {isCitizen && (
            <button
              type="button"
              onClick={() => handleSelectPage('account')}
              title={t.profileEditTooltip}
              aria-label={`${profile.fullName || t.navAccount} — ${t.profileEditTooltip}`}
              className={`inline-flex items-center gap-2 ps-1.5 pe-3 py-1 rounded-full border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'account'
                  ? 'border-[#10B981] bg-emerald-50 dark:bg-emerald-950/40 text-[#0F172A] dark:text-white shadow-sm ring-1 ring-[#10B981]/30'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/80'
              }`}
            >
              <CitizenAvatar
                avatar={firebaseUser?.photoURL || profile.avatar}
                avatarDataUrl={firebaseUser?.photoURL ? undefined : profile.avatarDataUrl}
                avatarPresetId={firebaseUser?.photoURL ? undefined : profile.avatarPresetId}
                fullName={firebaseUser?.displayName || profile.fullName}
                size="sm"
              />
              <span className="hidden sm:inline text-xs font-semibold max-w-[120px] truncate">
                {firebaseUser?.displayName || profile.fullName || t.roleCitizen}
              </span>
            </button>
          )}

          {/* Optional Google Sign-In / Signed-In Account Chip (Non-blocking Guest Access) */}
          {firebaseUser ? (
            <div className="hidden md:inline-flex items-center gap-1.5 ps-1.5 pe-2 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-[#0F172A] dark:text-white shrink-0">
              {firebaseUser.photoURL ? (
                <img
                  src={firebaseUser.photoURL}
                  alt={firebaseUser.displayName || 'Google account'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover border border-emerald-500/40 shrink-0"
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {(firebaseUser.displayName || firebaseUser.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-[11px] font-semibold max-w-[96px] truncate">
                {firebaseUser.displayName?.split(' ')[0] || firebaseUser.email}
              </span>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                title={authStrings.signOutBtn}
                aria-label={authStrings.signOutBtn}
                className="p-1 rounded hover:bg-emerald-500/20 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <LogOut className="w-3 h-3" />
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-slate-100 hover:border-emerald-500/60 hover:bg-emerald-50/50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10B981]" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-[#10B981]" />
              )}
              <span>
                {authBusy ? authStrings.signingInBtn : authStrings.signInGoogleBtn}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRoleMenuOpen((prev) => !prev);
              setCustomizerOpen(false);
              setLangMenuOpen(false);
              setNotifMenuOpen(false);
            }}
            aria-expanded={roleMenuOpen}
            aria-label={`${activeRoleShort} — ${t.switchRoleAccount}`}
            title={t.switchRoleAccount}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-[#0F172A] text-white dark:bg-[#111827] dark:text-white hover:bg-slate-800 dark:hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer max-w-[200px]"
          >
            <activeRoleMeta.icon className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span className="hidden xl:inline text-[11px] font-normal text-slate-400">
              {ui.roleLabel}:
            </span>
            <span className="text-[#38BDF8] font-semibold truncate">
              {activeRoleShort}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {roleMenuOpen && (
            <div
              className="absolute top-full end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-xl z-50 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-white">
                    {ui.switchRoleHeader}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ui.roles[activeRole].summary}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleMenuOpen(false)}
                  aria-label={ui.close}
                  className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2 space-y-1">
                {ROLE_OPTIONS.map((roleOpt) => {
                  const Icon = roleOpt.icon;
                  const isCurrent = activeRole === roleOpt.id;
                  const roleCopy = ui.roles[roleOpt.id];
                  return (
                    <button
                      key={roleOpt.id}
                      type="button"
                      onClick={() => {
                        onChangeRole(roleOpt.id);
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full text-start px-3 py-2.5 rounded-md transition-colors cursor-pointer flex items-start gap-3 ${
                        isCurrent
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/70'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isCurrent
                            ? 'text-[#10B981]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                            {roleCopy.label}
                          </span>
                          {isCurrent && (
                            <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {roleCopy.summary}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Google Auth & Cloud Sync Controls inside Role Switcher */}
              <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0B1221] space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                  <span>{authStrings.authAccountSection}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold normal-case ${
                      firebaseUser
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#10B981]'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {firebaseUser && <CloudCheck className="w-3 h-3" />}
                    <span>
                      {firebaseUser
                        ? authStrings.cloudSyncedBadge
                        : authStrings.guestDemoBadge}
                    </span>
                  </span>
                </div>

                {firebaseUser ? (
                  <div className="p-2.5 rounded-lg border border-emerald-500/30 bg-white dark:bg-[#0F1624] space-y-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {firebaseUser.photoURL ? (
                        <img
                          src={firebaseUser.photoURL}
                          alt={firebaseUser.displayName || 'Google user'}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-emerald-500/40 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {(firebaseUser.displayName || firebaseUser.email || 'U')
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                          {firebaseUser.displayName || authStrings.signedInAs}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {firebaseUser.email}
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                      {authStrings.prefsSyncedHint}
                    </p>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => {
                        void signOutUser();
                        setRoleMenuOpen(false);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{authStrings.signOutBtn}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void signInWithGoogle()}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {authBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LogIn className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {authBusy
                          ? authStrings.signingInBtn
                          : authStrings.signInGoogleBtn}
                      </span>
                    </button>
                    {authError && (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 px-1 leading-snug">
                        {authError === 'popup_blocked'
                          ? authStrings.authPopupBlocked
                          : authStrings.authGenericError}
                      </div>
                    )}
                  </div>
                )}

                {!isResearcher && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectPage(isOfficial ? 'official_settings' : 'account')
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <UserCog className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>
                        {isOfficial
                          ? ui.officialNav.account
                          : t.navAccount}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ui.active}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={ui.toggleMenuAria}
            className="lg:hidden p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Workspace Utility Strip: Active Role Summary + Dark Mode + 10 Languages + Theme/Font Customizer */}
      <div className="bg-slate-100/80 dark:bg-[#0D1322] border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0 flex-1 text-slate-600 dark:text-slate-400 font-medium flex items-center gap-2">
            <span className="truncate">
              {isCitizen
                ? `${ui.utilityPrefix} · ${(
                    CITIZEN_2026_CORE.totalRequests + metrics.newlySubmittedCount
                  ).toLocaleString()} (${CITIZEN_2026_CORE.shortTotalLabel}) · ${
                    ui.activeRolePrefix
                  }: ${ui.roles.citizen.label}`
                : isOfficial
                ? `${ui.utilityPrefix} · ${officialTotalRecords.toLocaleString()} (${
                    OFFICIAL_2026_CORE.shortTotalCompact
                  }) · ${ui.activeRolePrefix}: ${ui.roles.official.label}`
                : `${ui.utilityPrefix} · ${metrics.totalRequests.toLocaleString()} (3.60M) · ${
                    ui.activeRolePrefix
                  }: ${ui.roles.researcher.label}`}
            </span>
            {isCitizen || isOfficial ? (
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono-tabular font-semibold text-emerald-700 dark:text-[#10B981] shrink-0">
                {ui.liveSync2026}
              </span>
            ) : (
              metrics.newlySubmittedCount > 0 && (
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono-tabular font-semibold text-emerald-700 dark:text-[#10B981] shrink-0">
                  +{metrics.newlySubmittedCount} {ui.live}
                </span>
              )
            )}
          </div>

          <div className="relative flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateTheme({ darkMode: !theme.darkMode })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme.darkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>{theme.darkMode ? t.lightMode : t.darkMode}</span>
            </button>

            {/* Top 10 NYC Languages Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangMenuOpen((prev) => !prev);
                  setCustomizerOpen(false);
                  setRoleMenuOpen(false);
                  setNotifMenuOpen(false);
                }}
                aria-expanded={langMenuOpen}
                aria-label={
                  isAr ? 'اختر لغة الواجهة' : 'Select NYC community language'
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{activeLanguageOption.nativeName}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {langMenuOpen && (
                <div
                  className="absolute top-full end-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-xl z-50 overflow-hidden"
                >
                  <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {ui.languageMenuTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLangMenuOpen(false)}
                      aria-label={ui.close}
                      className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                    {NYC_LANGUAGES.map((langOpt) => {
                      const isSelected = theme.language === langOpt.code;
                      return (
                        <button
                          key={langOpt.code}
                          type="button"
                          onClick={() => {
                            onUpdateTheme({ language: langOpt.code });
                            setLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-[#10B981] font-semibold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span>{langOpt.nativeName}</span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              {langOpt.englishName}
                            </span>
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Complex Theme & Font Customizer: Hidden for Citizens, preserved for Officials & Researchers */}
            {!isCitizen && (
              <button
                type="button"
                onClick={() => {
                  setCustomizerOpen((prev) => !prev);
                  setRoleMenuOpen(false);
                  setLangMenuOpen(false);
                  setNotifMenuOpen(false);
                }}
                aria-expanded={customizerOpen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{t.customizer}</span>
              </button>
            )}

            {!isCitizen && customizerOpen && (
              <div
                className="absolute top-full end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-lg z-50"
              >
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                  <span className="font-semibold text-sm text-[#0F172A] dark:text-white">
                    {ui.themeMenuTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomizerOpen(false)}
                    className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                    aria-label={ui.close}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                      {ui.accentPalette}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateTheme({ accent: opt.id })}
                          className={`flex items-center justify-between px-2.5 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                            theme.accent === opt.id
                              ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className="w-3 h-3 rounded-sm shrink-0"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            <span className="truncate">
                              {isAr ? opt.labelAr : opt.label}
                            </span>
                          </span>
                          {theme.accent === opt.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                      {ui.typographyPairing}
                    </div>
                    <div className="space-y-1.5">
                      {FONT_PRESETS.map((fp) => (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() => onUpdateTheme({ fontPreset: fp.id })}
                          className={`w-full text-start px-3 py-2 rounded border transition-colors cursor-pointer ${
                            theme.fontPreset === fp.id
                              ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="text-xs font-semibold">
                            {isAr ? fp.labelAr : fp.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {isAr ? fp.detailAr : fp.detail}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                      {ui.readingScale}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                      {FONT_SCALES.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => onUpdateTheme({ fontScale: sc.id })}
                          className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                            theme.fontScale === sc.id
                              ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPage(item.id)}
              className={`block w-full text-start px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer ${
                activePage === item.id
                  ? 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      {/* Government Official Live Agency Dispatch Inbox Drawer */}
      {isOfficial && (
        <LiveAgencyDispatchInbox
          open={inboxOpen}
          onClose={() => setInboxOpen(false)}
          language={theme.language}
        />
      )}
    </div>
  );
};
