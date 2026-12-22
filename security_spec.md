# Security Specification — CCE 2.0 લક્ષ્યજ્ઞાન AI પ્રોફેસર

## 1. Data Invariants
1. All user-specific records live under `/users/{userId}` and its subcollections (`bookmarks`, `notes`, `topicProgress`, `mcqAttempts`, `mockExams`, `descriptiveAnswers`, `studyPlans`).
2. Only the authenticated owner (`request.auth.uid == userId`) with a verified email (`request.auth.token.email_verified == true`) can write or read their own private documents.
3. No document may contain extra/shadow keys beyond those declared in `firebase-blueprint.json`.
4. Immutable owner identifiers (`uid`, `userId`) and `createdAt` server timestamps cannot be modified on update.
5. Every document ID path variable passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`).
6. All `list` rules enforce ownership directly via the bound path wildcard `request.auth.uid == userId` AND `resource.data.userId == request.auth.uid`.
7. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`.
2. Authenticated user `bob` reading `/users/alice` (PII leak attempt).
3. Authenticated user `bob` listing `/users/alice/notes`.
4. User `alice` creating `/users/alice` with `uid: "bob"` (identity spoofing).
5. User `alice` creating `/users/alice` with shadow field `role: "admin"` (privilege escalation).
6. User `alice` creating `/users/alice/notes/bad!id` with invalid characters in path ID.
7. User `alice` creating `/users/alice/notes/n1` with `content` > 25000 chars (resource exhaustion).
8. User `alice` creating `/users/alice/notes/n2` with forged client timestamp `createdAt` != `request.time`.
9. User `alice` updating `/users/alice` to alter immutable `createdAt` or `email`.
10. User `alice` updating `/users/alice/topicProgress/t1` with `accuracyPercent: 150` (out of range).
11. User `alice` with `email_verified: false` writing to `/users/alice/bookmarks/b1`.
12. User `alice` creating `/users/alice/mockExams/m1` with `examStage: "UNKNOWN_STAGE"` (invalid enum).
