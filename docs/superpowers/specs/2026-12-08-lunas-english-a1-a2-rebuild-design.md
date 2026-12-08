# Luna's English Adventure (v3) — Full A1–A2 Student Web App & Neon Parent/Teacher Portal

**Date:** 2026-12-08
**Status:** Ready for User Sign-Off
**Repository:** `c:\Users\MIKE\Documents\ADA\DEC 1`

---

## 1. Intent & Why

Rebuild **Luna's English Adventure** from a static A1-only vanilla HTML/JS prototype into a complete, joyful, student-facing **A1 → A2 English learning web platform** designed specifically for a **10-year-old Turkish girl** (with support for additional learners/siblings or students under a teacher), paired with an authenticated **Neon Postgres** backend where **teachers and parents sign in** to follow her progress, review mistakes, listen to her saved speaking recordings, and cheer her on.

### Who It Serves
1. **The Learner (Primary User — 10-year-old Turkish girl):** Needs short, focus-friendly, colorful, motivating sessions; clear Turkish-supportive grammar explanations that prevent classic Turkish→English mistakes; repetitive vocabulary mastery across 500 real-life words; interesting age-appropriate reading passages; step-by-step speaking practice with voice assist and recording; and rewarding gamification across every topic.
2. **Parents:** Need an easy sign-in portal to see daily activity, streaks, strong/weak topics, listen to their daughter's recent voice recordings, send encouraging stickers, and optionally set real-life reward milestones.
3. **Teachers:** Need a structured CEFR A1–A2 mastery view across grammar, 500 words, reading, and speaking; exact mistake logs; ability to listen to recent speaking recordings with feedback; ability to assign "Focus Topics" for the week; and support for managing one or more students.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Complete CEFR A1 → A2 Grammar Coverage:** 40 structured grammar units (24 A1 + 16 A2) with visual rules, Turkish explanations, Turkish→English "Watch Out!" trap cards, audio examples, multi-format exercises, and topic games.
- **500 Everyday Words in a Repetitive Mastery System:** 500 curated real-life words (25 themed sets × 20 words) learned through a 5-stage repetitive exercise cycle backed by a Leitner spaced-repetition (SRS) engine persisted in Neon.
- **Engaging Reading Comprehension:** 24 original short passages (12 A1, 12 A2) spanning animals, science, space, Turkish/world culture, mystery, arts, sports, and friendship—with sentence-synced read-aloud audio, tap-to-translate Turkish glossary words, and comprehension quizzes.
- **Progressive Speaking Studio with Voice Assist & Recording:** 20 themed speaking ladders (100+ escalating questions from *Do you like…?* → *What do you like…?* → *When do you…?* → *Why…?* → A2 past/future stretch) with model audio, sentence starters, Turkish hints, and browser voice recording saved privately to Neon with an **automatic 10-day deletion policy**.
- **Gamification on Every Topic:** Stars, XP, mastery crowns (1–3), topic mini-games, daily quest ("Today's Adventure"), forgiving streak with weekly Streak Freeze, collectible Sticker/Charm Album, Luna's Cozy Room & Avatar Prize Shop, Brain Breaks, and printable A1/A2 certificates.
- **Authenticated Neon Backend & Parent/Teacher Portal:** Real email/password login for parents and teachers, role-based access, frictionless kid access (Student Code + 4-digit PIN or parent-generated device pairing link), remote speaking playback + sticker feedback, focus assignments, and resilient progress sync.
- **Zero-Mistake Engineering Quality:** Strictly typed TypeScript end-to-end, schema-validated curriculum content, automated unit/integration/content-integrity tests, strict authentication/authorization, and zero broken audio or dead routes.

### Non-Goals
- Public self-registration marketplace or multi-school SaaS billing/subscriptions.
- AI-graded pronunciation scoring or paid LLM chat tutoring (voice assist uses pre-recorded neural MP3s + browser `speechSynthesis` fallback; speaking review is human parent/teacher playback + optional browser `SpeechRecognition` live preview where supported).
- Native iOS/Android app store builds (responsive web app covers tablets, laptops, and phones).
- Full airplane-mode offline PWA Service Worker caching of App Router bundles (Wi-Fi drop resilience via IndexedDB retry outbox is used instead).
- Migrating legacy v2 `localStorage` or v2 Neon scaffold data (`SYNC_URL` in v2 was `null`, so v3 starts on a clean Neon schema).

