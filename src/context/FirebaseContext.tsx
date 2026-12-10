import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AiTriagePriority,
  AppRole,
  BoroughId,
  CivicTicket,
  Language,
} from '../types';
import {
  auth,
  BLUEPRINT_LIMITS,
  clampString,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeId,
} from '../firebase';

export interface PersistedUserPrefs {
  preferredRole: AppRole;
  preferredLanguage: Language;
}

export interface SavedCitizenReportDoc {
  id: string;
  ownerUid: string;
  ticketId: string;
  title: string;
  description: string;
  category: string;
  serviceSector: string;
  borough: BoroughId;
  address: string;
  severity: CivicTicket['severity'];
  status: CivicTicket['status'];
  agency: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface BookmarkedTicketDoc {
  id: string;
  ownerUid: string;
  ticketId: string;
  title: string;
  borough: BoroughId;
  address: string;
  priorityLevel: AiTriagePriority;
  priorityScore: number;
  agency: string;
  status: CivicTicket['status'];
  note: string;
  savedRole: AppRole;
  createdAtMs: number;
}

export interface SavedFilterPresetDoc {
  id: string;
  ownerUid: string;
  name: string;
  scope: 'official_dispatch' | 'researcher_trends';
  borough: string;
  statusFilter: string;
  priorityFilter: string;
  slaFilter: string;
  sortMode: string;
  seriesFilter: string;
  seasonFilter: string;
  searchQuery: string;
  createdAtMs: number;
}

export interface SaveBookmarkInput {
  ticketId: string;
  title: string;
  borough: BoroughId;
  address: string;
  priorityLevel: AiTriagePriority;
  priorityScore: number;
  agency: string;
  status: CivicTicket['status'];
  note?: string;
  savedRole: AppRole;
}

export interface SaveFilterPresetInput {
  name: string;
  scope: 'official_dispatch' | 'researcher_trends';
  borough: string;
  statusFilter?: string;
  priorityFilter?: string;
  slaFilter?: string;
  sortMode?: string;
  seriesFilter?: string;
  seasonFilter?: string;
  searchQuery?: string;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  persistedPrefs: PersistedUserPrefs | null;
  prefsLoaded: boolean;
  savedReports: SavedCitizenReportDoc[];
  bookmarkedTickets: BookmarkedTicketDoc[];
  filterPresets: SavedFilterPresetDoc[];
  signInWithGoogle: (loginHint?: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  saveUserPreferences: (prefs: PersistedUserPrefs) => Promise<void>;
  saveUserProfileInfo: (info: { displayName?: string; email?: string }) => Promise<boolean>;
  saveCitizenReport: (ticket: CivicTicket) => Promise<boolean>;
  deleteSavedReport: (reportDocId: string) => Promise<void>;
  toggleTicketBookmark: (input: SaveBookmarkInput) => Promise<'added' | 'removed' | null>;
  isTicketBookmarked: (ticketId: string) => boolean;
  saveFilterPreset: (input: SaveFilterPresetInput) => Promise<boolean>;
  deleteFilterPreset: (presetDocId: string) => Promise<void>;
}

const VALID_ROLES: AppRole[] = ['citizen', 'official', 'researcher'];
const VALID_LANGUAGES: Language[] = [
  'ar',
  'en',
  'es',
  'zh',
  'ru',
  'bn',
  'ht',
  'ko',
  'it',
  'fr',
];
const VALID_BOROUGHS: BoroughId[] = [
  'manhattan',
  'brooklyn',
  'queens',
  'bronx',
  'staten_island',
];
const VALID_SEVERITIES: CivicTicket['severity'][] = ['Critical', 'High', 'Moderate'];
const VALID_PRIORITIES: AiTriagePriority[] = ['Critical', 'High', 'Medium', 'Low'];
const VALID_STATUSES: CivicTicket['status'][] = [
  'Open',
  'Dispatched',
  'Triaged',
  'In Progress',
  'Pending Review',
  'Resolved',
];

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileDocReady, setProfileDocReady] = useState(false);
  const [persistedPrefs, setPersistedPrefs] = useState<PersistedUserPrefs | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [savedReports, setSavedReports] = useState<SavedCitizenReportDoc[]>([]);
  const [bookmarkedTickets, setBookmarkedTickets] = useState<BookmarkedTicketDoc[]>([]);
  const [filterPresets, setFilterPresets] = useState<SavedFilterPresetDoc[]>([]);

