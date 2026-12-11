import { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AlertTriangle, X } from 'lucide-react';
import {
  AppRole,
  PageId,
  SafetyBadge,
  ThemeSettings,
  UserProfile,
} from './types';
import { INITIAL_BADGES } from './data/nycData';
import { CityDataProvider, useCityData } from './context/CityDataContext';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import { getUiStrings, isRtlLanguage } from './i18n';
import { TopNav } from './components/TopNav';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { SettingsDrawer } from './components/SettingsDrawer';
import { LiveAgencyDispatchInbox } from './components/LiveAgencyDispatchInbox';
import { FloatingCopilotDrawer } from './components/FloatingCopilotDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { CityExplorerPage } from './pages/CityExplorerPage';
import { CitizenPortalPage } from './pages/CitizenPortalPage';
import { CitizenSectorKey } from './components/CitizenHomeInteractive';
import { AnalyticsHubPage } from './pages/AnalyticsHubPage';
import { AccountCopilotPage, ProfilePageTab } from './pages/AccountCopilotPage';
import { OfficialDispatchPage } from './pages/OfficialDispatchPage';
import { ResearcherTrendsPage } from './pages/ResearcherTrendsPage';
import { ResearcherSchemaLabPage } from './pages/ResearcherSchemaLabPage';

function getDefaultPageForRole(role: AppRole): PageId {
  if (role === 'official') return 'official_overview';
  if (role === 'researcher') return 'researcher_trends';
  return 'home';
}

const ROLE_ALLOWED_PAGES: Record<AppRole, PageId[]> = {
  citizen: ['home', 'explorer', 'citizen', 'analytics', 'account'],
  official: [
    'official_overview',
    'analytics',
    'official_dispatch',
    'official_settings',
    'account',
  ],
  researcher: ['researcher_trends', 'researcher_schema', 'analytics', 'account'],
};

const STORAGE_KEYS = {
  theme: 'citypulse_theme_v2',
  role: 'citypulse_role_v1',
  badges: 'citypulse_badges_v1',
  profile: 'citypulse_profile_v1',
  sidebarCollapsed: 'citypulse_sidebar_collapsed_v1',
};

// Rotate the Maps script URL twice a day so browsers don't reuse a stale cached API script.
const GOOGLE_MAPS_INVALIDATE_INTERVAL = 12 * 60 * 60 * 1000;

const DEFAULT_THEME: ThemeSettings = {
  darkMode: true,
  language: 'en',
  accent: 'emerald',
  fontPreset: 'institutional',
  fontScale: 'standard',
};

