# Security Specification — Mochi Bunny 365-Day Planner

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`/entries`, `/tasks`, `/habits`, `/weeklyPlans`, `/goals`) belongs exclusively to `userId`. Only an authenticated, email-verified user where `request.auth.uid == userId` may write; only the owner (`request.auth.uid == userId`) may read.
2. **Identity Integrity**: `uid` (profile) and `ownerId` (all subcollections) must match `{userId}` and `request.auth.uid` and remain immutable on update.
3. **Strict Schema & No Shadow Fields**: Every `create` enforces `hasAll` + `hasOnly` allowlists. Every `update` wraps `isValid[Entity](incoming(), userId)` AND restricts `diff(existing()).affectedKeys().hasOnly(...)`.
4. **Path ID Hardening**: Single-document operations enforce `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1–128).
5. **Temporal Integrity**: `createdAt == request.time` on create (immutable on update); `updatedAt == request.time` on create and update.
6. **Bounded Strings, Ranges & Arrays**: Every string enforces `min..max` sizes synced with `firebase-blueprint.json`; `recentDateKeys <= 12`, `habits.completedDates <= 366`, `weeklyPlans.topPriorities <= 5`, `goals.progress 0..100`, `entries.waterCups 0..8`.
7. **Period Format Validation**: `dateKey` matches `YYYY-MM-DD`; `weekKey` matches ISO `YYYY-W01..W53`; `goals.periodKey` matches `YYYY` (year) or `YYYY-MM` (month).
8. **Secure Queries**: Every `allow list` verifies `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. Red Team Payload Matrix
1. Unauthenticated read of `/users/alice/goals/g1` -> `PERMISSION_DENIED`.
2. Cross-user write to `/users/alice/weeklyPlans/2026-W53` -> `PERMISSION_DENIED`.
3. Owner spoofing (`ownerId: "alice"`) under `/users/bob/entries/2026-12-28` -> `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) on `/users/bob` -> `PERMISSION_DENIED`.
5. Unverified email write attempt -> `PERMISSION_DENIED`.
6. Forged `weekKey: "2026-W99"` -> `PERMISSION_DENIED`.
7. Invalid `goals.periodKey: "2026-13"` -> `PERMISSION_DENIED`.
8. Out-of-range `goals.progress: 150` -> `PERMISSION_DENIED`.
9. Oversized `entries.note` (50k chars) -> `PERMISSION_DENIED`.
10. Unbounded `weeklyPlans.topPriorities` (6 items) -> `PERMISSION_DENIED`.
11. Unbounded `recentDateKeys` (13 dates) -> `PERMISSION_DENIED`.
12. Mutating immutable `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
