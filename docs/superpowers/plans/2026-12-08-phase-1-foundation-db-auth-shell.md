# Phase 1: Foundation, Neon Database, Auth & Student Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Archive v2 safely, scaffold the Next.js 15 + TypeScript + Tailwind v4 app at the repository root, stand up the 15-table Drizzle/Neon Postgres schema, build secure adult + kid PIN/pairing authentication and private audio storage with 10-day hard deletion, migrate existing neural MP3 clips, and ship the student home shell.

**Architecture:** Unified Next.js 15 App Router project backed by Neon Serverless Postgres (`drizzle-orm/neon-serverless` with `pg` fallback for local Postgres), custom DB-backed `scrypt` + SHA-256 `HttpOnly` cookie sessions, a pluggable `AudioStorage` adapter (`NeonAudioStorage` + `FsAudioStorage` for dev/tests), and a kid-friendly student shell separated completely from `/dashboard` adult routes.

**Tech Stack:** Next.js `^15.5.0` (App Router), React `^19.0.0`, TypeScript (strict), Tailwind CSS `^4.3.5` (`@tailwindcss/postcss`), Drizzle ORM `^0.45.4`, `drizzle-kit ^0.31.11`, `@neondatabase/serverless ^1.2.2`, `pg ^8.13.1`, `zod ^3.24.2`, `lucide-react ^1.89.0`, Vitest `^3.2.0`, `@testing-library/react ^16.3.0`.

**Spec:** [docs/superpowers/specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md](../specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md)

## Global Constraints

- Tag the existing v2 commit as `v2-static-archive` before modifying root files; never touch the `gh-pages` branch.
- Zero adult settings, login forms, or admin strings on student screens (`/`, `/learn/**`).
- Every child voice recording must be strictly private (streamed only via authenticated ownership/guardian check) and auto-deleted after 10 days (`expires_at = created_at + 10 days`), while preserving student progress, stars, XP, and adult notes.
- Strict TypeScript (`"strict": true`, no `any` in `src/`).
- All 830×2 existing neural MP3 clips (`en-US-AvaNeural`, `en-US-AndrewNeural`) must be preserved in `public/audio/` with `public/audio/manifest.json` and browser `speechSynthesis` fallback when a clip is absent.
- Password & PIN verification must use `crypto.scrypt` + `crypto.timingSafeEqual`; session tokens and pairing tokens must be stored SHA-256 hashed in Postgres.

## Review Focus

1. **Expired or already-used 15-minute device pairing token:** Opening `/pair/[token]` with an expired or reused token must return 410/400 and never issue a student session cookie (pinned in Task 4).
2. **Cross-family authorization leak:** A signed-in parent or teacher calling a student-scoped helper or `/api/recordings/[id]/audio` for an unlinked `student_id` must receive `403 Forbidden` (pinned in Task 3 & Task 5).
3. **Bytea hex/Uint8Array round-trip on Neon vs local `pg`:** Storing and reading a binary WebM/MP4 buffer through Drizzle's custom `bytea` column must return byte-for-byte identical `Buffer` data regardless of driver encoding (pinned in Task 2).
4. **Oversized or wrong-MIME voice upload:** Uploading a clip > 2 MB or > 60,000 ms or non-`audio/webm|audio/mp4|audio/ogg` MIME type must be rejected with `400`/`413` before writing to storage (pinned in Task 5).
5. **10-day audio cleanup preserves achievement:** Running `purgeExpiredRecordings(now)` must hard-delete expired `speaking_audio_blobs` and stamp `audio_deleted_at`, while leaving `speaking_recordings` metadata, `adult_feedback_note`, `adult_sticker`, and `bonus_stars_awarded` intact (pinned in Task 5).

---

## File Structure

