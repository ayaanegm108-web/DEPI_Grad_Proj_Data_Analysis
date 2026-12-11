import React, { useState } from 'react';
import { Bell, Menu, Settings } from 'lucide-react';
import { AppRole, PageId, ThemeSettings, UserProfile } from '../types';
import {
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  TRANSLATIONS,
} from '../i18n';
import { getCitizenHomeStrings } from '../i18nCitizenHome';
import { useCityData } from '../context/CityDataContext';
import { useFirebase } from '../context/FirebaseContext';
import { CityPulseLogo } from './CityPulseLogo';
import { CitizenAvatar } from './CitizenAvatar';
import { SafetyRadarNotificationPopover } from './SafetyRadarNotificationPopover';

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
  const cs = getCitizenHomeStrings(theme.language);
  const isAr = isRtlLanguage(theme.language);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const {
    unreadNotificationCount,
    activeProximityHazard,
    setFocusedHazardTicketId,
  } = useCityData();
  const { user: firebaseUser } = useFirebase();

  const isOfficial = activeRole === 'official';
  const isResearcher = activeRole === 'researcher';

  // Active role's main section tabs (clean, single-row, separate per role)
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
  const alertBadgeCount =
    unreadNotificationCount + (activeProximityHazard ? 1 : 0);

  return (
    <div className="sticky top-0 z-20 bg-[#F8FAFC]/95 dark:bg-[#061324]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
      {/* Ultra-Clean Single-Row 3-Zone Top Header (Zero Secondary Sub-Banner Strip) */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Navigation Drawer Toggle + Single CITY PULSE Brand Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(false);
              onToggleSidebar();
            }}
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

        {/* Zone 3: Settings Gear + Notification Bell (200m Safety Radar) + Profile Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(false);
              onOpenSettings();
            }}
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
            data-radar-bell-trigger="true"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label={cs.notifBellAria}
            aria-expanded={notificationsOpen}
            title={cs.notifDrawerTitle}
            className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer shrink-0 ${
              notificationsOpen
                ? 'bg-[#0FAB7D]/15 text-[#059669] dark:text-[#0FAB7D]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <Bell className="w-[18px] h-[18px]" />
            {alertBadgeCount > 0 && (
              <span className="absolute top-1 end-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0FAB7D] text-[#031410] text-[10px] font-mono-tabular font-bold leading-4 text-center">
                {alertBadgeCount > 9 ? '9+' : alertBadgeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(false);
              onOpenProfile();
            }}
            aria-label={shell.openProfileAria}
            aria-current={isProfileActive ? 'page' : undefined}
            title={`${avatarDisplayName} · ${shell.profileModalTitle}`}
            className={`inline-flex items-center justify-center rounded-full p-0.5 transition-all cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              isProfileActive
                ? 'ring-2 ring-[#10B981] ring-offset-2 ring-offset-[#F8FAFC] dark:ring-offset-[#061324]'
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

      {/* 200m Proximity Safety Radar & Hazard Alerts Popover */}
      <SafetyRadarNotificationPopover
        open={notificationsOpen}
        language={theme.language}
        onClose={() => setNotificationsOpen(false)}
        onViewHazardOnMap={(hazardTicket) => {
          setFocusedHazardTicketId(hazardTicket.id);
          onNavigate(isOfficial ? 'official_overview' : 'explorer');
        }}
      />
    </div>
  );
};
