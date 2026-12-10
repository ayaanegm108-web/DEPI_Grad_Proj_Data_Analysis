import React, { useEffect } from 'react';
import {
  BarChart3,
  Bookmark,
  ChevronRight,
  Compass,
  Database,
  FileText,
  Filter,
  Home,
  Inbox,
  Map as MapIcon,
  Radio,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import { AppRole, Language, PageId, UserProfile } from '../types';
import {
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  TRANSLATIONS,
} from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { useCityData } from '../context/CityDataContext';
import { CitizenAvatar } from './CitizenAvatar';
import { ProfilePageTab } from '../pages/AccountCopilotPage';

export type ProfileModalTab = 'overview' | 'activity';

interface WorkspaceSidebarProps {
  open: boolean;
  activeRole: AppRole;
  activePage: PageId;
  language: Language;
  profile: UserProfile;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onOpenProfile: (tab?: ProfilePageTab) => void;
  onOpenSettings: () => void;
  onOpenDispatchInbox: () => void;
}

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  open,
  activeRole,
  activePage,
  language,
  profile,
  onClose,
  onNavigate,
  onOpenProfile,
  onOpenSettings,
  onOpenDispatchInbox,
}) => {
  const t = TRANSLATIONS[language];
  const ui = getUiStrings(language);
  const shell = getWorkspaceShellStrings(language);
  const isRtl = isRtlLanguage(language);

  const {
    user: firebaseUser,
    savedReports,
    bookmarkedTickets,
    filterPresets,
  } = useFirebase();

  const {
    tickets,
    unreadDispatchCount,
    setFocusedHazardTicketId,
  } = useCityData();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const isOfficial = activeRole === 'official';
  const isResearcher = activeRole === 'researcher';

  // Focused, role-specific navigation
  const navItems: Array<{
    id: PageId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = isOfficial
    ? [
        { id: 'official_overview', label: ui.officialNav.explorer, icon: MapIcon },
        { id: 'analytics', label: ui.officialNav.analytics, icon: BarChart3 },
        { id: 'official_dispatch', label: ui.officialNav.dispatch, icon: Radio },
        {
          id: 'official_settings',
          label: ui.officialNav.account,
          icon: SlidersHorizontal,
        },
      ]
    : isResearcher
    ? [
        { id: 'researcher_trends', label: ui.researcherNav.trends, icon: TrendingUp },
        { id: 'researcher_schema', label: ui.researcherNav.schema, icon: Database },
        { id: 'analytics', label: ui.researcherNav.analytics, icon: BarChart3 },
      ]
    : [
        { id: 'home', label: t.navHome, icon: Home },
        { id: 'explorer', label: t.navExplorer, icon: Compass },
        { id: 'citizen', label: t.navCitizen, icon: ShieldAlert },
        { id: 'analytics', label: t.navAnalytics, icon: BarChart3 },
      ];

  const activeRoleTitle =
    activeRole === 'citizen'
      ? shell.roleCitizenTitle
      : activeRole === 'official'
      ? shell.roleOfficialTitle
      : shell.roleResearcherTitle;

  const activeRoleShort =
    activeRole === 'citizen'
      ? t.roleCitizen
      : activeRole === 'official'
      ? t.roleOfficial
      : t.roleResearcher;

  const officialPresets = filterPresets.filter((p) => p.scope === 'official_dispatch');
  const researcherPresets = filterPresets.filter((p) => p.scope === 'researcher_trends');

  const displayName =
    firebaseUser?.displayName ||
    profile.fullName ||
    (firebaseUser ? firebaseUser.email?.split('@')[0] : null) ||
    shell.guestExplorerName;

  const displaySubtitle =
    profile.email || firebaseUser?.email || shell.guestExplorerSubtitle;

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    onClose();
  };

  const handleInspectBookmark = (ticketId: string) => {
    setFocusedHazardTicketId(ticketId);
    onNavigate(isOfficial ? 'official_overview' : 'explorer');
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop Scrim */}
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Slide-In Navigation Drawer (Closed by Default; LTR Left / RTL Right) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={shell.sidebarNavigationLabel}
        className={`absolute inset-y-0 start-0 w-[min(300px,88vw)] flex flex-col bg-[#F8FAFC] dark:bg-[#0C1220] text-[#0F172A] dark:text-[#F1F5F9] border-e border-slate-200 dark:border-slate-800 shadow-2xl transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : isRtl ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        {/* Top Drawer Bar (No duplicate logo — shows focused workspace label & Close button) */}
        <div className="h-14 px-4 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/90 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
              {activeRoleTitle}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {shell.sectionNavigation}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={shell.closeSidebarAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Middle Area: Focused Role Navigation + Role-Specific Saved Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <nav aria-label={shell.sidebarNavigationLabel} className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-start transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-[#172136] text-[#0F172A] dark:text-white font-semibold border border-slate-200 dark:border-slate-700/80 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-[#0F172A] dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-[#059669] dark:text-[#10B981]'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate flex-1">{item.label}</span>
                </button>
              );
            })}

            {isOfficial && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDispatchInbox();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-start text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer border border-transparent"
              >
                <Inbox className="w-4 h-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                <span className="truncate flex-1">{shell.dispatchInboxLabel}</span>
                {unreadDispatchCount > 0 && (
                  <span className="font-mono-tabular text-xs font-semibold text-red-600 dark:text-red-400 shrink-0">
                    {unreadDispatchCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-start text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer border border-transparent"
            >
              <Settings className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span className="truncate flex-1">{shell.settingsBtnLabel}</span>
            </button>
          </nav>

          {/* Pinned / Saved Firestore Items for Active Role */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-slate-800/90 space-y-2">
            <div className="px-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {shell.sectionPinnedSaved}
              </span>
              {firebaseUser && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile('activity');
                  }}
                  className="text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  {shell.goToSectionBtn}
                </button>
              )}
            </div>

            {!firebaseUser ? (
              <p className="px-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {shell.pinnedGuestPrompt}
              </p>
            ) : (
              <div className="space-y-1">
                {activeRole === 'citizen' && (
                  <>
                    {savedReports.length === 0 ? (
                      <p className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                        {shell.noPinnedItemsYet}
                      </p>
                    ) : (
                      savedReports.slice(0, 4).map((rep) => {
                        const liveMatch = tickets.find((tk) => tk.id === rep.ticketId);
                        const liveStatus = liveMatch?.status ?? rep.status;
                        return (
                          <button
                            key={rep.id}
                            type="button"
                            onClick={() => handleNavClick('citizen')}
                            className="w-full text-start px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-start gap-2.5"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981] shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium text-[#0F172A] dark:text-slate-100 truncate">
                                {rep.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                                {rep.ticketId} · {liveStatus}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </>
                )}

                {activeRole === 'official' && (
                  <>
                    {bookmarkedTickets.length === 0 && officialPresets.length === 0 ? (
                      <p className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                        {shell.noPinnedItemsYet}
                      </p>
                    ) : (
                      <>
                        {bookmarkedTickets.slice(0, 3).map((bm) => (
                          <button
                            key={bm.id}
                            type="button"
                            onClick={() => handleInspectBookmark(bm.ticketId)}
                            className="w-full text-start px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-start gap-2.5"
                          >
                            <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium text-[#0F172A] dark:text-slate-100 truncate">
                                {bm.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                                {bm.priorityLevel} · {bm.agency}
                              </div>
                            </div>
                          </button>
                        ))}
                        {officialPresets.slice(0, 2).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleNavClick('official_dispatch')}
                            className="w-full text-start px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-center gap-2.5"
                          >
                            <Filter className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                            <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
                              {preset.name}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </>
                )}

                {activeRole === 'researcher' && (
                  <>
                    {researcherPresets.length === 0 && bookmarkedTickets.length === 0 ? (
                      <p className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                        {shell.noPinnedItemsYet}
                      </p>
                    ) : (
                      <>
                        {researcherPresets.slice(0, 3).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleNavClick('researcher_trends')}
                            className="w-full text-start px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-center gap-2.5"
                          >
                            <Filter className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                            <span className="text-xs font-medium text-[#0F172A] dark:text-slate-100 truncate">
                              {preset.name}
                            </span>
                          </button>
                        ))}
                        {bookmarkedTickets.slice(0, 2).map((bm) => (
                          <button
                            key={bm.id}
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProfile('activity');
                            }}
                            className="w-full text-start px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-center gap-2.5"
                          >
                            <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
                              {bm.title}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile('activity');
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="truncate">{shell.viewAllActivityBtn}</span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 text-slate-400 ${
                      isRtl ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Clean Bottom Profile Entry (Sign out moved cleanly inside Profile page tab) */}
        <div className="mt-auto p-3 border-t border-slate-200 dark:border-slate-800/90 shrink-0 bg-slate-100/70 dark:bg-[#090F1C]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfile('details');
            }}
            aria-label={shell.openProfileAria}
            className={`w-full flex items-center gap-3 p-2.5 rounded-xl border transition-colors text-start cursor-pointer ${
              activePage === 'account'
                ? 'bg-white dark:bg-[#172136] border-emerald-500/40 shadow-xs'
                : 'border-transparent hover:bg-white dark:hover:bg-[#141E33] hover:border-slate-200 dark:hover:border-slate-700/80'
            }`}
          >
            <CitizenAvatar
              avatar={profile.avatar}
              avatarDataUrl={profile.avatarDataUrl}
              avatarPresetId={profile.avatarPresetId}
              fullName={displayName}
              size="sm"
              className="!w-9 !h-9 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                {displayName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeRoleShort} · {displaySubtitle}
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-slate-400 shrink-0 ${
                isRtl ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </aside>
    </div>
  );
};
