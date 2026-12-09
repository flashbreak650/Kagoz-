// Reference security test matrix for KAGOZ Firestore rules (Dirty Dozen invariants)
export const DIRTY_DOZEN_CASES = [
  '1. Reject unauthenticated read/write across all collections',
  '2. Reject writes when email_verified is false',
  '3. Reject cross-user get on /users/{otherUid}/notes/{noteId}',
  '4. Reject cross-user list on /users/{otherUid}/notes',
  '5. Reject create when payload.ownerId !== request.auth.uid',
  '6. Reject create when payload.id !== noteId path segment',
  '7. Reject document IDs violating ^[a-zA-Z0-9_\\-]+$ or > 128 chars',
  '8. Reject unknown/ghost fields via keys().hasOnly() and affectedKeys().hasOnly()',
  '9. Reject oversized note title (>300) or body (>120000)',
  '10. Reject client timestamps when createdAt/updatedAt !== request.time',
  '11. Reject updates attempting to change immutable ownerId or createdAt',
  '12. Reject private subcollection docs where docId !== "profile"',
] as const;
