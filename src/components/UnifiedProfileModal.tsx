import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Building2,
  Check,
  Database,
  FileText,
  Filter,
  Languages,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AppRole, PageId, ThemeSettings, UserProfile } from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import {
  getFirebaseAuthStrings,
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  NYC_LANGUAGES,
  TRANSLATIONS,
} from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { useCityData } from '../context/CityDataContext';
import { ProfileModalTab } from './WorkspaceSidebar';

interface UnifiedProfileModalProps {
  open: boolean;
  initialTab: ProfileModalTab;
  activeRole: AppRole;
  profile: UserProfile;
  theme: ThemeSettings;
  onClose: () => void;
  onChangeRole: (role: AppRole, targetPage?: PageId) => void;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
  onSaveProfile: (next: UserProfile) => void;
  onNavigate: (page: PageId) => void;
}

const ROLE_CARDS: Array<{
  id: AppRole;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'citizen', icon: Shield },
  { id: 'official', icon: Building2 },
  { id: 'researcher', icon: Database },
];

export const UnifiedProfileModal: React.FC<UnifiedProfileModalProps> = ({
  open,
  initialTab,
  activeRole,
  profile,
  theme,
  onClose,
  onChangeRole,
  onUpdateTheme,
  onSaveProfile,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileModalTab>(initialTab);
  const [fullName, setFullName] = useState(profile.fullName);
  const [agency, setAgency] = useState(profile.agency);
  const [email, setEmail] = useState(profile.email);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const t = TRANSLATIONS[theme.language];
  const ui = getUiStrings(theme.language);
  const authStrings = getFirebaseAuthStrings(theme.language);
  const shell = getWorkspaceShellStrings(theme.language);
  const isRtl = isRtlLanguage(theme.language);

  const {
    user: firebaseUser,
    authBusy,
    authError,
    savedReports,
    bookmarkedTickets,
    filterPresets,
    signInWithGoogle,
    signOutUser,
    deleteSavedReport,
    toggleTicketBookmark,
    deleteFilterPreset,
  } = useFirebase();

  const { tickets, setFocusedHazardTicketId } = useCityData();

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setFullName(firebaseUser?.displayName || profile.fullName);
      setAgency(profile.agency);
      setEmail(firebaseUser?.email || profile.email);
      setSavedFeedback(false);
    }
  }, [open, initialTab, profile, firebaseUser]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayName =
    firebaseUser?.displayName || profile.fullName || shell.guestExplorerName;
  const displayInitial = (
    firebaseUser?.displayName ||
    firebaseUser?.email ||
    profile.fullName ||
    'G'
  )
    .charAt(0)
    .toUpperCase();

  const boroughNameMap = Object.fromEntries(
    BOROUGH_DATA.map((b) => [b.id, isRtl ? b.nameAr : b.name])
  );

  const activeRoleLabel =
    activeRole === 'citizen'
      ? shell.roleCitizenTitle
      : activeRole === 'official'
      ? shell.roleOfficialTitle
      : shell.roleResearcherTitle;

  const totalSavedCount =
    savedReports.length + bookmarkedTickets.length + filterPresets.length;

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...profile,
      fullName: fullName.trim() || profile.fullName,
      agency: agency.trim() || profile.agency,
      email: email.trim() || profile.email,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  const handleOpenRoleSettings = () => {
    if (activeRole === 'citizen') {
      onNavigate('account');
      onClose();
    } else if (activeRole === 'official') {
      onNavigate('official_settings');
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unified-profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Modal Panel */}
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-[#F1F5F9] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
              />
            ) : firebaseUser ? (
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white text-base font-bold flex items-center justify-center shrink-0">
                {displayInitial}
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
            )}

            <div className="min-w-0">
              <h2
                id="unified-profile-modal-title"
                className="text-base font-bold text-[#0F172A] dark:text-white truncate"
              >
                {firebaseUser ? displayName : shell.guestExplorerName}
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                <span className="truncate">
                  {firebaseUser?.email || shell.guestLocalStatus}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#059669] dark:text-[#10B981] font-medium">
                  {activeRoleLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" />
                )}
                <span>{authStrings.signOutBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {authBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>
                  {authBusy ? authStrings.signingInBtn : authStrings.signInGoogleBtn}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={ui.close}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] flex items-center justify-between gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/90">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {shell.tabOverviewPrefs}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'activity'
                  ? 'bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <span>{shell.tabSavedActivity}</span>
              {firebaseUser && (
                <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                  ({totalSavedCount})
                </span>
              )}
            </button>
          </div>

          <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {firebaseUser ? shell.cloudSyncedStatus : shell.guestLocalStatus}
          </span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {authError && (
            <div className="px-3.5 py-2.5 rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
              {authError === 'popup_blocked'
                ? authStrings.authPopupBlocked
                : authStrings.authGenericError}
            </div>
          )}

          {activeTab === 'overview' ? (
            <>
              {/* Role Switcher */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {shell.activeWorkspaceLabel}
                  </h3>
                  {firebaseUser && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {authStrings.prefsSyncedHint}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ROLE_CARDS.map((card) => {
                    const Icon = card.icon;
                    const isCurrent = activeRole === card.id;
                    const roleTitle =
                      card.id === 'citizen'
                        ? shell.roleCitizenTitle
                        : card.id === 'official'
                        ? shell.roleOfficialTitle
                        : shell.roleResearcherTitle;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => onChangeRole(card.id)}
                        className={`p-3 rounded-lg border text-start transition-colors cursor-pointer flex items-start gap-2.5 ${
                          isCurrent
                            ? 'border-emerald-500/60 bg-emerald-500/10 text-[#0F172A] dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            isCurrent
                              ? 'text-[#059669] dark:text-[#10B981]'
                              : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold leading-snug">
                            {roleTitle}
                          </div>
                          {isCurrent && (
                            <div className="text-[11px] text-[#059669] dark:text-[#10B981] mt-1 inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>{ui.active}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Language & Color Mode Preferences */}
              <section className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {shell.preferencesSectionTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-modal-language"
                      className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5"
                    >
                      <Languages className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      <span>{shell.languageSettingLabel}</span>
                    </label>
                    <select
                      id="profile-modal-language"
                      value={theme.language}
                      onChange={(e) =>
                        onUpdateTheme({
                          language: e.target.value as ThemeSettings['language'],
                        })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                    >
                      {NYC_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.nativeName} ({lang.englishName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {shell.appearanceSettingLabel}
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateTheme({ darkMode: !theme.darkMode })}
                      className="w-full inline-flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        {theme.darkMode ? (
                          <Moon className="w-3.5 h-3.5 text-[#38BDF8]" />
                        ) : (
                          <Sun className="w-3.5 h-3.5 text-amber-500" />
                        )}
                        <span>{theme.darkMode ? t.darkMode : t.lightMode}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {theme.darkMode ? t.lightMode : t.darkMode}
                      </span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Editable Identity Details */}
              <form
                onSubmit={handleSaveDetails}
                className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {shell.profileDetailsSectionTitle}
                  </h3>
                  {savedFeedback && (
                    <span className="text-xs font-medium text-[#059669] dark:text-[#10B981] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>{shell.profileSavedConfirm}</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {shell.displayNameLabel}
                    </span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {shell.agencyOrNeighborhoodLabel}
                    </span>
                    <input
                      type="text"
                      value={agency}
                      onChange={(e) => setAgency(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                    />
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {shell.emailLabel}
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {activeRole !== 'researcher' ? (
                    <button
                      type="button"
                      onClick={handleOpenRoleSettings}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{shell.openFullSettingsBtn}</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {shell.saveLocalProfileBtn}
                  </button>
                </div>
              </form>
            </>
          ) : (
            /* ================= SAVED ACTIVITY TAB (FIRESTORE) ================= */
            <div className="space-y-6">
              {!firebaseUser ? (
                <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1221] space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {shell.activityGuestBannerTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {shell.activityGuestBannerBody}
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {authBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogIn className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {authBusy ? authStrings.signingInBtn : authStrings.signInGoogleBtn}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  {/* 1. Saved Citizen Reports */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                        <span>{shell.activityReportsTitle}</span>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                          ({savedReports.length})
                        </span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeRole('citizen', 'citizen');
                          onClose();
                        }}
                        className="text-xs font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        {shell.goToSectionBtn}
                      </button>
                    </div>

                    {savedReports.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {shell.activityReportsEmpty}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                        {savedReports.map((rep) => {
                          const liveMatch = tickets.find((tk) => tk.id === rep.ticketId);
                          const liveStatus = liveMatch?.status ?? rep.status;
                          return (
                            <div
                              key={rep.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1624]"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                                  {rep.title}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate mt-0.5">
                                  {rep.ticketId} · {boroughNameMap[rep.borough] || rep.borough} ·{' '}
                                  {liveStatus}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => void deleteSavedReport(rep.id)}
                                aria-label={authStrings.myReportsDeleteBtn}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 2. Bookmarked High-Priority Tickets */}
                  <section className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                        <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>{shell.activityBookmarksTitle}</span>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                          ({bookmarkedTickets.length})
                        </span>
                      </h3>
                    </div>

                    {bookmarkedTickets.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {shell.activityBookmarksEmpty}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                        {bookmarkedTickets.map((bm) => (
                          <div
                            key={bm.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1624]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                                {bm.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate mt-0.5">
                                {bm.ticketId} · {bm.priorityLevel} ({bm.priorityScore}) · {bm.agency}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedHazardTicketId(bm.ticketId);
                                  onChangeRole('official', 'official_overview');
                                  onClose();
                                }}
                                title={authStrings.inspectTicketBtn}
                                className="p-1.5 rounded text-slate-500 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                              </button>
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
                                className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* 3. Saved Filter Presets */}
                  <section className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      <span>{shell.activityPresetsTitle}</span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        ({filterPresets.length})
                      </span>
                    </h3>

                    {filterPresets.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {shell.activityPresetsEmpty}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                        {filterPresets.map((preset) => (
                          <div
                            key={preset.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1624]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                                {preset.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {preset.scope === 'official_dispatch'
                                  ? shell.presetScopeOfficial
                                  : shell.presetScopeResearcher}{' '}
                                · {boroughNameMap[preset.borough] || preset.borough}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (preset.scope === 'official_dispatch') {
                                    onChangeRole('official', 'official_dispatch');
                                  } else {
                                    onChangeRole('researcher', 'researcher_trends');
                                  }
                                  onClose();
                                }}
                                className="px-2 py-1 rounded text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:bg-sky-500/10 transition-colors cursor-pointer"
                              >
                                {shell.goToSectionBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteFilterPreset(preset.id)}
                                aria-label={authStrings.deletePresetAria}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
