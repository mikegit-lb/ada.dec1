# Phase 4: Parent & Teacher Portal, Offline Sync Queue & Production Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the authenticated Parent & Teacher Portal (`/dashboard`) with full student analytics, remote speaking playback and sticker feedback, Focus Topic assignments, Real-Life Reward Milestones, device pairing, invite management, CSV/printable reports, IndexedDB Wi-Fi drop resilience, and production security/deployment hardening for Vercel + Neon.

**Architecture:** Dedicated adult App Router layout (`/dashboard/**`) completely isolated from the student shell; guardian-scoped `/api/dashboard/**` routes enforcing `requireAdult` + `assertCanAccessStudent` + `canPerformAction`; client-side IndexedDB retry outbox (`src/lib/offline-queue.ts`) wrapping attempt, SRS, and recording submissions; login/PIN brute-force throttling; CSV formula neutralization; and full verification + Vercel/Neon deployment runbook.

**Tech Stack:** Next.js 15, React 19, TypeScript (strict), Tailwind CSS v4, Drizzle ORM (Phase 1 schema), Zod `^3.24.2`, IndexedDB, Vitest `^3.2.0`, `@testing-library/react`, Playwright (optional E2E smoke).

**Spec:** [docs/superpowers/specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md](../specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md)

## Global Constraints