### Anti-Goals (Failure Conditions Even If Code Works)
- **Adult clutter in the student UI:** Settings, admin secrets, raw tables, or parent login walls must never leak into the learner's play space.
- **Punitive UX:** Losing a streak permanently with zero grace, harsh error buzzers, or walls of text that overwhelm a 10-year-old.
- **Turkish-blind pedagogy:** Showing English-only grammar rules without addressing Turkish L1 interference (articles, *to be*, word order, *he/she/it*, *present perfect vs. past*).
- **Shallow "read once" vocabulary:** Listing 500 words as passive flashcards without spaced repetition and varied active recall exercises.
- **Unprotected child audio or forever-hoarded recordings:** Child voice recordings must NEVER be exposed on unauthenticated public URLs, and raw audio clips must automatically hard-delete after 10 days.

---

## 3. Architecture & Approaches Considered

### Approaches Evaluated
1. **Option 1 — Unified Full-Stack Next.js App on Vercel + Neon Postgres *(Selected by user)***
   - **Shape:** Single Next.js (App Router, TypeScript) codebase hosting both the student app (`/`, `/learn/...`) and the parent/teacher portal (`/dashboard/...`), plus API routes (`/api/...`) connected to Neon Serverless Postgres via Drizzle ORM, with private voice recording blobs stored in Neon (behind an `AudioStorage` adapter) and automatically purged after 10 days.
   - **Trade-offs:** Moves production hosting from static GitHub Pages to Vercel (free tier supports Next.js + serverless APIs + daily Vercel Cron). In exchange, it delivers a single deployment, real cookie-based authentication, 100% private remote playback of saved speaking recordings with zero extra cloud storage accounts, type-safe end-to-end contracts, and simple local development.
2. **Option 2 — Static Student PWA on GitHub Pages + Separate Hosted Node/Neon API**
   - Splits deployment, CORS, auth cookies, and maintenance across two separate platforms.
3. **Option 3 — Local-Only Recordings (IndexedDB) + Neon Progress Sync Only**
   - Prevents parents and teachers on other devices from listening to saved speaking recordings.

### Repo Cutover & Legacy Preservation *(Builder Call)*
- Tag the current v2 `HEAD` as `v2-static-archive` before scaffolding v3 at the repository root on `main`.
- Because GitHub Pages serves from the separate `gh-pages` branch, rebuilding cleanly on `main` keeps the existing v2 live site untouched until cutover.
- Existing neural MP3 clips (`assets/audio/`) are moved into `public/audio/`; vetted A1 vocabulary/grammar ideas are migrated into typed modules under `src/content/`.

---

## 4. Technical Decisions *(Builder Calls Marked Clearly)*

- **Framework & Runtime:** Next.js 15 (App Router) + React 19 + TypeScript (strict mode) + Tailwind CSS v4. *(Builder call)*
- **Database & ORM:** Neon Postgres (`@neondatabase/serverless` in production + `pg` support for local Postgres) with **Drizzle ORM** (`drizzle-orm` + `drizzle-kit`) for typed schema and versioned SQL migrations. Clean-slate schema (no v2 Neon migration). *(Builder call)*
- **Authentication:** Custom database-backed session authentication using Node `crypto.scrypt` password hashing (per-user salt, `timingSafeEqual`) + opaque 256-bit session tokens stored SHA-256 hashed in Postgres + `HttpOnly; Secure; SameSite=Lax` cookies. Zero third-party auth vendor lock-in. *(Builder call)*
  - **Bootstrap:** One-time `npm run db:seed` CLI script or `BOOTSTRAP_ADMIN_SECRET`-protected `/register` creates the first `teacher` or solo `parent` account. Additional adults register only with a valid `invite_codes` token.
  - **Student Access:** Kid-friendly **Student Code** (e.g., `ADA-2026`) + **4-digit PIN** at `/play-login`, OR a single-use 15-minute **Device Pairing Link** (`/pair/[token]`) generated by a parent/teacher that signs in that specific student with a 30-day sliding `HttpOnly` cookie.
  - **Demo Mode:** Unauthenticated visitors can click "Try Demo" (saved locally in browser session only, clearly badged). Signing into a student account loads that student's real Neon record cleanly without merging anonymous demo clicks.
