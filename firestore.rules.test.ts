/**
 * Phase 0 Security Rules Test Matrix for City Pulse Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED
 * when executed against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user PII read on /users/{userId}',
    operation: 'get',
    path: '/users/userA',
    actorUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email user attempting profile create',
    operation: 'create',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: false,
    payload: {
      uid: 'userA',
      displayName: 'Unverified',
      email: 'spoof@example.com',
      photoURL: '',
      preferredRole: 'citizen',
      preferredLanguage: 'en',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow field injection (isAdmin: true) on user profile',
    operation: 'create',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      uid: 'userA',
      displayName: 'Alice',
      email: 'alice@example.com',
      photoURL: '',
      preferredRole: 'official',
      preferredLanguage: 'en',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing (ownerUid mismatch) on savedReports',
    operation: 'create',
    path: '/users/userA/savedReports/NYC-311-2026-1001',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ownerUid: 'userB',
      ticketId: 'NYC-311-2026-1001',
      title: 'Spoofed report',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned subcollection write without parent /users/{userId}',
    operation: 'create',
    path: '/users/ghostUser/savedReports/NYC-311-2026-1002',
    actorUid: 'ghostUser',
    emailVerified: true,
    payload: {
      ownerUid: 'ghostUser',
      ticketId: 'NYC-311-2026-1002',
      title: 'Orphan report',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-forged timestamp != request.time on filterPresets',
    operation: 'create',
    path: '/users/userA/filterPresets/preset_1',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ownerUid: 'userA',
      name: 'Forged Time Preset',
      scope: 'official_dispatch',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable ticketId mutation on savedReports update',
    operation: 'update',
    path: '/users/userA/savedReports/NYC-311-2026-1001',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ticketId: 'NYC-311-2026-9999',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Terminal state unlock (Resolved -> Open) on savedReports',
    operation: 'update',
    path: '/users/userA/savedReports/NYC-311-2026-RESOLVED',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      status: 'Open',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'ID poisoning with illegal path characters on bookmarkedTickets',
    operation: 'create',
    path: '/users/userA/bookmarkedTickets/bad$id..with.spaces',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ownerUid: 'userA',
      ticketId: 'NYC-311-2026-1001',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized title string (> 200 chars) denial-of-wallet payload',
    operation: 'create',
    path: '/users/userA/savedReports/NYC-311-2026-BIG',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ownerUid: 'userA',
      ticketId: 'NYC-311-2026-BIG',
      title: 'X'.repeat(5000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning (priorityScore out of 0..100 bounds) on bookmarkedTickets',
    operation: 'update',
    path: '/users/userA/bookmarkedTickets/NYC-311-2026-1001',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      priorityScore: 999,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user subcollection list scraping on bookmarkedTickets',
    operation: 'list',
    path: '/users/userA/bookmarkedTickets',
    actorUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