- Every `/api/dashboard/**` endpoint MUST verify an authenticated adult session AND `assertCanAccessStudent(db, actor, studentId)` before reading or mutating any student data.
- Student sessions (`actor.kind === 'student'`) MUST be rejected with `403` on every `/api/dashboard/**` route and redirected to `/` if navigating to `/dashboard`.
- Adult feedback on a speaking recording (sticker + note + bonus stars) must be idempotent/bounded (max 20 bonus stars per recording, never double-credited on edit) and still readable after the 10-day audio blob expiry.
- Exported CSV reports must neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`) and quote fields safely.
- Auth endpoints (`/api/auth/login`, `/api/auth/student-login`, `/api/auth/register`) must rate-limit repeated failed attempts to protect 4-digit kid PINs and adult passwords.

## Review Focus

1. **Double-awarding bonus stars when an adult edits a speaking feedback note:** Updating a recording's note after already awarding 10 bonus stars must only add the positive delta (or keep stars unchanged) and never credit 10 stars a second time (pinned in Task 2).
2. **CSV formula injection in reflection text or display names:** A student name or reading reflection starting with `=cmd|'/C calc'!A0` or `+SUM(A1)` must be safely neutralized in `GET /api/dashboard/students/[studentId]/export.csv` (pinned in Task 3).
3. **Wi-Fi drop mid-session with mixed attempt + recording queue:** Queueing 3 attempts and 1 voice recording while offline, then firing `online` when the first flush partially fails (500 on item 2), must remove only succeeded items and retry remaining items without duplicating already-synced events (pinned in Task 5).
4. **Brute-forcing a 4-digit kid PIN:** Exceeding 5 failed attempts within 15 minutes for a `(studentCode, ip)` pair must return `429 Too Many Requests` with `Retry-After` (pinned in Task 6).
5. **Student attempting to access `/dashboard` or `/api/dashboard/**`:** A logged-in student cookie hitting `/dashboard` must redirect to `/` and hitting `/api/dashboard/students` must return `403` (pinned in Task 1 & Task 4).

---

## File Structure

- `src/lib/dashboard-service.ts` — Pure/injectable Neon queries and mutations for adult portal (overview KPIs, 40-unit grammar heatmap, mistakes log, 500-word SRS breakdown & tricky words, speaking review + delta-safe bonus star feedback, assignments, reward milestones, student creation, PIN reset, invite codes).
- `src/lib/csv-export.ts` — Safe RFC 4180 CSV serializer with formula-injection neutralization (`serializeProgressCsv`).
- `src/app/api/dashboard/students/route.ts` — `GET` linked students, `POST` create new student profile + link guardian.
- `src/app/api/dashboard/students/[studentId]/overview/route.ts` — `GET` full analytics payload (Overview, Grammar 40-unit grid, 500-word 25-set stats + tricky words, Readings + reflections, Recordings with days-until-expiry, Assignments, Reward Milestones).
- `src/app/api/dashboard/students/[studentId]/mistakes/route.ts` — `GET` paginated/filterable mistake log (`topicType`, `topicId`, `limit`).
- `src/app/api/dashboard/students/[studentId]/recordings/[recordingId]/feedback/route.ts` — `POST` save adult sticker + feedback note + delta-safe bonus stars (`0..20`).
- `src/app/api/dashboard/students/[studentId]/assignments/route.ts` & `[assignmentId]/route.ts` — `POST` pin Focus Topic, `DELETE` remove assignment.
- `src/app/api/dashboard/students/[studentId]/rewards/route.ts` & `[rewardId]/route.ts` — `POST` create Real-Life Reward Milestone, `PATCH` mark claimed, `DELETE` remove.
- `src/app/api/dashboard/students/[studentId]/pin/route.ts` — `POST` reset student's 4-digit PIN (invalidating old PIN).
- `src/app/api/dashboard/invites/route.ts` — `POST` generate 7-day single-use `parent` or `teacher` invite code linked to a student.
- `src/app/api/dashboard/students/[studentId]/export.csv/route.ts` — `GET` downloadable safe CSV progress report.
- `src/app/dashboard/layout.tsx`, `src/app/dashboard/page.tsx` — Adult-only portal shell (redirects non-adults) with Student Switcher and all 6 tabs.
- `src/components/dashboard/` — `OverviewTab.tsx`, `GrammarMistakesTab.tsx`, `VocabTrackerTab.tsx`, `SpeakingReviewTab.tsx`, `ReadingReflectionsTab.tsx`, `FocusRewardsTab.tsx`, `PrintableReport.tsx`.
- `src/lib/offline-queue.ts`, `src/components/student/SyncStatusPill.tsx` — IndexedDB Wi-Fi drop retry queue for attempts, SRS reviews, and speaking recordings + unobtrusive student sync pill.
- `src/lib/rate-limit.ts` — Sliding-window rate limiter wired into `/api/auth/login`, `/api/auth/student-login`, and `/api/auth/register`.
- `next.config.ts` (security headers), `README.md`, `docs/DEPLOY-VERCEL-NEON.md` — Hardening & production deployment documentation.

---

### Task 1: Dashboard Analytics & Student Management Service + Core Read/Create APIs

**Files:**
- Create: `src/lib/dashboard-service.ts`, `src/app/api/dashboard/students/route.ts`, `src/app/api/dashboard/students/[studentId]/overview/route.ts`, `src/app/api/dashboard/students/[studentId]/mistakes/route.ts`
- Test: `tests/unit/dashboard-read-api.test.ts`

**Interfaces:**
- Consumes: `src/db/schema.ts`, `src/lib/auth/rbac.ts`, `GRAMMAR_UNITS`, `VOCAB_SETS`, `VOCAB_WORDS`, `READING_PASSAGES`, `SPEAKING_LADDERS`, `evaluateCertificates`
- Produces:
  - `listGuardianStudents(db, userId: string): Promise<StudentSummary[]>`
  - `createStudentForGuardian(db, actor, input: { displayName: string; pin: string }): Promise<{ studentId: string; studentCode: string }>`
  - `getStudentDashboardOverview(db, studentId: string, now?: Date): Promise<DashboardOverview>` (includes `a1Percent`, `a2Percent`, `wordsMastered`, `wordsInProgress`, `streakDays`, `weeklyActivityMinutes`, `unreviewedRecordingsCount`, `grammarGrid[40]`, `vocabSets[25]`, `trickyWords[]`, `recordings[]` with `daysRemaining` & `audioExpired`, `readings[]`, `assignments[]`, `rewardMilestones[]`, `certificates`)
  - `getStudentMistakes(db, studentId: string, filters: { topicType?: string; topicId?: string; limit?: number }): Promise<MistakeEntry[]>`
  - `GET /api/dashboard/students`, `POST /api/dashboard/students`, `GET /api/dashboard/students/[studentId]/overview`, `GET /api/dashboard/students/[studentId]/mistakes`

- [ ] **Step 1: Write failing tests for guardian scoping, student-cookie rejection (`403`), and overview KPI calculations**

Create `tests/unit/dashboard-read-api.test.ts` testing:
1. Student cookie calling `GET /api/dashboard/students` receives `403`. *(Pins Review Focus #5)*
2. Adult calling `GET /api/dashboard/students/[otherFamilyStudentId]/overview` receives `403`.
3. `getStudentDashboardOverview` computes exact A1/A2 completion percentages, counts `unreviewedRecordingsCount`, triggers opportunistic `purgeExpiredRecordings`, sets `audioExpired: true` on deleted/expired recordings, and ranks `trickyWords` by `wrongCount DESC`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/dashboard-read-api.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/dashboard-service.ts` (read + create functions) and the 3 route handlers**

Generate readable unique student codes (e.g., `ADA-4821`), hash the 4-digit PIN with `hashSecret`, and insert both `students` and `studentGuardians` atomically in a transaction.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/dashboard-read-api.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/dashboard-service.ts src/app/api/dashboard/students tests/unit/dashboard-read-api.test.ts
git commit -m "feat: add guardian-scoped dashboard overview, mistakes, and student management APIs"
```

---

### Task 2: Speaking Feedback (Delta-Safe Bonus Stars), Focus Assignments, Rewards, PIN Reset & Invite APIs

**Files:**
- Modify: `src/lib/dashboard-service.ts`
- Create: `src/app/api/dashboard/students/[studentId]/recordings/[recordingId]/feedback/route.ts`, `src/app/api/dashboard/students/[studentId]/assignments/route.ts`, `src/app/api/dashboard/students/[studentId]/assignments/[assignmentId]/route.ts`, `src/app/api/dashboard/students/[studentId]/rewards/route.ts`, `src/app/api/dashboard/students/[studentId]/rewards/[rewardId]/route.ts`, `src/app/api/dashboard/students/[studentId]/pin/route.ts`, `src/app/api/dashboard/invites/route.ts`
- Test: `tests/unit/dashboard-mutations.test.ts`

**Interfaces:**
- Consumes: `src/lib/dashboard-service.ts`, `src/lib/auth/rbac.ts`, `src/lib/auth/crypto.ts`
- Produces:
  - `submitSpeakingFeedback(db, actor, studentId, recordingId, input: { sticker: string; note: string; bonusStars: number }): Promise<{ recordingId: string; starsAdded: number }>` (`bonusStars` clamped `0..20`; computes `delta = Math.max(0, bonusStars - existing.bonusStarsAwarded)`, increments `students.starsBalance` & `totalStarsEarned` by `delta` inside transaction, sets `feedbackSeenByStudent = false`, `reviewedAt = now`)
  - `createFocusAssignment`, `deleteFocusAssignment`
  - `createRewardMilestone`, `claimRewardMilestone`, `deleteRewardMilestone`
  - `resetStudentPin` (validates `/^\d{4}$/`, updates `pinHash`)
  - `createAdultInviteCode(db, actor, input: { studentId: string; role: 'parent' | 'teacher' }): Promise<{ code: string; expiresAt: Date }>` (7-day TTL)

- [ ] **Step 1: Write failing tests for delta-safe bonus stars, Focus assignments, Reward claiming, PIN reset, and invite codes**

Create `tests/unit/dashboard-mutations.test.ts` testing:
1. Submitting feedback with `bonusStars: 10` adds `10` stars; editing the note later with `bonusStars: 10` adds `0` extra stars; raising to `15` adds only `5` extra stars; `bonusStars: 25` is rejected (`400`). *(Pins Review Focus #1)*
2. Creating a Focus assignment validates `(topicType, topicId)` against the actual curriculum registries (`GRAMMAR_UNITS`, `VOCAB_SETS`, `READING_PASSAGES`, `SPEAKING_LADDERS`).
3. Claiming a Real-Life Reward Milestone stamps `claimedAt` and prevents claiming when `student.totalStarsEarned < milestone.targetStars` (unless `force: true` override from parent).
4. `createAdultInviteCode` verifies guardian access to `studentId` and returns a 7-day code usable once by Task 4 of Phase 1 (`POST /api/auth/register`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/dashboard-mutations.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement mutation helpers in `src/lib/dashboard-service.ts` and the 7 route handlers**

Wrap every multi-table write in `db.transaction(...)` and validate all payloads with Zod.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/dashboard-mutations.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/dashboard-service.ts src/app/api/dashboard tests/unit/dashboard-mutations.test.ts
git commit -m "feat: add speaking feedback, Focus assignments, reward milestones, PIN reset, and invites"
```

---

### Task 3: Safe CSV Export & Printable Progress Report

**Files:**
- Create: `src/lib/csv-export.ts`, `src/app/api/dashboard/students/[studentId]/export.csv/route.ts`, `src/components/dashboard/PrintableReport.tsx`
- Test: `tests/unit/csv-export.test.ts`

**Interfaces:**
- Consumes: `DashboardOverview` from `src/lib/dashboard-service.ts`
- Produces:
  - `escapeCsvCell(value: string | number | boolean | null | undefined): string` (neutralizes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`, escapes embedded quotes, wraps in `"..."`)
  - `serializeProgressCsv(overview: DashboardOverview): string`
  - `GET /api/dashboard/students/[studentId]/export.csv` (`Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="luna-progress-<code>.csv"`, `Cache-Control: private, no-store`)
  - `<PrintableReport overview={...} />` (`@media print` clean summary for teachers/parents)

- [ ] **Step 1: Write failing tests for CSV escaping and formula-injection neutralization**

Create `tests/unit/csv-export.test.ts` testing:
1. `escapeCsvCell("=SUM(A1:A5)")` → `"'=SUM(A1:A5)"`, `escapeCsvCell("+1+1")` → `"'+1+1"`, `escapeCsvCell("@evil")` → `"'@evil"`, and cells containing commas/quotes/newlines serialize per RFC 4180. *(Pins Review Focus #2)*
2. `serializeProgressCsv` includes summary metadata, all 40 grammar units, all 25 vocab sets, and recent mistakes safely.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/csv-export.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/csv-export.ts`, CSV route handler, and `PrintableReport.tsx`**

Ensure zero `dangerouslySetInnerHTML` anywhere in report rendering.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/csv-export.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/csv-export.ts src/app/api/dashboard/students/\[studentId\]/export.csv src/components/dashboard/PrintableReport.tsx tests/unit/csv-export.test.ts
git commit -m "feat: add formula-safe CSV export and printable progress report"
```

---

### Task 4: Parent & Teacher Portal UI (`/dashboard` — All 6 Tabs)

**Files:**
- Create: `src/app/dashboard/layout.tsx`, `src/app/dashboard/page.tsx`, `src/components/dashboard/DashboardClient.tsx`, `src/components/dashboard/OverviewTab.tsx`, `src/components/dashboard/GrammarMistakesTab.tsx`, `src/components/dashboard/VocabTrackerTab.tsx`, `src/components/dashboard/SpeakingReviewTab.tsx`, `src/components/dashboard/ReadingReflectionsTab.tsx`, `src/components/dashboard/FocusRewardsTab.tsx`
- Test: `tests/unit/dashboard-ui.test.tsx`

**Interfaces:**
- Consumes: `/api/dashboard/**`, `/api/auth/pair`, `/api/recordings/[id]/audio`, `DELETE /api/recordings/[id]`, `getCurrentActor`
- Produces:
  - Server-guarded `/dashboard/layout.tsx` redirecting unauthenticated users to `/login` and student sessions to `/`
  - Complete adult portal UI with Student Switcher + 6 tabs:
    1. **Overview** (A1% & A2% meters, Words Mastered / 500, Streak, Weekly Activity, Unreviewed Speaking Clips badge)
    2. **Grammar & Mistakes** (40-unit color-coded A1–A2 mastery grid + filterable mistake table)
    3. **500 Words** (25-set progress bars, SRS Box 1–5 chart, Tricky Words list)
    4. **Speaking Review** (audio player pointing to `/api/recordings/[id]/audio`, *"Deletes in X days"* countdown badge, *"Audio expired after 10 days"* state preserving achievements, Delete Audio button, Sticker + Bonus Stars + Note cheer form)
    5. **Reading & Writing** (24-passage completion status + saved reflection responses)
    6. **Focus & Rewards** (pin/unpin Focus Topics, create/claim Real-Life Reward Milestones, one-click "Pair Child's Device" link copy, reset 4-digit PIN, create Parent/Teacher Invite Code, Add Student form, Print Report & Download CSV)

- [ ] **Step 1: Write failing tests for `/dashboard` student-role guard and Speaking Review / Focus tab UI**

Create `tests/unit/dashboard-ui.test.tsx` testing:
1. Dashboard guard redirects when `actor.kind === 'student'` (to `/`) or `actor === null` (to `/login`). *(Pins Review Focus #5)*
2. `<SpeakingReviewTab />` renders `<audio src="/api/recordings/rec-1/audio" />` and *"Deletes in 8 days"* for active clips, renders *"Audio expired after 10 days"* (without broken `<audio>`) while still displaying saved feedback note & sticker for expired clips, and submits sticker + note + bonus stars cleanly.
3. `<FocusRewardsTab />` renders Focus Topics, Reward Milestones, Pair Device action, and CSV download link.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/dashboard-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `/dashboard/layout.tsx`, `/dashboard/page.tsx`, and all 6 dashboard tab components**

Keep adult portal styling crisp, calm, readable, and mobile-friendly (distinct from the playful kid UI so parents/teachers can inspect progress effortlessly on a phone or laptop).

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/dashboard-ui.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard src/components/dashboard tests/unit/dashboard-ui.test.tsx
git commit -m "feat: add full 6-tab Parent and Teacher Portal UI with speaking review and controls"
```

---

### Task 5: IndexedDB Wi-Fi Drop Retry Outbox & Student Sync Pill

**Files:**
- Create: `src/lib/offline-queue.ts`, `src/components/student/SyncStatusPill.tsx`
- Modify: `src/components/student/StudentTopBar.tsx`, `src/app/learn/grammar/[slug]/page.tsx`, `src/app/learn/vocab/[setId]/page.tsx`, `src/components/speaking/SpeakingLadderPlayer.tsx` (route submissions through `enqueueAndFlush`)
- Test: `tests/unit/offline-queue.test.ts`

**Interfaces:**
- Consumes: `POST /api/student/attempts`, `POST /api/student/vocab-review`, `POST /api/recordings`
- Produces:
  - `type OutboxItem = { id: string; kind: 'attempts' | 'vocab_review' | 'recording'; payload: unknown; createdAt: number; attempts: number }`
  - `enqueueOutboxItem(item: OutboxItem, store?: OutboxStore): Promise<void>`
  - `flushOutbox(sender: OutboxSender, store?: OutboxStore): Promise<{ flushed: number; remaining: number }>` (removes ONLY items that returned 2xx or 409/duplicate; keeps failed 5xx/network items in order for retry)
  - `useOfflineSync()` hook attaching `window` `online` + `visibilitychange` auto-flush listeners
  - `<SyncStatusPill />` showing subtle kid-friendly *"☁️ Saved"* / *"📡 Saving when Wi-Fi returns..."* pill in the student top bar

- [ ] **Step 1: Write failing tests for partial flush failure, idempotent retry, and mixed attempt + recording queue**

Create `tests/unit/offline-queue.test.ts` testing:
1. Queueing 2 attempt batches + 1 recording where item 1 succeeds (200), item 2 fails (500), and item 3 succeeds (201) removes items 1 & 3 and leaves ONLY item 2 in the queue.
2. Subsequent `flushOutbox` when network recovers sends item 2 and empties the queue (`remaining: 0`). *(Pins Review Focus #3)*
3. Permanent validation rejection (`400`/`413`) quarantines/drops the malformed item after logging instead of blocking all subsequent queued items forever.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/offline-queue.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/offline-queue.ts`, `SyncStatusPill.tsx`, and wire Grammar, Vocab, and Speaking submissions**

Use a clean injectable `OutboxStore` interface (`IndexedDbOutboxStore` in browser + `MemoryOutboxStore` in tests/SSR) so it works safely during SSR and tests cleanly in Vitest.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/offline-queue.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/offline-queue.ts src/components/student src/app/learn tests/unit/offline-queue.test.ts
git commit -m "feat: add IndexedDB Wi-Fi drop retry outbox and student sync indicator"
```

---

### Task 6: Security Hardening (Rate Limiting, Headers), Full Verification & Deployment Guide

**Files:**
- Create: `src/lib/rate-limit.ts`, `docs/DEPLOY-VERCEL-NEON.md`, `tests/unit/rate-limit.test.ts`
- Modify: `src/app/api/auth/login/route.ts`, `src/app/api/auth/student-login/route.ts`, `src/app/api/auth/register/route.ts`, `next.config.ts`, `README.md`, `package.json` (add `"check:all": "npm run validate:content && npm run typecheck && npm test && npm run build"`)
- Test: `tests/unit/rate-limit.test.ts`

**Interfaces:**
- Consumes: Phase 1–4 routes and config
- Produces:
  - `checkRateLimit(key: string, opts: { maxAttempts: number; windowMs: number; now?: number }): { allowed: boolean; retryAfterSec: number }` (5 failed attempts / 15 min on `/api/auth/student-login` & `/api/auth/login`)
  - Security headers in `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=()`
  - Complete Vercel + Neon deployment & env-var guide in `docs/DEPLOY-VERCEL-NEON.md` (covering Neon project creation, `npx drizzle-kit migrate`, `npm run db:seed`, Vercel env vars `DATABASE_URL`, `BOOTSTRAP_ADMIN_SECRET`, `CRON_SECRET`, verifying the daily 10-day recording cleanup cron, and switching DNS/links from old `gh-pages`)

- [ ] **Step 1: Write failing tests for 4-digit PIN brute-force rate limiting and security headers**

Create `tests/unit/rate-limit.test.ts` testing:
1. 5 failed attempts for `student-login:ADA-2026:127.0.0.1` within 15 min are allowed; 6th returns `{ allowed: false, retryAfterSec > 0 }` → route responds `429` with `Retry-After` header. *(Pins Review Focus #4)*
2. After the 15-minute window elapses, attempts are allowed again; successful login resets the failure counter for that key.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/rate-limit.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/rate-limit.ts`, wire auth routes, add security headers in `next.config.ts`, update `README.md`, and write `docs/DEPLOY-VERCEL-NEON.md`**

Make sure `Permissions-Policy: microphone=(self)` explicitly allows same-origin microphone access for the Speaking Studio while blocking camera/geolocation!

- [ ] **Step 4: Run complete end-to-end verification (`npm run check:all`)**

Run: `npm run check:all`
Expected:
- `npm run validate:content` → 40 A1–A2 grammar units, 500 unique everyday words across 25 sets, 24 reading passages, 20 speaking ladders (100 prompts), ≥48 stickers, 24 brain breaks all PASS.
- `npm run typecheck` → zero TypeScript errors.
- `npm test` → 100% of unit, API, security, RBAC, SRS, retention, and UI tests PASS.
- `npm run build` → clean Next.js 15 production build.

- [ ] **Step 5: Commit**

```bash
git add src/lib/rate-limit.ts src/app/api/auth next.config.ts package.json README.md docs/DEPLOY-VERCEL-NEON.md tests/unit/rate-limit.test.ts
git commit -m "chore: add auth rate limiting, security headers, check:all script, and Vercel/Neon deploy guide"
```