const DEFAULT_PROFILE: UserProfile = {
  fullName: 'Maya Lin-Rodriguez',
  roleTitle: 'Senior Civic Operations Analyst',
  agency: 'NYC Office of Civic Intelligence',
  borough: 'queens',
  email: 'operations@citypulse.nyc.example',
  phone: '(212) 555-0194',
  avatar: '/avatars/avatar-1.png',
  bio: 'Coordinating 200m duplicate street hazard clustering and five-borough equity reviews across DOT, DEP, and FDNY.',
  planId: 'civic-free',
  copilotMode: 'gemini',
  n8nWebhookUrl: '',
  n8nApiHeader: '',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function AppContent() {
  const { tickets, mergeTicket } = useCityData();
  const {
    user: firebaseUser,
    persistedPrefs,
    prefsLoaded,
    saveUserPreferences,
  } = useFirebase();
  const [activeRole, setActiveRole] = useState<AppRole>(() =>
    loadStored<AppRole>(STORAGE_KEYS.role, 'official')
  );
  const [activePage, setActivePage] = useState<PageId>(() =>
    getDefaultPageForRole(loadStored<AppRole>(STORAGE_KEYS.role, 'official'))
  );
  const [appliedCloudPrefsForUid, setAppliedCloudPrefsForUid] = useState<string | null>(null);
  const [citizenTab, setCitizenTab] = useState<'report' | 'academy'>('report');
  const [preselectedSector, setPreselectedSector] = useState<CitizenSectorKey | null>(null);
  const [academyMissionId, setAcademyMissionId] = useState<number>(1);
  // Closed by default on load for generous breathing room & zero visual clutter
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [profilePageTab, setProfilePageTab] = useState<ProfilePageTab>('details');
  const [dispatchInboxOpen, setDispatchInboxOpen] = useState<boolean>(false);

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [mapsApiTimestamp] = useState(
    () =>
      Math.floor(Date.now() / GOOGLE_MAPS_INVALIDATE_INTERVAL) *
      GOOGLE_MAPS_INVALIDATE_INTERVAL
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [mapsOffline, setMapsOffline] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__citypulseMapsOffline) : false
  );

  const [theme, setTheme] = useState<ThemeSettings>(() =>
    loadStored(STORAGE_KEYS.theme, DEFAULT_THEME)
  );
  const [badges, setBadges] = useState<SafetyBadge[]>(() =>
    loadStored(STORAGE_KEYS.badges, INITIAL_BADGES)
  );
  const [profile, setProfile] = useState<UserProfile>(() => ({
    ...DEFAULT_PROFILE,
    ...loadStored<Partial<UserProfile>>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  }));

  // Resolve Google Maps API key from server endpoint if not baked into Vite env
  useEffect(() => {
    if (mapsApiKey) return;
    let cancelled = false;
    fetch('/api/config/maps')
      .then((res) => res.json())
      .then((data: { apiKey?: string }) => {
        if (!cancelled && data.apiKey) {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        // Keep graceful fallback UI if config endpoint unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Tier 1 + Tier 2 Google Maps Quota & Offline Fallback listeners
  useEffect(() => {
    const onQuotaExceeded = () => {
      setQuotaExceeded(true);
      setMapsOffline(true);
    };
    const onMapsOffline = () => setMapsOffline(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    window.addEventListener('gmp-maps-offline', onMapsOffline);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
      window.removeEventListener('gmp-maps-offline', onMapsOffline);
    };
  }, []);

  // Sync DOM theme attributes, dark mode class, RTL dir, and reading font scale
  useEffect(() => {
    const root = document.documentElement;
    if (theme.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const dir = isRtlLanguage(theme.language) ? 'rtl' : 'ltr';
    root.setAttribute('dir', dir);
    root.setAttribute('lang', theme.language);
    if (document.body) {
      document.body.setAttribute('dir', dir);
      document.body.setAttribute('lang', theme.language);
    }
    root.setAttribute('data-accent', theme.accent);
    root.setAttribute('data-font-preset', theme.fontPreset);
    root.style.fontSize =
      theme.fontScale === 'large'
        ? '18px'
        : theme.fontScale === 'comfortable'
        ? '17px'
        : '16px';
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.role, JSON.stringify(activeRole));
    } catch {
      // ignore
    }
  }, [activeRole]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.badges, JSON.stringify(badges));
    } catch {
      // ignore
    }
  }, [badges]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  // Apply persisted role & language from Firestore when a signed-in user loads
  useEffect(() => {
    if (!firebaseUser) {
      setAppliedCloudPrefsForUid(null);
      return;
    }
    if (!prefsLoaded || !persistedPrefs) return;
    if (appliedCloudPrefsForUid === firebaseUser.uid) return;

    setAppliedCloudPrefsForUid(firebaseUser.uid);
    setActiveRole(persistedPrefs.preferredRole);
    setActivePage(getDefaultPageForRole(persistedPrefs.preferredRole));
    setTheme((prev) =>
      prev.language === persistedPrefs.preferredLanguage
        ? prev
        : { ...prev, language: persistedPrefs.preferredLanguage }
    );
  }, [firebaseUser, prefsLoaded, persistedPrefs, appliedCloudPrefsForUid]);

  // Reflect Google profile name/email/photo when signed in, while preserving user-edited saved profile fields
  const effectiveProfile: UserProfile = firebaseUser
    ? {
        ...profile,
        fullName:
          profile.fullName && profile.fullName !== DEFAULT_PROFILE.fullName
            ? profile.fullName
            : firebaseUser.displayName || profile.fullName,
        email:
          profile.email && profile.email !== DEFAULT_PROFILE.email
            ? profile.email
            : firebaseUser.email || profile.email,
        avatar:
          profile.avatarDataUrl ||
          (profile.avatarPresetId ? profile.avatar : firebaseUser.photoURL || profile.avatar),
      }
    : profile;

  const handleUpdateTheme = useCallback(
    (patch: Partial<ThemeSettings>) => {
      setTheme((prev) => {
        const next = { ...prev, ...patch };
        if (firebaseUser && patch.language && patch.language !== prev.language) {
          void saveUserPreferences({
            preferredRole: activeRole,
            preferredLanguage: next.language,
          }).catch(() => undefined);
        }
        return next;
      });
    },
    [firebaseUser, activeRole, saveUserPreferences]
  );

  const handleChangeRole = useCallback(
    (nextRole: AppRole, targetPage?: PageId) => {
      setActiveRole(nextRole);
      const nextPage =
        targetPage && ROLE_ALLOWED_PAGES[nextRole].includes(targetPage)
          ? targetPage
          : getDefaultPageForRole(nextRole);
      setActivePage(nextPage);
      if (firebaseUser) {
        void saveUserPreferences({
          preferredRole: nextRole,
          preferredLanguage: theme.language,
        }).catch(() => undefined);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [firebaseUser, theme.language, saveUserPreferences]
  );

  const handleToggleSidebarFromTopBar = useCallback(() => {
    setSettingsOpen(false);
    setDrawerOpen((prev) => !prev);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setDrawerOpen(false);
    setSettingsOpen((prev) => !prev);
  }, []);

  const handleOpenProfile = useCallback((tab: ProfilePageTab = 'details') => {
    setDrawerOpen(false);
    setSettingsOpen(false);
    setProfilePageTab(tab);
    setActivePage('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback(
    (page: PageId, subTab?: 'report' | 'academy') => {
      const allowed = ROLE_ALLOWED_PAGES[activeRole];
      if (!allowed.includes(page)) {
        setActivePage(getDefaultPageForRole(activeRole));
        return;
      }
      setActivePage(page);
      if (page === 'citizen' && subTab) {
        setCitizenTab(subTab);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeRole]
  );

  const handleMergeTicket = useCallback(
    (ticketId: string) => {
      mergeTicket(ticketId);
    },
    [mergeTicket]
  );

  const handleCompleteMission = useCallback((missionId: number, score: number) => {
    setBadges((prev) =>
      prev.map((b) =>
        b.missionId === missionId
          ? {
              ...b,
              earned: true,
              score,
              earnedAt: new Date().toISOString(),
            }
          : b
      )
    );
  }, []);

  const handleLaunchMission = useCallback((missionId: number) => {
    setAcademyMissionId(missionId);
    setCitizenTab('academy');
    setActivePage('citizen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const hasMapsKey = Boolean(mapsApiKey);
  const liveMapsAvailable = hasMapsKey && !mapsOffline && !quotaExceeded;
  const isRtl = isRtlLanguage(theme.language);
  const ui = getUiStrings(theme.language);

  const appShell = (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full flex flex-col overflow-x-clip bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F1F5F9] transition-colors duration-150"
    >
      {/* Closed-by-Default Focused Navigation Drawer (LTR Left / RTL Right) */}
      <WorkspaceSidebar
        open={drawerOpen}
        activeRole={activeRole}
        activePage={activePage}
        language={theme.language}
        profile={effectiveProfile}
        onClose={() => setDrawerOpen(false)}
        onNavigate={handleNavigate}
        onOpenProfile={handleOpenProfile}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenDispatchInbox={() => setDispatchInboxOpen(true)}
      />

      {/* Compact Gemini-Style Settings Drawer (Profile Access, Appearance, Color Theme, Font, Language & Role) */}
      <SettingsDrawer
        open={settingsOpen}
        activeRole={activeRole}
        profile={effectiveProfile}
        theme={theme}
        onClose={() => setSettingsOpen(false)}
        onChangeRole={handleChangeRole}
        onUpdateTheme={handleUpdateTheme}
        onOpenProfile={handleOpenProfile}
      />

      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 w-full bg-amber-50 dark:bg-amber-950 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-100"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong className="font-semibold me-1.5">
                  {ui.mapsKeyBannerTitle}:
                </strong>
                {ui.mapsKeyBannerBody}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setQuotaExceeded(false)}
              aria-label={ui.mapsKeyDismiss}
              className="p-1 rounded hover:bg-amber-200/60 dark:hover:bg-amber-900 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <TopNav
        activePage={activePage}
        activeRole={activeRole}
        profile={effectiveProfile}
        onNavigate={handleNavigate}
        onToggleSidebar={handleToggleSidebarFromTopBar}
        sidebarOpen={drawerOpen}
        onOpenSettings={handleOpenSettings}
        settingsOpen={settingsOpen}
        onOpenProfile={() => handleOpenProfile('details')}
        theme={theme}
      />

      <main className="flex-1 min-w-0">
        <ErrorBoundary
          key={`${activeRole}-${activePage}`}
          language={theme.language}
          sectionLabel={activePage}
        >
        {/* ================= CITIZEN ROLE PAGES ================= */}
        {activeRole === 'citizen' && activePage === 'home' && (
          <HomePage
            language={theme.language}
            theme={theme}
            activeRole={activeRole}
            onSelectRole={(role, targetPage, subTab) => {
              setActiveRole(role);
              setActivePage(
                ROLE_ALLOWED_PAGES[role].includes(targetPage)
                  ? targetPage
                  : getDefaultPageForRole(role)
              );
              if (firebaseUser) {
                void saveUserPreferences({
                  preferredRole: role,
                  preferredLanguage: theme.language,
                }).catch(() => undefined);
              }
              if (role === 'citizen' && targetPage === 'citizen' && subTab) {
                setCitizenTab(subTab);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={handleNavigate}
            onStartSectorReport={(sector) => {
              setPreselectedSector(sector);
              setCitizenTab('report');
              setActivePage('citizen');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeRole === 'citizen' && activePage === 'explorer' && (
          <CityExplorerPage
            language={theme.language}
            darkMode={theme.darkMode}
            hasMapsKey={liveMapsAvailable}
            activeRole={activeRole}
            onChangeRole={handleChangeRole}
            tickets={tickets}
            onNavigate={handleNavigate}
          />
        )}

        {activeRole === 'citizen' && activePage === 'citizen' && (
          <CitizenPortalPage
            language={theme.language}
            darkMode={theme.darkMode}
            hasMapsKey={liveMapsAvailable}
            activeRole={activeRole}
            activeTab={citizenTab}
            onTabChange={setCitizenTab}
            tickets={tickets}
            badges={badges}
            userProfile={profile}
            initialMissionId={academyMissionId}
            initialSector={preselectedSector}
            onClearInitialSector={() => setPreselectedSector(null)}
            onMergeTicket={handleMergeTicket}
            onCompleteMission={handleCompleteMission}
          />
        )}

        {/* ================= RESTORED PROFILE PAGE (CONSISTENT ACROSS ALL 3 ROLES) ================= */}
        {activePage === 'account' && (
          <AccountCopilotPage
            language={theme.language}
            activeRole={activeRole}
            viewMode="profile"
            initialTab={profilePageTab}
            profile={effectiveProfile}
            badges={badges}
            tickets={tickets}
            onSaveProfile={setProfile}
            onLaunchMission={handleLaunchMission}
            onNavigate={handleNavigate}
          />
        )}

        {/* ================= GOVERNMENT OFFICIAL ROLE PAGES ================= */}
        {activeRole === 'official' && activePage === 'official_overview' && (
          <CityExplorerPage
            language={theme.language}
            darkMode={theme.darkMode}
            hasMapsKey={liveMapsAvailable}
            activeRole={activeRole}
            onChangeRole={handleChangeRole}
            tickets={tickets}
            onNavigate={handleNavigate}
          />
        )}

        {activeRole === 'official' && activePage === 'official_dispatch' && (
          <OfficialDispatchPage
            language={theme.language}
            officialProfile={{
              fullName: effectiveProfile.fullName,
              agency: effectiveProfile.agency,
            }}
            onNavigate={handleNavigate}
          />
        )}

        {activeRole === 'official' && activePage === 'official_settings' && (
          <AccountCopilotPage
            language={theme.language}
            activeRole={activeRole}
            viewMode="official_settings"
            profile={effectiveProfile}
            badges={badges}
            tickets={tickets}
            onSaveProfile={setProfile}
            onLaunchMission={handleLaunchMission}
            onNavigate={handleNavigate}
          />
        )}

        {/* ================= RESEARCHER ROLE PAGES ================= */}
        {activeRole === 'researcher' && activePage === 'researcher_trends' && (
          <ResearcherTrendsPage language={theme.language} />
        )}

        {activeRole === 'researcher' && activePage === 'researcher_schema' && (
          <ResearcherSchemaLabPage language={theme.language} />
        )}

        {/* ================= SHARED POWER BI ANALYTICS HUB (ROLE-TAILORED) ================= */}
        {activePage === 'analytics' && (
          <AnalyticsHubPage
            language={theme.language}
            activeRole={activeRole}
            onChangeRole={handleChangeRole}
            tickets={tickets}
          />
        )}
        </ErrorBoundary>
      </main>

      {/* Government Official Live Agency Dispatch Inbox Drawer */}
      {activeRole === 'official' && (
        <LiveAgencyDispatchInbox
          open={dispatchInboxOpen}
          onClose={() => setDispatchInboxOpen(false)}
          language={theme.language}
        />
      )}

      <ErrorBoundary language={theme.language} sectionLabel="City Pulse AI Assistant">
        <FloatingCopilotDrawer
          language={theme.language}
          activeRole={activeRole}
          activePage={activePage}
          userProfile={effectiveProfile}
          tickets={tickets}
          badges={badges}
          onNavigate={handleNavigate}
        />
      </ErrorBoundary>
    </div>
  );

  if (hasMapsKey) {
    return (
      <APIProvider
        apiKey={mapsApiKey}
        language={theme.language}
        region="US"
        libraries={['places', 'marker']}
        // @ts-expect-error The Maps loader passes unknown query params through to the script URL.
        timestamp={mapsApiTimestamp}
      >
        {appShell}
      </APIProvider>
    );
  }

  return appShell;
}

export default function App() {
  return (
    <ErrorBoundary sectionLabel="City Pulse Application">
      <FirebaseProvider>
        <CityDataProvider>
          <AppContent />
        </CityDataProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