- **Voice Assist Audio Assets:**
  - Migrate all **830 × 2 existing neural MP3 clips** (~19 MB, `en-US-AvaNeural` & `en-US-AndrewNeural`) into `public/audio/` with `public/audio/manifest.json`.
  - Update `scripts/build-audio.py` to pre-render **default voice (`en-US-AvaNeural`)** MP3 clips for the **24 reading passages (per-sentence clips)** and **100+ speaking prompts** (~10–12 MB extra; total `public/audio/` stays ~30 MB, comfortably within git & Vercel limits).
  - Any phrase without an MP3 clip falls back seamlessly to browser `window.speechSynthesis` (never fails silently). Speed toggle (`0.75×`, `0.9×`, `1.0×`) and voice toggle (`👧 Girl` / `👦 Boy`) persist per user. *(Builder call)*
- **Private Voice Recording Storage & 10-Day Hard-Deletion Policy *(Confirmed by user)*:**
  - Browser captures audio via `MediaRecorder` (`audio/webm;codecs=opus` with `audio/mp4` Safari/iOS fallback), hard-capped at **60 seconds** and **2 MB** per clip.
  - Stored privately in a dedicated Neon Postgres table (`speaking_audio_blobs`, `bytea`) behind a clean `AudioStorage` interface (`NeonAudioStorage` in production; optional `FsAudioStorage` for local dev/tests; swappable to R2/S3 later with zero app changes).
  - Served **exclusively** via `GET /api/recordings/[id]/audio` after verifying session ownership (recording's student OR a linked `student_guardians` adult). Never exposed on any public URL.
  - **Automatic 10-Day Hard Deletion:** Every saved recording sets `expires_at = created_at + interval '10 days'`. A daily Vercel Cron endpoint (`POST /api/cron/cleanup-recordings`, protected by `CRON_SECRET`) **plus** an opportunistic cleanup pass on recording upload/list hard-deletes expired `speaking_audio_blobs` rows and sets `audio_deleted_at = now()` on `speaking_recordings`. Parents/teachers can also delete any recording immediately from the dashboard.
  - **Progress Preserved After Audio Expiry:** Deleting/expiring the raw audio blob NEVER removes the student's rung completion, stars, XP, or adult sticker/encouragement note (the dashboard shows *"Audio expired after 10 days"* while keeping the record of her achievement).
- **Wi-Fi Drop Resilience *(Confirmed by user)*:**
  - Student answer events, SRS updates, and pending voice recordings save immediately into IndexedDB (`src/lib/offline-queue.ts`) and sync to `/api/*` using idempotent `client_event_id` keys, automatically retrying on reconnect (`online` event) and page reload.
- **Testing & Quality Gates:**
  - `vitest` + `@testing-library/react` for domain logic (SRS, gamification, auth, RBAC, audio retention, API handlers) and UI components.
  - `npm run validate:content` strict curriculum validator checking all 40 grammar units, exactly 500 unique words across 25 sets, 24 reading passages, 20 speaking ladders (100+ prompts), zero duplicate IDs, zero invalid answer indices, and valid audio manifest entries.
  - End-to-end smoke checks covering student learning loop, recording save/playback/expiry, and parent/teacher portal login & review.

---

## 5. Curriculum Architecture (Rule 1 Coverage)

### Curriculum Gating & Certificate Rules *(Confirmed by user)*
- **Open Map with Guided Path:** All 40 Grammar units, 25 Vocabulary sets, and 24 Reading passages are **open to explore freely in any order**, paired with a prominent **"Recommended Next"** path and **"Today's Adventure"** daily quest so she has motivating choice without ever getting lost.
- **Speaking Ladders:** Within each of the 20 Speaking Ladders, rungs 1 → 5 unlock progressively as she saves each rung (building confidence from easy Yes/No to full sentences), with an optional "Free Practice" unlock toggle for review.
- **Printable Certificate Unlock Criteria *(Builder call)*:**
  - **A1 Mastery Certificate:** ≥ 1 crown on at least **20 / 24 A1 Grammar units**, Box ≥ 3 on at least **200 A1 words**, at least **8 / 12 A1 Reading passages** completed, and recordings saved on at least **6 Speaking Ladders**.
  - **A2 Mastery Certificate:** A1 criteria + ≥ 1 crown on at least **13 / 16 A2 Grammar units**, Box ≥ 3 on at least **400 / 500 words**, at least **8 / 12 A2 Reading passages** completed, and recordings saved on at least **12 Speaking Ladders**.

### 5.1 Grammar Lab — 40 Units (Complete CEFR A1 → A2)

Every grammar unit (`src/content/grammar/`) includes:
- `id`, `slug`, `level` (`'A1' | 'A2'`), `order` (1–40), `world` (1–7), `titleEn`, `titleTr`, `emoji`, `estimatedMinutes` (5–8 min)
- **Visual Rule Cards:** Color-coded formula blocks, short affirmative/negative/question tables, tap-to-hear audio examples.
- **Toggleable Turkish Support ("🇹🇷 Yardım"):** Age-friendly Turkish explanation + **"🇹🇷 Dikkat! Türkçe Tuzak" (Turkish→English Trap Card)** pinpointing the exact Turkish interference error (e.g., missing *am/is/are*, missing articles *a/an/the*, SOV vs SVO word order, *he/she/it* vs *o*, *in/on/at* vs *-de/-da*, *Present Perfect vs Past Simple* vs *-di/-miş*).
- **4-Stage Unit Mastery Flow:**
  1. *Learn* (2–3 visual rule cards + Turkish Trap Card + audio examples)
  2. *Guided Practice* (6 scaffolded questions with gentle hints & Turkish tip on error)
  3. *Mix & Play* (6–8 exercises across varied engines: Multiple Choice, Fill-in-the-Blank, Word-Order Sentence Builder, Spot-the-Mistake, Category Sort)
  4. *Boss Challenge* (5-question check → awards 1–3 Mastery Crowns, Stars, XP, and unlocks the unit's mini-game & collectible progress)

#### Complete 40-Unit Syllabus

**Level A1 — Foundations (24 Units, Worlds 1–4):**
- **World 1: Me & My Basics (1–6):** 1. Subject Pronouns & *to be* (`am/is/are`) · 2. Articles (*a/an/the* & zero article) · 3. Singular & Plural Nouns · 4. Demonstratives (*this/that/these/those*) · 5. Possessive Adjectives & Possessive `'s` · 6. *There is / There are*
- **World 2: Describing & Having (7–12):** 7. *Have got / Has got* · 8. *Can / Can't* · 9. Imperatives · 10. Adjectives & Basic Adverbs of Manner (`-ly`, *well, fast*) · 11. Prepositions of Place · 12. Prepositions of Time (*at/on/in*), Telling Time & Ordinals
- **World 3: Talking About Every Day (13–18):** 13. Present Simple — Affirmative (`-s/-es/-ies`) · 14. Present Simple — Negatives & Questions (`do/does`) · 15. Adverbs of Frequency · 16. Present Continuous (`am/is/are + -ing`) · 17. Present Simple vs. Present Continuous · 18. *Like / Love / Hate + -ing* & *Would like (to)*
- **World 4: Questions, Connecting & First Past/Future (19–24):** 19. Question Words (*Who, What, Where, When, Why, Which, Whose, How…*) · 20. Object Pronouns & Possessive Pronouns · 21. Countable & Uncountable Nouns (*some, any, a lot of, how much/many*) · 22. Conjunctions (*and, but, or, because, so*) · 23. Past Simple of *to be* (`was/were`) & *There was/were* · 24. Future Plans with *be going to*

**Level A2 — Level Up! (16 Units, Worlds 5–7):**
- **World 5: Storyteller's Past (25–28):** 25. Past Simple — Regular Verbs (`-ed` spelling & pronunciation) · 26. Past Simple — Irregular Verbs (top 50), Negatives (`didn't`) & Questions (`Did…?`) · 27. Past Continuous (`was/were + -ing`) · 28. Past Simple vs. Past Continuous (*when / while*)
- **World 6: Future & Life Experiences (29–33):** 29. Future with *will / won't* & *Shall I/we…?* · 30. Future Forms Compared (*going to* vs *will* vs Present Continuous arrangements) · 31. Present Perfect — Experiences (`have/has + V3`, *ever/never*) · 32. Present Perfect — *just, already, yet, for, since* · 33. Present Perfect vs. Past Simple (with dedicated Turkish *-di/-miş* guide)
- **World 7: Comparing, Rules & Real Conversations (34–40):** 34. Comparatives (`-er / more … than / as … as`) · 35. Superlatives (`the -est / the most …` & irregulars) · 36. Obligation & Advice (*have to / don't have to, must / mustn't, should / shouldn't*) · 37. Possibility & Past Ability (*could / couldn't, may / might*) · 38. Quantifiers & Indefinite Pronouns (*too, enough, a few, a little, something/anything/everyone/nobody*) · 39. Zero & First Conditionals · 40. Verb Patterns (*to*-infinitive vs `-ing`), Basic Relative Clauses (*who/which/where/that*), & Intro to Passive Voice (*is made of / was built in*)

### 5.2 500 Everyday Words — Repetitive Mastery Engine

- **Exactly 500 unique everyday words** across **25 themed sets × 20 words** (`src/content/vocabulary/`):
  1. Morning & Daily Routine · 2. Bedroom & Home · 3. Kitchen & Cooking · 4. School & Classroom · 5. School Subjects & Learning · 6. Family & Friends · 7. Feelings & Personality · 8. Food & Drinks · 9. Fruits, Veggies & Snacks · 10. Clothes & Accessories · 11. Pets & Farm Animals · 12. Wild Animals & Nature · 13. Weather & Seasons · 14. Body & Health · 15. Sports & Active Play · 16. Music, Art & Crafts · 17. Town, Places & Directions · 18. Transport & Travel · 19. Jobs & Community Helpers · 20. Technology & Media · 21. Shopping & Money · 22. Holidays & Celebrations · 23. Everyday Action Verbs · 24. Everyday Adjectives · 25. Time, Calendar & Useful Everyday Expressions.
- **Word Schema:** `id`, `setId`, `word`, `turkish`, `emoji`, `cefr` (`A1|A2`), `partOfSpeech`, `phoneticTipTr` (optional Turkish pronunciation nudge), `exampleEn`, `exampleTr`.
- **5-Stage Repetitive Exercise Session (5–8 words per bite-sized session):**
  1. **See & Hear:** Flashcard with emoji + audio + Turkish meaning + example sentence
  2. **Quick Match:** Match English words to Turkish/emoji cards
  3. **Listen & Catch:** Audio-only recognition → pick the word
  4. **Spell Builder:** Assemble letters (tap tiles or type) with gentle hint on retry
  5. **Sentence Fit:** Fill the target word into an everyday context sentence
- **Leitner Spaced Repetition (Boxes 1–5) persisted in Neon:**
  - Intervals: `Box 1 → 1d`, `Box 2 → 3d`, `Box 3 → 7d`, `Box 4 → 14d`, `Box 5 → Mastered (30d)`.
  - Wrong answers drop to Box 1 and re-queue inside the same session so she finishes on a win.
  - Visual **500-Word Garden** tracks New / Sprouting / Blooming / Mastered out of 500.

### 5.3 Reading Comprehension — 24 Kid-Friendly Passages

- **24 original passages** (`src/content/reading/`): **12 A1** (60–110 words) + **12 A2** (110–180 words) tailored for a curious 10-year-old girl across 6 themes:
  - *Animals & Nature (4):* Mochi the Rescue Kitten · The Clever Octopus · Journey of the Monarch Butterfly · Glowing Ocean Secrets
  - *Science & Space (3):* Breakfast on the Space Station · How Rainbows Are Made · Girls' Robotics Club
  - *Culture & World (4):* The Friendly Cats of Istanbul · Cherry Blossom Picnic in Japan · Floating Boats in Thailand · Games Kids Played in Ancient Egypt
  - *Mystery & Adventure (4):* The Mystery of the Missing Bookmark · Secret Code in the Treehouse · Camping Under a Million Stars · The Map in Grandma's Attic
  - *Creativity & Sports (4):* Making a Stop-Motion Film · Maya's First Skateboard Trick · The Surprise Birthday Cake · How Cartoons Come Alive
  - *Friendship & Everyday Life (5):* The New Girl in Class 4B · Pen Pals Across the Sea · Rainy Saturday Board Game Cup · Designing My Dream Desk · Helping at the Animal Shelter
- **Interactive Features:** Per-sentence synced read-aloud audio (`0.75× / 0.9× / 1×`), tap-any-highlighted-word inline **Turkish glossary** popup + audio, **5 comprehension questions** per passage (main idea, detail, True/False, vocab-in-context, sequence), plus an optional 1-sentence personal reflection saved for parents/teachers.

### 5.4 Progressive Speaking Studio — 20 Ladders + Voice Assist + Record & Save

- **20 themed speaking ladders × 5 escalating rungs = 100 progressive prompts** (`src/content/speaking/`):
  - Ladder progression on every theme:
    - **Rung 1 (A1 Yes/No):** *"Do you like drawing?"*
    - **Rung 2 (A1 What/Which):** *"What do you like drawing?"*
    - **Rung 3 (A1 When/Where/Who):** *"When and where do you usually draw?"*
    - **Rung 4 (A2 Why/How):** *"Why do you enjoy drawing?"*
    - **Rung 5 (A2 Past/Future Stretch):** *"Tell me about the last picture you drew, or what you want to draw next!"*
  - 20 themes: Hobbies · Food · Pets & Animals · School Life · Weekends · Best Friend · Family · Dream Holiday · Music & Movies · Seasons & Weather · My Room · Sports · Books & Stories · Helping at Home · Birthdays · Games & Tech · Dream Job · Favourite Place in Turkey · Shopping · A Funny Memory.
- **Voice Assist & Record Flow:**
  1. **🔊 Listen to Question** (neural audio / TTS + speed control)
  2. **💡 Need Help? / Yardım** (Turkish translation + 2 sentence starters + **🔊 Hear Model Answer**)
  3. **🎤 Record My Answer** (`MediaRecorder`, live volume bar, 60s max) → **▶ Replay** → **🔄 Try Again** or **💾 Save & Earn Stars!**
  4. Saves locally to IndexedDB first, uploads privately to Neon (`expires_at = +10 days`), unlocks next rung, and alerts parents/teachers for playback & sticker reactions.

---

## 6. Gamification System (Every Topic Rewarded)

- **Luna the Cat Mascot:** Custom expressive SVG mascot with celebratory animations and warm bilingual micro-cheers.
- **Per-Topic Rewards:** Stars (⭐ currency), XP (Explorer Rank progression), Mastery Crowns (1–3 👑), and an unlocked **Topic Mini-Game** (Word Scramble, Sentence Sprint, Memory Match, True/False Blitz, Balloon Sort, Spelling Bee).
- **Collectibles & Prize Shop:**
  - **Sticker & Charm Album (48+ collectibles)** unlocked by Worlds, vocab milestones (50/100/250/500), reading sets, speaking ladders, and streaks.
  - **Luna's Cozy Room & Avatar Studio:** Spend Stars on outfits, hats, room furniture, pets, and themes persisted in Neon.
- **Daily Quest ("Today's Adventure") & Forgiving Streak:**
  - 3 quick tasks per day prioritizing teacher/parent Focus Topics, due SRS vocab words, and next guided lesson → Mystery Bonus Chest on completion.
  - **1 free Streak Freeze Shield per week** automatically protects her streak if she misses a day.
- **Brain Break Spinner:** 24 quick 15–30s movement/stretch breaks accessible anytime or gently suggested every 10 minutes.
- **Adult Mailbox Cheers:** When a parent/teacher sends a sticker + note on a speaking recording, a glowing **💌 New Note!** envelope appears on Luna's home screen with bonus stars!

---

## 7. Neon Database Schema & Parent/Teacher Portal

### 7.1 Drizzle Postgres Schema (`src/db/schema.ts` — 15 Tables)

1. `users`: `id`, `email` (unique), `password_hash`, `role` (`'teacher' | 'parent'`), `display_name`, `created_at`
2. `sessions`: `id`, `token_hash` (unique), `user_id` (nullable FK → `users`), `student_id` (nullable FK → `students`), `actor_type` (`'adult' | 'student'`), `expires_at`, `created_at`
3. `students`: `id`, `display_name`, `student_code` (unique), `pin_hash`, `avatar_config_json`, `room_config_json`, `stars_balance`, `total_stars_earned`, `xp`, `streak_days`, `streak_freeze_available`, `streak_freeze_refreshed_at`, `last_active_date`, `turkish_help_default`, `preferred_voice`, `preferred_rate`, `created_at`
4. `student_guardians`: `(user_id, student_id)` PK, `relationship` (`'teacher' | 'parent'`), `created_at`
5. `invite_codes`: `code` (PK), `created_by_user_id` FK → `users`, `student_id` (nullable FK → `students`), `role` (`'parent' | 'teacher'`), `expires_at`, `used_at`
6. `device_pairing_tokens`: `token_hash` (PK), `student_id` FK → `students`, `created_by_user_id` FK → `users`, `expires_at` (15 min), `used_at`, `created_at`
7. `topic_progress`: `(student_id, topic_type, topic_id)` PK, `status` (`'not_started' | 'in_progress' | 'completed'`), `crowns` (0–3), `best_score`, `attempts`, `completed_at`, `updated_at`
8. `attempt_events`: `id`, `student_id`, `client_event_id` (unique per student), `topic_type`, `topic_id`, `question_id`, `prompt_text`, `expected_answer`, `chosen_answer`, `was_correct`, `answered_at`
9. `vocab_srs`: `(student_id, word_id)` PK, `box` (1–5), `correct_count`, `wrong_count`, `next_review_at`, `last_reviewed_at`
10. `speaking_recordings`: `id`, `student_id`, `ladder_id`, `rung_index`, `prompt_text`, `mime_type`, `duration_ms`, `size_bytes`, `transcript_preview` (nullable), `expires_at` (`created_at + 10 days`), `audio_deleted_at` (nullable), `adult_feedback_note` (nullable), `adult_sticker` (nullable), `bonus_stars_awarded`, `feedback_seen_by_student` (boolean), `reviewed_by_user_id`, `created_at`, `reviewed_at`
11. `speaking_audio_blobs`: `recording_id` (PK, FK → `speaking_recordings.id` ON DELETE CASCADE), `audio_data` (`bytea`), `created_at`
12. `reading_reflections`: `id`, `student_id`, `passage_id`, `response_text`, `created_at`
13. `student_unlocks`: `(student_id, item_type, item_id)` PK (`'sticker' | 'shop_item'`), `unlocked_at`
14. `assignments`: `id`, `student_id`, `assigned_by_user_id`, `topic_type`, `topic_id`, `note`, `due_date`, `completed_at`, `created_at`
15. `reward_milestones`: `id`, `student_id`, `created_by_user_id`, `title`, `target_stars`, `claimed_at`, `created_at`

### 7.2 Adult Role Permissions Matrix *(Builder Call)*

| Action (scoped strictly to linked `student_guardians` rows) | `teacher` | `parent` |
|---|---|---|
| View Overview, Grammar heatmap, Mistake log, 500-Word SRS, Readings | Yes | Yes |
| Play & delete student speaking recordings; send sticker + note + bonus stars | Yes | Yes |
| Generate 15-min single-student device pairing link & reset student PIN | Yes | Yes |
| Create a new student profile & issue parent/teacher `invite_codes` | Yes | Yes (for own child) |
| Assign / unassign "This Week's Focus" topics | Yes | Yes |
| Create / mark claimed Real-Life Reward Milestones | Optional | Yes |
| Export CSV & printable progress report | Yes | Yes |

### 7.3 Parent & Teacher Portal (`/dashboard`)
- Separate clean adult workspace with Student Switcher and 6 focused views:
  1. **Overview:** A1% & A2% meters, Words Mastered (`X / 500`), Weekly Activity, Streak, Unreviewed Speaking Clips badge.
  2. **Grammar & Mistakes:** 40-unit mastery grid + filterable recent mistake log (question, chosen answer, correct answer, timestamp).
  3. **500 Words:** Progress across all 25 sets, SRS box distribution, and "Tricky Words" list.
  4. **Speaking Review:** Authenticated audio player with countdown badge (*"Deletes in X days"*), manual Delete button, and Sticker + Note + Bonus Stars cheer form.
  5. **Reading & Writing:** Completed passages, scores, and saved reflection sentences.
  6. **Focus & Rewards:** Pin Focus Topics, manage Real-Life Reward Milestones, pair child's device, reset PIN, invite another parent/teacher, export CSV/print report.

---

## 8. Phased Implementation Roadmap (4 Independently Shippable Sub-Plans)

1. **Sub-Plan 1 — Foundation, Neon Database, Auth & Student Shell:**
   Tag `v2-static-archive`, scaffold Next.js 15 + TypeScript + Tailwind v4 at repo root, Drizzle ORM + Neon schema (15 tables) + migrations + seed CLI, adult & student/pairing auth + RBAC helpers, `AudioStorage` adapter + 10-day cleanup service, migrate existing neural MP3s into `public/audio/`, Luna mascot & design system, student home shell, and Vitest suite.
2. **Sub-Plan 2 — Complete A1–A2 Grammar Lab (40 Units) & 500-Word Repetitive Vocabulary Engine:**
   All 40 A1–A2 grammar units (with Turkish explanations & trap cards), 5 reusable interactive exercise engines, all 500 everyday words across 25 sets, 5-stage repetitive study loop + Leitner SRS synced to Neon, topic mini-games, and strict `npm run validate:content` suite.
3. **Sub-Plan 3 — Reading Library (24 Passages), Progressive Speaking Studio & Full Gamification:**
   24 A1–A2 passages with per-sentence synced audio, inline Turkish glossary, quizzes & reflections; 20 progressive speaking ladders (100 prompts) with voice assist, `MediaRecorder`, IndexedDB draft safety net, private Neon audio upload/streaming & 10-day expiry; Prize Shop, Luna's Room, 48+ Sticker Album, Today's Adventure daily quest, Streak Freeze, Brain Breaks, Adult Mailbox cheers, and printable A1/A2 certificates.
4. **Sub-Plan 4 — Parent & Teacher Portal, Offline Sync Queue & Production Hardening:**
   Full `/dashboard` portal (all 6 tabs, remote playback + sticker cheers + delete controls, Focus assignments, Reward Milestones, device pairing & invite codes, CSV/print reports), IndexedDB offline retry queue, Vercel Cron config for daily 10-day recording cleanup, security/authorization/E2E verification, and Vercel + Neon deployment guide.

---

## 9. Left to the Builder

- Visual palette tokens, responsive layout styling, and custom SVG illustrations for Luna & Cozy Room collectibles (consistent joyful kid-friendly theme with WCAG AA contrast).
- Exact wording of individual grammar questions, reading passages, and speaking prompts (authored to CEFR A1/A2 standards for a 10-year-old girl and enforced by `validate:content`).
- Exact Vitest/Playwright test file organization inside each sub-plan.
