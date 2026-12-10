# City Pulse Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection):** `/users/{userId}` contains `email` and `displayName`. Only `request.auth.uid == userId` with `email_verified == true` may read or write `/users/{userId}`. Blanket `isSignedIn()` reads are forbidden.
2. **Master Gate Relational Sync:** Subcollections (`/users/{userId}/savedReports/{reportId}`, `/users/{userId}/bookmarkedTickets/{bookmarkId}`, `/users/{userId}/filterPresets/{presetId}`) require the parent `/users/{userId}` document to exist (`exists(...)`) and `userId == request.auth.uid`.
3. **Immutable Ownership & Timestamps:** `uid`/`ownerUid`, `ticketId`, `scope`, and `createdAt` cannot be modified after creation. `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
4. **Terminal State Locking:** Once a `SavedCitizenReport` reaches `status == 'Resolved'`, client updates to `status` are blocked.
5. **Path & Size Hardening:** All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string enforces explicit `maxLength` bounds from `firebase-blueprint.json`, and `hasOnly` prevents shadow/ghost fields.
6. **Secure List Queries:** Every `allow list` explicitly checks `resource.data.ownerUid == request.auth.uid` in addition to path ownership.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User PII Read:** User B reads `/users/userA` -> `PERMISSION_DENIED`.
2. **Unverified Email Write:** User with `email_verified: false` creates `/users/userA` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection:** User A creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Create:** User A creates `/users/userA/savedReports/rep1` with `ownerUid: "userB"` -> `PERMISSION_DENIED`.
5. **Orphan Subcollection Write:** User A creates `/users/userA/savedReports/rep1` before parent `/users/userA` exists -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery:** User A creates `/users/userA/filterPresets/p1` with `createdAt` in the past (`!= request.time`) -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation:** User A updates `ticketId` or `createdAt` on an existing `savedReports` doc -> `PERMISSION_DENIED`.
8. **Terminal State Bypass:** User A updates `status` from `'Resolved'` back to `'Open'` on a `savedReports` doc -> `PERMISSION_DENIED`.
9. **ID Poisoning:** User A writes `/users/userA/bookmarkedTickets/bad$id..with.spaces` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized String:** User A writes a 5,000-char `title` into `savedReports` (exceeding `maxLength: 200`) -> `PERMISSION_DENIED`.
11. **Value Type Poisoning:** User A updates `priorityScore` on `bookmarkedTickets` to `"high"` (string) or `999` (out of range `0..100`) -> `PERMISSION_DENIED`.
12. **Cross-User Subcollection List Scraping:** User B runs `list` on `/users/userA/bookmarkedTickets` -> `PERMISSION_DENIED`.
