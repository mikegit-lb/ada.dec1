# Luna's English Adventure (v3)

A joyful, full-stack **CEFR A1 → A2 English learning web app** crafted for a 10-year-old Turkish learner (with multi-student support), paired with an authenticated **Neon Postgres Parent & Teacher Portal**.

## Joining the app

Open `/signup` to choose a path. Parents can create an account and then add their first student from the dashboard. Teachers need a single-use teacher invite, valid for seven days; a linked parent or teacher can generate one in the dashboard's Focus & Rewards tab. A parent or teacher creates student profiles and supplies a student code and four-digit PIN, or shares a pairing link that expires after 15 minutes. Students do not need email accounts.

For initial setup, the existing `POST /api/auth/register` bootstrap path accepts `BOOTSTRAP_ADMIN_SECRET` only while there are no adult users. If you need that path, use it before public parent signup creates the first adult account. The existing invite-based registration API remains available.

> Legacy static v2 A1 PWA is archived cleanly at git tag `v2-static-archive` and remains untouched on the `gh-pages` branch.

---

## Highlights

- **40 A1–A2 Grammar Units (7 Magical Worlds):** 24 A1 + 16 A2 structured units with visual rule cards, toggleable **🇹🇷 Yardım** Turkish explanations, authentic **Turkish → English Trap Cards** (*am/is/are*, *a/an/the*, *in/on/at*, *Present Perfect vs. Past Simple*, etc.), 5 interactive exercise engines, mastery crowns (1–3), and topic mini-games.
- **500 Everyday Words (25 Sets × 20 Words):** Visual **500-Word Garden** powered by a 5-box Leitner spaced-repetition engine (SRS) and a 5-stage repetitive study loop (*See & Hear → Quick Match → Listen & Catch → Spell Builder → Sentence Fit*) with Turkish keyboard `İ/ı` safety.
- **24 Original A1–A2 Reading Passages:** 12 A1 + 12 A2 kid-friendly stories across 6 themes with sentence-synced read-aloud audio, tap-to-translate inline Turkish glossary popups, 5 comprehension questions, and personal reflections.
- **20 Progressive Speaking Ladders (100 Prompts) + Private Voice Recording:** Escalating 5-rung conversations (*Yes/No → What/Which → When/Where/Who → Why/How → A2 Past/Future Stretch*) with neural MP3 voice assist (`en-US-AvaNeural` / `en-US-AndrewNeural` + `speechSynthesis` fallback), browser `MediaRecorder` (Safari `audio/mp4` fallback, 60s max, 2 MB cap), IndexedDB Wi-Fi resilience, private authenticated playback, and an **automatic 10-day raw audio hard-deletion policy** (preserving stars, XP, and adult notes).
- **Motivating Gamification:** Luna the Cat SVG mascot, Stars & XP, Explorer Ranks, **Today's Adventure** daily quests, forgiving streak with weekly **Streak Freeze Shield**, **60-Sticker Album**, **Prize Shop & Luna's Cozy Room**, **24 Brain Breaks**, **Adult Cheer Mailbox**, and printable **A1 & A2 Mastery Certificates**.
- **Parent & Teacher Portal (`/dashboard`):** Separate adult workspace with custom `scrypt` + SHA-256 `HttpOnly` cookie sessions, guardian-scoped RBAC, 40-unit mastery heatmap, mistake log, 500-word SRS tracker, private speaking playback + sticker/bonus-star cheer notes, Focus Topic assignments, Real-Life Reward Milestones, 15-minute single-use child device pairing links, invite codes, and formula-safe CSV / printable reports.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4
- **Database:** Neon Serverless Postgres (`@neondatabase/serverless` + local `pg` support) + Drizzle ORM
- **Validation & Testing:** Zod, Vitest, `@testing-library/react`, strict curriculum validator CLI (`npm run validate:content`)

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and set DATABASE_URL / secrets
cp .env.example .env.local

# 3. Apply Drizzle Postgres migrations & seed initial teacher + student accounts
npx drizzle-kit migrate
npm run db:seed

# 4. Run development server
npm run dev
```

Open:
- Student App (Demo Mode or Student Code + 4-digit PIN): `http://localhost:3000` (`/play-login`)
- Parent & Teacher Portal: `http://localhost:3000/login` → `/dashboard`
- Course selection: `http://localhost:3000/courses`

## Course packages and enrollment

The initial package, `luna-a1-a2` version 1, lives in `src/content/courses/luna-a1-a2/manifest.ts`. To add a course, create a `CoursePackage` under `src/content/courses/` with its own typed lesson catalogs, vocabulary words, grammar worlds, certificate thresholds, localized manifest, ordered modules, and stable topic IDs. Register the package in `src/content/courses/registry.ts`. The registry rejects duplicate course/module IDs and missing or duplicate module topic references. Run `npm test -- tests/unit/courseware-registry.test.ts` and validate the course data against the schemas in `src/content/types.ts`; the existing `npm run validate:content` command validates the Luna catalogs.

Manifest versions are descriptive metadata in this release: enrollments and activity refer to a course ID and use its currently registered version. Existing students and their course activity are backfilled to `luna-a1-a2` by the migrations; newly created and seeded students receive that enrollment too. Parents and teachers can add registered courses to linked students from the dashboard. Learners see enrolled courses under `/courses`, while old `/learn` links default to the initial package. Stars, XP, unlocks, and reward milestones remain student-wide.

New offline queue entries carry the student and course identity. Older queued items without a student identity remain on the device and are not replayed automatically, because their owner cannot be determined safely. In a signed-in lesson, an adult can use the sync indicator to review and individually attribute recognizable items to that student. Do not attribute an item if its owner is uncertain. Existing server-stored progress is preserved by the migrations.

---

## Quality & Verification Commands

| Command | Description |
| --- | --- |
| `npm run validate:content` | Validates all 40 grammar units, 500 unique words, 24 reading passages, 20 speaking ladders (100 prompts), 60 stickers, 30 shop items, 24 brain breaks, and 1,660 audio manifest entries |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Runs full Vitest unit, API, RBAC, security, retention, and UI test suite |
| `npm run build` | Verifies Next.js 15 production build |
| `npm run check:all` | Runs strict content validation (`--require-all`), typecheck, tests, and production build end-to-end |
| `npm run audio:build` | Regenerates neural MP3 clips via Python `edge-tts` (`scripts/build-audio.py`) |

---

## Production Deployment

See [docs/DEPLOY-VERCEL-NEON.md](docs/DEPLOY-VERCEL-NEON.md) for the complete Vercel + Neon Postgres setup, environment variable reference, and 10-day cleanup cron verification steps.