  const lastSavedPrefsRef = useRef<PersistedUserPrefs | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  // 1. Subscribe to Firebase Auth state (non-blocking — guest browsing stays fully available)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileDocReady(false);
        setPersistedPrefs(null);
        setPrefsLoaded(false);
        setSavedReports([]);
        setBookmarkedTickets([]);
        setFilterPresets([]);
        lastSavedPrefsRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  // 2. Ensure parent /users/{uid} document exists (Master Gate) & load persisted role/language
  const uid = user?.uid ?? null;
  const userEmail = user?.email ?? '';
  const userDisplayName = user?.displayName ?? '';
  const userPhotoURL = user?.photoURL ?? '';

  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    const bootstrapUserDoc = async () => {
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;

        if (snap.exists()) {
          const data = snap.data();
          const role: AppRole = VALID_ROLES.includes(data.preferredRole as AppRole)
            ? (data.preferredRole as AppRole)
            : 'official';
          const lang: Language = VALID_LANGUAGES.includes(
            data.preferredLanguage as Language
          )
            ? (data.preferredLanguage as Language)
            : 'en';

          const loadedPrefs: PersistedUserPrefs = {
            preferredRole: role,
            preferredLanguage: lang,
          };
          lastSavedPrefsRef.current = loadedPrefs;
          setPersistedPrefs(loadedPrefs);
          setPrefsLoaded(true);
          setProfileDocReady(true);
        } else {
          // Initialize from localStorage so first sign-in preserves current role/language seamlessly
          let initialRole: AppRole = 'official';
          let initialLang: Language = 'en';
          try {
            const rawRole = localStorage.getItem('citypulse_role_v1');
            if (rawRole) {
              const parsedRole = JSON.parse(rawRole) as AppRole;
              if (VALID_ROLES.includes(parsedRole)) initialRole = parsedRole;
            }
            const rawTheme = localStorage.getItem('citypulse_theme_v2');
            if (rawTheme) {
              const parsedTheme = JSON.parse(rawTheme) as { language?: Language };
              if (
                parsedTheme?.language &&
                VALID_LANGUAGES.includes(parsedTheme.language)
              ) {
                initialLang = parsedTheme.language;
              }
            }
          } catch {
            // keep defaults
          }

          await setDoc(userRef, {
            uid: sanitizeId(uid, BLUEPRINT_LIMITS.idMax),
            displayName: clampString(
              userDisplayName || 'City Pulse User',
              BLUEPRINT_LIMITS.displayNameMax
            ),
            email: clampString(userEmail, BLUEPRINT_LIMITS.emailMax),
            photoURL: clampString(userPhotoURL, BLUEPRINT_LIMITS.photoUrlMax),
            preferredRole: initialRole,
            preferredLanguage: initialLang,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (cancelled) return;
          const initialPrefs: PersistedUserPrefs = {
            preferredRole: initialRole,
            preferredLanguage: initialLang,
          };
          lastSavedPrefsRef.current = initialPrefs;
          setPersistedPrefs(initialPrefs);
          setPrefsLoaded(true);
          setProfileDocReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setPrefsLoaded(true);
          setAuthError(
            err instanceof Error && err.message.toLowerCase().includes('quota')
              ? 'Quota exceeded. Free-tier Firestore quota resets daily at midnight Pacific.'
              : 'Unable to sync profile preferences with Cloud Firestore.'
          );
          try {
            handleFirestoreError(err, OperationType.GET, userPath);
          } catch {
            // logged with structured FirestoreErrorInfo
          }
        }
      }
    };

    void bootstrapUserDoc();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userDisplayName, userEmail, userPhotoURL]);

  // 3. Subscribe to user-owned Firestore subcollections (only once authReady + profileDocReady)
  useEffect(() => {
    if (!authReady || !uid || !profileDocReady) return;

    const reportsPath = `users/${uid}/savedReports`;
    const reportsQuery = query(
      collection(db, 'users', uid, 'savedReports'),
      where('ownerUid', '==', uid),
      limit(50)
    );
    const unsubReports = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const rows: SavedCitizenReportDoc[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || uid),
            ticketId: String(data.ticketId || d.id),
            title: String(data.title || ''),
            description: String(data.description || ''),
            category: String(data.category || 'street_infrastructure'),
            serviceSector: String(data.serviceSector || 'Roads & Traffic'),
            borough: VALID_BOROUGHS.includes(data.borough as BoroughId)
              ? (data.borough as BoroughId)
              : 'manhattan',
            address: String(data.address || ''),
            severity: VALID_SEVERITIES.includes(data.severity as CivicTicket['severity'])
              ? (data.severity as CivicTicket['severity'])
              : 'Moderate',
            status: VALID_STATUSES.includes(data.status as CivicTicket['status'])
              ? (data.status as CivicTicket['status'])
              : 'Open',
            agency: String(data.agency || 'NYC 311'),
            createdAtLabel: String(data.createdAtLabel || ''),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSavedReports(rows);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, reportsPath);
        } catch {
          // structured error logged
        }
      }
    );

    const bookmarksPath = `users/${uid}/bookmarkedTickets`;
    const bookmarksQuery = query(
      collection(db, 'users', uid, 'bookmarkedTickets'),
      where('ownerUid', '==', uid),
      limit(50)
    );
    const unsubBookmarks = onSnapshot(
      bookmarksQuery,
      (snapshot) => {
        const rows: BookmarkedTicketDoc[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || uid),
            ticketId: String(data.ticketId || d.id),
            title: String(data.title || ''),
            borough: VALID_BOROUGHS.includes(data.borough as BoroughId)
              ? (data.borough as BoroughId)
              : 'manhattan',
            address: String(data.address || ''),
            priorityLevel: VALID_PRIORITIES.includes(
              data.priorityLevel as AiTriagePriority
            )
              ? (data.priorityLevel as AiTriagePriority)
              : 'Medium',
            priorityScore:
              typeof data.priorityScore === 'number' ? data.priorityScore : 50,
            agency: String(data.agency || 'NYC 311'),
            status: VALID_STATUSES.includes(data.status as CivicTicket['status'])
              ? (data.status as CivicTicket['status'])
              : 'Open',
            note: String(data.note || ''),
            savedRole: VALID_ROLES.includes(data.savedRole as AppRole)
              ? (data.savedRole as AppRole)
              : 'official',
            createdAtMs: toMillis(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setBookmarkedTickets(rows);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, bookmarksPath);
        } catch {
          // structured error logged
        }
      }
    );

    const presetsPath = `users/${uid}/filterPresets`;
    const presetsQuery = query(
      collection(db, 'users', uid, 'filterPresets'),
      where('ownerUid', '==', uid),
      limit(40)
    );
    const unsubPresets = onSnapshot(
      presetsQuery,
      (snapshot) => {
        const rows: SavedFilterPresetDoc[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || uid),
            name: String(data.name || ''),
            scope:
              data.scope === 'researcher_trends'
                ? 'researcher_trends'
                : 'official_dispatch',
            borough: String(data.borough || 'all'),
            statusFilter: String(data.statusFilter || 'all'),
            priorityFilter: String(data.priorityFilter || 'all'),
            slaFilter: String(data.slaFilter || 'all'),
            sortMode: String(data.sortMode || 'priority_score'),
            seriesFilter: String(data.seriesFilter || 'all'),
            seasonFilter: String(data.seasonFilter || 'all'),
            searchQuery: String(data.searchQuery || ''),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFilterPresets(rows);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, presetsPath);
        } catch {
          // structured error logged
        }
      }
    );

    return () => {
      unsubReports();
      unsubBookmarks();
      unsubPresets();
    };
  }, [authReady, uid, profileDocReady]);

  const signInWithGoogle = useCallback(async (loginHint?: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const trimmedHint = typeof loginHint === 'string' ? loginHint.trim() : '';
      if (trimmedHint && trimmedHint.includes('@')) {
        googleProvider.setCustomParameters({
          prompt: 'select_account',
          login_hint: trimmedHint,
        });
      } else {
        googleProvider.setCustomParameters({ prompt: 'select_account' });
      }
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return false;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('popup_blocked');
      } else {
        setAuthError(err instanceof Error ? err.message : 'sign_in_failed');
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const saveUserPreferences = useCallback(
    async (prefs: PersistedUserPrefs) => {
      if (!uid || !profileDocReady) return;
      const prev = lastSavedPrefsRef.current;
      if (
        prev &&
        prev.preferredRole === prefs.preferredRole &&
        prev.preferredLanguage === prefs.preferredLanguage
      ) {
        return; // Skip no-op writes for quota efficiency
      }

      const safeRole: AppRole = VALID_ROLES.includes(prefs.preferredRole)
        ? prefs.preferredRole
        : 'official';
      const safeLang: Language = VALID_LANGUAGES.includes(prefs.preferredLanguage)
        ? prefs.preferredLanguage
        : 'en';

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          preferredRole: safeRole,
          preferredLanguage: safeLang,
          updatedAt: serverTimestamp(),
        });
        const nextPrefs = { preferredRole: safeRole, preferredLanguage: safeLang };
        lastSavedPrefsRef.current = nextPrefs;
        setPersistedPrefs(nextPrefs);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, profileDocReady]
  );

  const saveUserProfileInfo = useCallback(
    async (info: { displayName?: string; email?: string }): Promise<boolean> => {
      if (!uid || !profileDocReady) return false;
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (typeof info.displayName === 'string') {
        payload.displayName = clampString(info.displayName, BLUEPRINT_LIMITS.displayNameMax);
      }
      if (typeof info.email === 'string') {
        payload.email = clampString(info.email, BLUEPRINT_LIMITS.emailMax);
      }
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), payload);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, profileDocReady]
  );

  const saveCitizenReport = useCallback(
    async (ticket: CivicTicket): Promise<boolean> => {
      if (!uid || !profileDocReady) return false;
      const docId = sanitizeId(ticket.id, BLUEPRINT_LIMITS.ticketIdMax);
      const path = `users/${uid}/savedReports/${docId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'savedReports', docId), {
          ownerUid: sanitizeId(uid, BLUEPRINT_LIMITS.idMax),
          ticketId: docId,
          title: clampString(ticket.title || 'NYC 311 Report', BLUEPRINT_LIMITS.titleMax, 'NYC 311 Report'),
          description: clampString(ticket.description || '', BLUEPRINT_LIMITS.descriptionMax),
          category: clampString(ticket.category || 'street_infrastructure', BLUEPRINT_LIMITS.categoryMax),
          serviceSector: clampString(
            ticket.serviceSector || 'Roads & Traffic',
            BLUEPRINT_LIMITS.serviceSectorMax
          ),
          borough: VALID_BOROUGHS.includes(ticket.borough) ? ticket.borough : 'manhattan',
          address: clampString(ticket.address || 'New York, NY', BLUEPRINT_LIMITS.addressMax),
          severity: VALID_SEVERITIES.includes(ticket.severity)
            ? ticket.severity
            : 'Moderate',
          status: VALID_STATUSES.includes(ticket.status) ? ticket.status : 'Open',
          agency: clampString(ticket.agency || 'NYC 311', BLUEPRINT_LIMITS.agencyMax),
          createdAtLabel: clampString(
            ticket.createdAt || new Date().toLocaleTimeString(),
            BLUEPRINT_LIMITS.createdAtLabelMax
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, profileDocReady]
  );

  const deleteSavedReport = useCallback(
    async (reportDocId: string) => {
      if (!uid || !profileDocReady) return;
      const safeDocId = sanitizeId(reportDocId, BLUEPRINT_LIMITS.idMax);
      const path = `users/${uid}/savedReports/${safeDocId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'savedReports', safeDocId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, profileDocReady]
  );

  const isTicketBookmarked = useCallback(
    (ticketId: string) => {
      const safeDocId = sanitizeId(ticketId, BLUEPRINT_LIMITS.ticketIdMax);
      return bookmarkedTickets.some(
        (b) => b.ticketId === ticketId || b.id === safeDocId
      );
    },
    [bookmarkedTickets]
  );

  const toggleTicketBookmark = useCallback(
    async (input: SaveBookmarkInput): Promise<'added' | 'removed' | null> => {
      if (!uid || !profileDocReady) return null;
      const docId = sanitizeId(input.ticketId, BLUEPRINT_LIMITS.ticketIdMax);
      const path = `users/${uid}/bookmarkedTickets/${docId}`;
      const existingBookmark = bookmarkedTickets.find(
        (b) => b.id === docId || b.ticketId === input.ticketId
      );

      if (existingBookmark) {
        try {
          await deleteDoc(doc(db, 'users', uid, 'bookmarkedTickets', existingBookmark.id));
          return 'removed';
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }

      try {
        const clampedScore = Math.max(
          0,
          Math.min(100, Math.round(Number(input.priorityScore) || 50))
        );
        await setDoc(doc(db, 'users', uid, 'bookmarkedTickets', docId), {
          ownerUid: sanitizeId(uid, BLUEPRINT_LIMITS.idMax),
          ticketId: docId,
          title: clampString(input.title || input.ticketId, BLUEPRINT_LIMITS.titleMax, input.ticketId),
          borough: VALID_BOROUGHS.includes(input.borough) ? input.borough : 'manhattan',
          address: clampString(input.address || '', BLUEPRINT_LIMITS.addressMax),
          priorityLevel: VALID_PRIORITIES.includes(input.priorityLevel)
            ? input.priorityLevel
            : 'Medium',
          priorityScore: clampedScore,
          agency: clampString(input.agency || 'NYC 311', BLUEPRINT_LIMITS.agencyMax),
          status: VALID_STATUSES.includes(input.status) ? input.status : 'Open',
          note: clampString(input.note || '', BLUEPRINT_LIMITS.noteMax),
          savedRole: VALID_ROLES.includes(input.savedRole)
            ? input.savedRole
            : 'official',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return 'added';
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, profileDocReady, bookmarkedTickets]
  );

  const saveFilterPreset = useCallback(
    async (input: SaveFilterPresetInput): Promise<boolean> => {
      if (!uid || !profileDocReady) return false;
      const trimmedName = clampString(input.name, BLUEPRINT_LIMITS.presetNameMax);
      if (!trimmedName) return false;
      const docId = sanitizeId(
        `${input.scope}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        BLUEPRINT_LIMITS.idMax
      );
      const path = `users/${uid}/filterPresets/${docId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'filterPresets', docId), {
          ownerUid: sanitizeId(uid, BLUEPRINT_LIMITS.idMax),
          name: trimmedName,
          scope: input.scope,
          borough: clampString(input.borough || 'all', 24, 'all'),
          statusFilter: clampString(input.statusFilter || 'all', 24, 'all'),
          priorityFilter: clampString(input.priorityFilter || 'all', 16, 'all'),
          slaFilter: clampString(input.slaFilter || 'all', 24, 'all'),
          sortMode: clampString(input.sortMode || 'priority_score', 32, 'priority_score'),
          seriesFilter: clampString(input.seriesFilter || 'all', 24, 'all'),
          seasonFilter: clampString(input.seasonFilter || 'all', 24, 'all'),
          searchQuery: clampString(input.searchQuery || '', BLUEPRINT_LIMITS.searchQueryMax),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, profileDocReady]
  );

  const deleteFilterPreset = useCallback(
    async (presetDocId: string) => {
      if (!uid || !profileDocReady) return;
      const safeDocId = sanitizeId(presetDocId, BLUEPRINT_LIMITS.idMax);
      const path = `users/${uid}/filterPresets/${safeDocId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'filterPresets', safeDocId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, profileDocReady]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        clearAuthError,
        persistedPrefs,
        prefsLoaded,
        savedReports,
        bookmarkedTickets,
        filterPresets,
        signInWithGoogle,
        signOutUser,
        saveUserPreferences,
        saveUserProfileInfo,
        saveCitizenReport,
        deleteSavedReport,
        toggleTicketBookmark,
        isTicketBookmarked,
        saveFilterPreset,
        deleteFilterPreset,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider.');
  }
  return ctx;
}
