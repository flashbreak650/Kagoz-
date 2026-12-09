# Security Specification (`firestore.rules`)

## Data Invariants
1. **Default Deny**: All paths outside explicit matches are denied by `match /{document=**} { allow read, write: if false; }`.
2. **Owner Isolation & PII Separation**:
   - Private profile PII (`email`, `displayName`) and synchronized settings live strictly under `/users/{userId}/private/profile`, readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
   - Notes under `/users/{userId}/notes/{noteId}` belong strictly to `ownerId == request.auth.uid == userId` with `id == noteId`.
3. **Immutable Ownership & Timestamps**:
   - `ownerId` and `createdAt` cannot be modified after creation.
   - `createdAt == request.time` on creation and `updatedAt == request.time` on both creation and update.
4. **Strict Payload Keys & Bounds**:
   - Every string field enforces `.size()` limits matching `firebase-blueprint.json`.
   - Every create checks `keys().hasAll(...)` and `keys().hasOnly(...)`.
   - Every update uses `affectedKeys().hasOnly(...)` combined with `isValidProfile` / `isValidNote`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/u1/notes/n1` -> PERMISSION_DENIED
2. Unverified email (`email_verified: false`) create on `/users/u1/notes/n1` -> PERMISSION_DENIED
3. Cross-user read (`auth.uid = 'u2'`) on `/users/u1/notes/n1` -> PERMISSION_DENIED
4. Cross-user list (`auth.uid = 'u2'`) on `/users/u1/notes` -> PERMISSION_DENIED
5. Identity spoofing create (`auth.uid = 'u1'`, payload `ownerId = 'u2'`) -> PERMISSION_DENIED
6. Path ID mismatch create (`noteId = 'a'`, payload `id = 'b'`) -> PERMISSION_DENIED
7. Oversized `noteId` (> 128 chars) or invalid characters in ID -> PERMISSION_DENIED
8. Shadow field injection (`ghostAdmin: true` on profile or note) -> PERMISSION_DENIED
9. Oversized `body` (> 120000 chars) or `title` (> 300 chars) -> PERMISSION_DENIED
10. Client-forged `createdAt` or `updatedAt` (`!= request.time`) -> PERMISSION_DENIED
11. Mutating immutable `ownerId` or `createdAt` during update -> PERMISSION_DENIED
12. Accessing private doc other than `'profile'` under `/users/{userId}/private/{docId}` -> PERMISSION_DENIED
