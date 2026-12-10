import React from 'react';
import { Menu, Settings } from 'lucide-react';
import { AppRole, PageId, ThemeSettings, UserProfile } from '../types';
import {
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  TRANSLATIONS,
} from '../i18n';
import { useCityData } from '../context/CityDataContext';
import { useFirebase } from '../context/FirebaseContext';
import { CITIZEN_2026_CORE } from '../data/citizen2026Baseline';
import { OFFICIAL_2026_CORE } from '../data/official2026Baseline';
import { CityPulseLogo } from './CityPulseLogo';
import { CitizenAvatar } from './CitizenAvatar';

interface TopNavProps {
  activePage: PageId;
  activeRole: AppRole;
  profile: UserProfile;
  onNavigate: (page: PageId) => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  onOpenSettings: () => void;
  settingsOpen: boolean;
  onOpenProfile: () => void;
  theme: ThemeSettings;
}

export const TopNav: React.FC<TopNavProps> = ({
  activePage,
  activeRole,
  profile,
  onNavigate,
  onToggleSidebar,
  sidebarOpen,
  onOpenSettings,
  settingsOpen,
  onOpenProfile,
  theme,
}) => {
  const t = TRANSLATIONS[theme.language];
  const ui = getUiStrings(theme.language);
  const shell = getWorkspaceShellStrings(theme.language);
  const isAr = isRtlLanguage(theme.language);

  const { metrics, statsOverride } = useCityData();
  const { user: firebaseUser } = useFirebase();

  const isCitizen = activeRole === 'citizen';
  const isOfficial = activeRole === 'official';
  const isResearcher = activeRole === 'researcher';

  const officialTotalRecords =
    (typeof statsOverride?.totalRequests === 'number' &&
    statsOverride.totalRequests > 0
      ? Math.round(statsOverride.totalRequests)
      : OFFICIAL_2026_CORE.totalRequests) + metrics.newlySubmittedCount;

  // Active role's main section tabs (clean, separate per role)
  const navItems: Array<{ id: PageId; label: string }> = isOfficial
    ? [
        { id: 'official_overview', label: ui.officialNav.explorer },
        { id: 'analytics', label: ui.officialNav.analytics },
        { id: 'official_dispatch', label: ui.officialNav.dispatch },
        { id: 'official_settings', label: ui.officialNav.account },
      ]
    : isResearcher
    ? [
        { id: 'researcher_trends', label: ui.researcherNav.trends },
        { id: 'researcher_schema', label: ui.researcherNav.schema },
        { id: 'analytics', label: ui.researcherNav.analytics },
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

  const avatarDisplayName =
    firebaseUser?.displayName || profile.fullName || shell.guestExplorerName;
  const isProfileActive = activePage === 'account';

  return (
    <div className="sticky top-0 z-20 bg-[#F8FAFC]/95 dark:bg-[#090D16]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
      {/* Ultra-Clean 3-Zone Top Header: [Drawer Toggle + Brand] — [Active Role Tabs] — [Compact Gear + Profile Avatar] */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Navigation Drawer Toggle + Single CITY PULSE Brand Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={shell.openSidebarAria}
            aria-expanded={sidebarOpen}
            title={shell.openSidebarAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate(defaultHomeForRole)}
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500"
          >
            <span>{t.brandName}</span>
            <CityPulseLogo className="h-7 w-auto shrink-0" />
          </button>
        </div>

        {/* Zone 2: Active Role Main Section Tabs (Single-Line Clean Typography) */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary'}
          className="hidden lg:flex items-center justify-center gap-6 min-w-0 text-[13px] font-medium text-slate-600 dark:text-slate-300"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500 ${
                  isActive
                    ? 'text-[#0F172A] dark:text-white font-semibold'
                    : 'hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px]"
                    style={{ backgroundColor: 'var(--cp-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Gemini-Style Compact Gear Icon + Clickable Profile Avatar (Consistent Across All 3 Roles) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={shell.openSettingsAria}
            aria-expanded={settingsOpen}
            title={shell.settingsBtnLabel}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer shrink-0 ${
              settingsOpen
                ? 'bg-emerald-500/15 text-[#059669] dark:text-[#10B981]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={shell.openProfileAria}
            aria-current={isProfileActive ? 'page' : undefined}
            title={`${avatarDisplayName} · ${shell.profileModalTitle}`}
            className={`inline-flex items-center justify-center rounded-full p-0.5 transition-all cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              isProfileActive
                ? 'ring-2 ring-[#10B981] ring-offset-2 ring-offset-[#F8FAFC] dark:ring-offset-[#090D16]'
                : 'hover:ring-2 hover:ring-slate-300 dark:hover:ring-slate-600'
            }`}
          >
            <CitizenAvatar
              avatar={profile.avatar}
              avatarDataUrl={profile.avatarDataUrl}
              avatarPresetId={profile.avatarPresetId}
              fullName={avatarDisplayName}
              size="sm"
              className="!w-8 !h-8"
            />
          </button>
        </div>
      </header>

      {/* Quiet Single-Line 2026 Dataset Baseline Strip (Desktop / Tablet only) */}
      <div className="hidden sm:block bg-slate-100/75 dark:bg-[#0C1220] border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8 py-1.5 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="min-w-0 truncate font-mono-tabular">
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
          </div>
          <span className="shrink-0 text-[11px] font-mono-tabular text-emerald-700 dark:text-[#10B981]">
            {isCitizen || isOfficial
              ? ui.liveSync2026
              : metrics.newlySubmittedCount > 0
              ? `+${metrics.newlySubmittedCount} ${ui.live}`
              : ui.liveSync2026}
          </span>
        </div>
      </div>
    </div>
  );
};