- `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `drizzle.config.ts`, `.env.example` — Root Next.js 15, Tailwind v4, Vitest, and Drizzle configuration.
- `public/audio/**` — Migrated existing neural MP3 clips + `public/audio/manifest.json`.
- `src/db/custom-types.ts` — Custom Drizzle `bytea` column type supporting `Buffer`, `Uint8Array`, and Postgres `\x` hex strings.
- `src/db/schema.ts` — All 15 Neon Postgres tables & Drizzle relations.
- `src/db/index.ts` — `getDb()` singleton supporting Neon Serverless `Pool` (`DATABASE_URL`) and local `pg` `Pool` (`DATABASE_DRIVER=pg`).
- `src/db/seed.ts` — Idempotent CLI seed script (`npm run db:seed`) creating initial teacher/parent + Ada student profile from env vars.
- `src/lib/auth/crypto.ts` — `hashSecret`, `verifySecret`, `generateOpaqueToken`, `hashToken`.
- `src/lib/auth/session.ts` — DB session CRUD (`createAdultSession`, `createStudentSession`, `getCurrentActor`, `destroySession`, cookie helpers).
- `src/lib/auth/rbac.ts` — `requireAdult`, `requireStudent`, `assertCanAccessStudent`, `canPerformAction` (enforces Section 7.2 matrix).
- `src/lib/audio-storage.ts` — `AudioStorage` interface, `NeonAudioStorage`, `FsAudioStorage`, `getAudioStorage()`, `validateAudioUpload()`, `purgeExpiredRecordings()`.
- `src/lib/voice-assist.ts` — Client/universal audio playback helper (`playPhrase`, `resolveAudioClip`, speed `0.75 | 0.9 | 1`, voice `'female' | 'male'`, `speechSynthesis` fallback).
- `src/app/api/health/route.ts` — `GET /api/health` checking app + DB connectivity.
- `src/app/api/auth/register/route.ts` — `POST /api/auth/register` (bootstrap secret OR valid `invite_codes` token).
- `src/app/api/auth/login/route.ts` — `POST /api/auth/login` (adult email + password).
- `src/app/api/auth/logout/route.ts` — `POST /api/auth/logout`.
- `src/app/api/auth/student-login/route.ts` — `POST /api/auth/student-login` (`studentCode` + 4-digit `pin`).
- `src/app/api/auth/pair/route.ts` & `src/app/pair/[token]/route.ts` — Adult generates 15-min single-use pairing link; child opens link to receive 30-day sliding `HttpOnly` cookie.
- `src/app/api/recordings/route.ts` & `src/app/api/recordings/[id]/audio/route.ts` & `src/app/api/recordings/[id]/route.ts` — Authenticated upload, private streaming, manual delete.
- `src/app/api/cron/cleanup-recordings/route.ts` — `POST /api/cron/cleanup-recordings` (`CRON_SECRET`-protected daily 10-day purge).
- `src/components/luna/LunaMascot.tsx` — Expressive SVG mascot (`happy | thinking | celebrating | sleepy | cheering`).
- `src/components/student/StudentTopBar.tsx` — Stars, streak flame, Turkish Helper (`🇹🇷 Yardım`) toggle, Voice & Speed toggles, Demo badge if unauthenticated.
- `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/play-login/page.tsx`, `src/app/login/page.tsx` — Root shell, playful student home hub, kid PIN login, adult login.

---

### Task 1: Archive v2, Scaffold Next.js 15 + Tailwind v4 + Vitest & Migrate Audio Assets

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/api/health/route.ts`
- Move: `assets/audio/**` → `public/audio/**`
- Remove legacy root files after tagging: `index.html`, `sw.js`, `manifest.webmanifest`, `debug-sections.cjs`, `assets/css/**`, `assets/js/**`, `backend/**`, `tests/*.test.cjs`, `scripts/validate.js`, `scripts/review-sheet.cjs`, `scripts/content-check.cjs`, `scripts/approve-content.cjs`, `scripts/deploy-pages.cjs`
- Test: `tests/unit/health.test.ts`

**Interfaces:**
- Consumes: Existing `assets/audio/en-US-AvaNeural/*.mp3`, `assets/audio/en-US-AndrewNeural/*.mp3`, `assets/audio/manifest.json`
- Produces:
  - `GET /api/health` returning `{ ok: true, service: 'luna-v3' }` (200)
  - `public/audio/manifest.json` with paths rewritten from `assets/audio/...` to `/audio/...`
  - Working scripts: `npm run dev`, `npm run build`, `npm run typecheck`, `npm test`

- [ ] **Step 1: Tag v2 safely before any file changes**

Run: `git tag -a v2-static-archive -m "Archive v2 static A1 PWA before v3 Next.js rebuild"`
Expected: Tag `v2-static-archive` created cleanly (`git tag -l v2-static-archive` prints `v2-static-archive`).

- [ ] **Step 2: Move neural MP3 audio assets to `public/audio/` and rewrite manifest prefixes**

Move `assets/audio/en-US-AvaNeural`, `assets/audio/en-US-AndrewNeural`, and `assets/audio/manifest.json` into `public/audio/`. Rewrite every value in `public/audio/manifest.json` from `assets/audio/...` to `/audio/...` (keeping `scripts/build-audio.py` in `scripts/` for later updates). Remove legacy v2 root/frontend/backend files listed above.

- [ ] **Step 3: Write failing test for audio manifest integrity & health route**

Create `tests/unit/health.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GET } from '@/app/api/health/route';

describe('foundation health & migrated audio', () => {
  it('returns ok payload from GET /api/health', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ ok: true, service: 'luna-v3' });
  });

  it('serves all 830x2 migrated neural MP3 clips under public/audio', () => {
    const manifestPath = path.join(process.cwd(), 'public/audio/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, Record<string, string>>;
    expect(Object.keys(manifest['en-US-AvaNeural'])).toHaveLength(830);
    expect(Object.keys(manifest['en-US-AndrewNeural'])).toHaveLength(830);
    const samplePath = Object.values(manifest['en-US-AvaNeural'])[0];
    expect(samplePath.startsWith('/audio/')).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), 'public', samplePath))).toBe(true);
  });
});
```

- [ ] **Step 4: Scaffold Next.js 15, TypeScript, Tailwind v4, Vitest, and install dependencies**

Create `package.json` with pinned deps (`next ^15.5.0`, `react ^19.0.0`, `react-dom ^19.0.0`, `drizzle-orm ^0.45.4`, `@neondatabase/serverless ^1.2.2`, `pg ^8.13.1`, `zod ^3.24.2`, `lucide-react ^1.89.0`; devDeps: `typescript ^5.8.0`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/pg`, `tailwindcss ^4.3.5`, `@tailwindcss/postcss ^4.3.5`, `drizzle-kit ^0.31.11`, `vitest ^3.2.0`, `@vitejs/plugin-react`, `@testing-library/react ^16.3.0`, `@testing-library/jest-dom`, `jsdom ^26.0.0`, `tsx ^4.19.0`), `tsconfig.json` (`strict: true`, `@/*` → `./src/*`), `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example` (`DATABASE_URL`, `DATABASE_DRIVER`, `BOOTSTRAP_ADMIN_SECRET`, `CRON_SECRET`, `AUDIO_STORAGE_DRIVER`), `src/app/globals.css` (`@import "tailwindcss";`), `src/app/layout.tsx`, and `src/app/api/health/route.ts`.

Run: `npm install`

- [ ] **Step 5: Run tests, typecheck, and production build**

Run: `npm test -- tests/unit/health.test.ts; npm run typecheck; npm run build`
Expected: All 2 tests PASS, zero TypeScript errors, Next.js build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 15 v3 foundation and migrate neural audio clips"
```

---

### Task 2: Drizzle ORM 15-Table Neon Schema, Custom `bytea`, DB Client & Seed CLI

**Files:**
- Create: `drizzle.config.ts`, `src/db/custom-types.ts`, `src/db/schema.ts`, `src/db/index.ts`, `src/db/seed.ts`, `drizzle/0000_initial.sql` (generated)
- Test: `tests/unit/db-schema.test.ts`

**Interfaces:**
- Consumes: `drizzle-orm/pg-core`, `@neondatabase/serverless`, `pg`
- Produces:
  - `bytea(name: string)` custom Drizzle column returning `Buffer`
  - All 15 exported tables in `src/db/schema.ts`: `users`, `sessions`, `students`, `studentGuardians`, `inviteCodes`, `devicePairingTokens`, `topicProgress`, `attemptEvents`, `vocabSrs`, `speakingRecordings`, `speakingAudioBlobs`, `readingReflections`, `studentUnlocks`, `assignments`, `rewardMilestones`
  - `getDb(): DbClient` and `DbClient` type in `src/db/index.ts`
  - `seedInitialAccounts(db, opts: { adultEmail: string; adultPassword: string; adultRole: 'teacher' | 'parent'; adultName: string; studentName: string; studentCode: string; studentPin: string }): Promise<{ userId: string; studentId: string }>`

- [ ] **Step 1: Write failing tests for schema tables, constraints, and `bytea` driver decoding**

Create `tests/unit/db-schema.test.ts` testing:
1. All 15 table exports exist and expose expected primary/unique keys (including `attemptEvents` unique `(studentId, clientEventId)` and `speakingAudioBlobs` FK cascade to `speakingRecordings.id`).
2. `decodeBytea(value)` handles `Buffer`, `Uint8Array`, and Postgres hex string `\\x4f676753` returning identical `Buffer` bytes (`Buffer.from('OggS')`), and rejects invalid types. *(Pins Review Focus #3)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/db-schema.test.ts`
Expected: FAIL with module not found (`@/db/schema`).

- [ ] **Step 3: Implement `src/db/custom-types.ts`, `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, and `src/db/seed.ts`**

- `src/db/custom-types.ts`: export `decodeBytea(value: unknown): Buffer` and Drizzle `bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array | string }>(...)`.
- `src/db/schema.ts`: define all 15 tables matching Section 7.1 of the spec verbatim (UUID primary keys via `uuid('id').defaultRandom().primaryKey()` for entity tables, composite PKs for junction/progress tables, `timestamp(..., { withTimezone: true })` for all dates, `uniqueIndex` on `(student_id, client_event_id)` in `attempt_events`, `onDelete: 'cascade'` on `speaking_audio_blobs.recording_id`).
- `src/db/index.ts`: export `getDb()` choosing `drizzle-orm/node-postgres` + `pg.Pool` when `process.env.DATABASE_DRIVER === 'pg'` else `drizzle-orm/neon-serverless` + `Pool`.
- `src/db/seed.ts`: export `seedInitialAccounts(...)` (idempotent on `email` and `studentCode`) + CLI entrypoint (`npm run db:seed`).

- [ ] **Step 4: Generate initial Drizzle migration SQL and run tests**

Run: `npx drizzle-kit generate; npm test -- tests/unit/db-schema.test.ts; npm run typecheck`
Expected: Migration file created in `drizzle/`, all tests PASS, zero type errors.

- [ ] **Step 5: Commit**

```bash
git add drizzle.config.ts drizzle src/db tests/unit/db-schema.test.ts package.json
git commit -m "feat: add 15-table Drizzle Neon schema, bytea type, and seed script"
```

---

### Task 3: Crypto, DB Session Engine & Role-Based Authorization (RBAC)

**Files:**
- Create: `src/lib/auth/crypto.ts`, `src/lib/auth/session.ts`, `src/lib/auth/rbac.ts`
- Test: `tests/unit/auth-rbac.test.ts`

**Interfaces:**
- Consumes: `src/db/schema.ts`, `src/db/index.ts`
- Produces:
  - `hashSecret(plain: string): Promise<string>` and `verifySecret(plain: string, stored: string): Promise<boolean>` (`scrypt` + random 16-byte salt + `timingSafeEqual`)
  - `generateOpaqueToken(): string` (32 random bytes base64url) and `hashToken(raw: string): string` (SHA-256 hex)
  - `SESSION_COOKIE_NAME = 'luna_session'`
  - `createAdultSession(db, userId: string): Promise<{ rawToken: string; expiresAt: Date }>` (14-day TTL)
  - `createStudentSession(db, studentId: string): Promise<{ rawToken: string; expiresAt: Date }>` (30-day sliding TTL)
  - `resolveActorFromToken(db, rawToken: string | undefined): Promise<AuthActor | null>` where `AuthActor = { kind: 'adult'; userId: string; role: 'teacher' | 'parent'; displayName: string; email: string } | { kind: 'student'; studentId: string; displayName: string; studentCode: string }`
  - `assertCanAccessStudent(db, actor: AuthActor, studentId: string): Promise<void>` (throws `AuthError(403)` if unlinked)
  - `canPerformAction(role: 'teacher' | 'parent', action: AdultAction): boolean`

- [ ] **Step 1: Write failing tests for crypto, session resolution, and cross-family RBAC isolation**

Create `tests/unit/auth-rbac.test.ts` testing:
1. `hashSecret` produces unique salts for identical inputs; `verifySecret` returns `true` for match and `false` for wrong PIN/password or malformed hash.
2. `hashToken` is deterministic SHA-256 hex and never equals raw token.
3. `assertCanAccessStudent` allows: (a) student accessing own `studentId`, (b) linked guardian accessing child's `studentId`; and throws `AuthError(403)` for (c) another student's `studentId` and (d) an unlinked parent/teacher attempting to access another family's student. *(Pins Review Focus #2)*
4. `canPerformAction` matches the Section 7.2 permissions matrix for both `teacher` and `parent`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/auth-rbac.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `crypto.ts`, `session.ts`, and `rbac.ts`**

- Implement `scrypt` (`N=16384, r=8, p=1, keylen=64`) with `timingSafeEqual`.
- Implement `setSessionCookie(rawToken, expiresAt)` and `clearSessionCookie()` using Next.js 15 `await cookies()` with `httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/'`.
- Implement `assertCanAccessStudent` querying `studentGuardians` when `actor.kind === 'adult'` and comparing `actor.studentId === studentId` when `actor.kind === 'student'`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/auth-rbac.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth tests/unit/auth-rbac.test.ts
git commit -m "feat: add scrypt auth crypto, DB sessions, and guardian RBAC"
```

---

### Task 4: Auth & Kid Device Pairing API Routes

**Files:**
- Create: `src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/student-login/route.ts`, `src/app/api/auth/pair/route.ts`, `src/app/pair/[token]/route.ts`, `src/lib/auth/pairing-service.ts`
- Test: `tests/unit/auth-routes.test.ts`

**Interfaces:**
- Consumes: `src/lib/auth/crypto.ts`, `src/lib/auth/session.ts`, `src/lib/auth/rbac.ts`, `src/db/schema.ts`
- Produces:
  - `POST /api/auth/register` body `{ email, password, displayName, role, bootstrapSecret?, inviteCode? }` → 201 + session cookie (rejects if neither valid bootstrap secret on empty `users` nor unused unexpired `inviteCode`)
  - `POST /api/auth/login` body `{ email, password }` → 200 + session cookie
  - `POST /api/auth/student-login` body `{ studentCode, pin }` (4-digit numeric PIN) → 200 + 30-day student cookie
  - `POST /api/auth/pair` (adult only, body `{ studentId }`) → `{ pairUrl: string, expiresAt: string }` (15-min single-use token)
  - `GET /pair/[token]` → consumes token atomically (`used_at IS NULL AND expires_at > now()`), sets student cookie, redirects `302` to `/`; returns `410` if expired or already used
  - `POST /api/auth/logout` → deletes DB session row + clears cookie

- [ ] **Step 1: Write failing tests for invite-only registration, PIN login, and single-use/expired pairing tokens**

Create `tests/unit/auth-routes.test.ts` testing:
1. `registerAdult` rejects open registration when `users` is non-empty and no valid `inviteCode` is supplied (`403`).
2. `redeemPairingToken` succeeds once, marks `usedAt`, and returns `studentId`; calling a second time or with `expiresAt < now` throws `AuthError(410)` without creating a session. *(Pins Review Focus #1)*
3. `loginStudentByPin` accepts normalized uppercase `studentCode` + valid 4-digit PIN, rejects non-4-digit or wrong PIN with `401`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/auth-routes.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/auth/pairing-service.ts` and the 6 route handlers**

Keep all DB/business logic in pure injectable functions (`registerAdult`, `loginAdult`, `loginStudentByPin`, `issuePairingToken`, `redeemPairingToken`) with Zod request validation so unit tests run cleanly without starting a server; route handlers stay thin HTTP adapters.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/auth-routes.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/pairing-service.ts src/app/api/auth src/app/pair tests/unit/auth-routes.test.ts
git commit -m "feat: add adult auth, student PIN login, and 15-min device pairing routes"
```

---

### Task 5: Private AudioStorage Adapter, Recording APIs & 10-Day Hard-Deletion Policy

**Files:**
- Create: `src/lib/audio-storage.ts`, `src/app/api/recordings/route.ts`, `src/app/api/recordings/[id]/audio/route.ts`, `src/app/api/recordings/[id]/route.ts`, `src/app/api/cron/cleanup-recordings/route.ts`
- Test: `tests/unit/audio-storage.test.ts`

**Interfaces:**
- Consumes: `src/db/schema.ts`, `src/lib/auth/session.ts`, `src/lib/auth/rbac.ts`
- Produces:
  - `MAX_RECORDING_BYTES = 2 * 1024 * 1024` (2 MB), `MAX_RECORDING_DURATION_MS = 60_000`, `RECORDING_RETENTION_DAYS = 10`, `ALLOWED_AUDIO_MIMES = ['audio/webm', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg', 'audio/ogg;codecs=opus']`
  - `interface AudioStorage { put(recordingId: string, bytes: Buffer): Promise<void>; get(recordingId: string): Promise<Buffer | null>; remove(recordingId: string): Promise<void>; }`
  - `NeonAudioStorage` & `FsAudioStorage` & `getAudioStorage(db): AudioStorage`
  - `validateAudioUpload(meta: { mimeType: string; sizeBytes: number; durationMs: number }): void`
  - `purgeExpiredRecordings(db, storage: AudioStorage, now?: Date): Promise<{ purgedCount: number }>`
  - `POST /api/recordings` (student multipart upload → validates limits → stores blob + metadata with `expiresAt = now + 10 days` → triggers opportunistic cleanup)
  - `GET /api/recordings/[id]/audio` (enforces `assertCanAccessStudent`; returns `410` if `audioDeletedAt !== null` or `expiresAt <= now`; streams bytes with `Cache-Control: private, no-store`)
  - `DELETE /api/recordings/[id]` (student or linked adult manually deletes audio blob immediately; preserves progress & feedback metadata)
  - `POST /api/cron/cleanup-recordings` (verifies `Authorization: Bearer ${CRON_SECRET}`, runs `purgeExpiredRecordings`)

- [ ] **Step 1: Write failing tests for upload validation, private streaming auth, and 10-day retention purge**

Create `tests/unit/audio-storage.test.ts` testing:
1. `validateAudioUpload` rejects size `2 * 1024 * 1024 + 1` (`413`), duration `60_001` (`400`), and `video/mp4` or `application/javascript` (`400`); accepts valid `audio/webm;codecs=opus` & `audio/mp4`. *(Pins Review Focus #4)*
2. `FsAudioStorage` round-trips `put` → `get` → `remove` cleanly in a temp dir.
3. `purgeExpiredRecordings` deletes blobs where `expiresAt <= now`, sets `audioDeletedAt = now`, leaves non-expired blobs untouched, and preserves `adultFeedbackNote`, `adultSticker`, and `bonusStarsAwarded` on the metadata row. *(Pins Review Focus #5)*
4. Streaming handler returns `403` when an unlinked adult requests another student's recording and `410` when `audioDeletedAt` is set. *(Pins Review Focus #2)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/audio-storage.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/audio-storage.ts` and the 4 recording/cron route handlers**

Write `NeonAudioStorage` (inserting/reading/deleting `speakingAudioBlobs`), `FsAudioStorage` (safe UUID filename check), `purgeExpiredRecordings`, and thin route handlers. Also add `vercel.json` scheduling `/api/cron/cleanup-recordings` daily at `03:00 UTC`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/audio-storage.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/audio-storage.ts src/app/api/recordings src/app/api/cron vercel.json tests/unit/audio-storage.test.ts
git commit -m "feat: add private AudioStorage, recording streaming, and 10-day auto-purge"
```

---

### Task 6: Voice Assist Helper, Luna Mascot, Student Shell & Login Pages

**Files:**
- Create: `src/lib/voice-assist.ts`, `src/components/luna/LunaMascot.tsx`, `src/components/student/StudentPreferencesContext.tsx`, `src/components/student/StudentTopBar.tsx`, `src/components/student/HomeHub.tsx`, `src/app/page.tsx`, `src/app/play-login/page.tsx`, `src/app/login/page.tsx`
- Test: `tests/unit/voice-assist.test.ts`, `tests/unit/student-shell.test.tsx`

**Interfaces:**
- Consumes: `public/audio/manifest.json`, `src/lib/auth/session.ts`
- Produces:
  - `resolveAudioClip(phrase: string, voice: 'female' | 'male', manifest: AudioManifest): string | null`
  - `speakPhrase(phrase: string, opts: { voice: 'female' | 'male'; rate: 0.75 | 0.9 | 1 }): Promise<'clip' | 'tts' | 'noop'>`
  - `StudentPreferencesProvider` + `useStudentPreferences()` (`turkishHelp: boolean`, `toggleTurkishHelp()`, `voice`, `setVoice()`, `rate`, `cycleRate()`, `speak(text)`)
  - `<LunaMascot mood="happy | thinking | celebrating | sleepy | cheering" size?: number />`
  - Student home page `/` displaying Luna, Today's Adventure card, and navigation tiles to Grammar Map (`/learn/grammar`), 500 Words (`/learn/vocab`), Story Library (`/learn/reading`), Speaking Studio (`/learn/speaking`), Game Arcade (`/learn/games`), Prize Shop & Luna's Room (`/learn/shop`), Stickers (`/learn/stickers`), and Brain Break (`/learn/break`)—with zero adult UI clutter.

- [ ] **Step 1: Write failing tests for voice resolution fallback and student shell rendering**

Create `tests/unit/voice-assist.test.ts` (tests preferred voice lookup, fallback to alternate voice, whitespace normalization, and `null` returning `'tts'` fallback) and `tests/unit/student-shell.test.tsx` (renders `<StudentTopBar />` + `<HomeHub />`, verifies Turkish Helper toggle switches state, verifies all 8 student destination links render, and asserts zero adult/dashboard/admin text appears in the student top bar).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/voice-assist.test.ts tests/unit/student-shell.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement voice assist, Luna mascot SVG, preferences provider, top bar, home hub, `/play-login`, and `/login`**

- Playful, high-contrast storybook styling tailored for a 10-year-old girl (soft lavender/berry/sunshine accents, rounded tactile cards, WCAG AA contrast, large touch targets ≥44px).
- `/play-login`: big friendly Student Code input + 4-digit PIN keypad + "Try Demo Mode" button.
- `/login`: clean separate adult login page for Parents & Teachers redirecting to `/dashboard`.

- [ ] **Step 4: Run full Phase 1 verification suite**

Run: `npm test; npm run typecheck; npm run build`
Expected: All unit & component tests PASS, zero TypeScript errors, Next.js production build succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/lib/voice-assist.ts src/components src/app tests/unit/voice-assist.test.ts tests/unit/student-shell.test.tsx
git commit -m "feat: add voice assist, Luna mascot, student home shell, and login pages"
```
