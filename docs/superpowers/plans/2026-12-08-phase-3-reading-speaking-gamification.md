# Phase 3: Reading Library (24 Passages), Progressive Speaking Studio & Full Gamification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the 24-passage A1–A2 Reading Library (synced sentence audio + inline Turkish glossary + quizzes + reflections), the 20-ladder (100-prompt) Progressive Speaking Studio with voice assist and private record-and-save, neural audio generation for priority reading/speaking clips, and the complete gamification suite (48+ Stickers, Prize Shop & Luna's Cozy Room, Today's Adventure daily quest, Streak Freeze, Brain Breaks, Game Arcade, Adult Mailbox Cheers, and printable A1/A2 certificates).

**Architecture:** Typed Reading, Speaking, Sticker, and Shop catalogs validated by `scripts/validate-content.ts`; browser `MediaRecorder` hook (`useVoiceRecorder`) with Safari `audio/mp4` fallback, 60-second hard stop, and IndexedDB draft buffering before uploading to Phase 1's `POST /api/recordings`; pure deterministic gamification, streak-freeze, daily-quest, and certificate evaluators (`src/lib/gamification.ts`); and atomic Neon APIs for reflections, shop purchases, room customization, and mailbox cheer acknowledgments.

**Tech Stack:** Next.js 15, React 19, TypeScript (strict), Tailwind CSS v4, Drizzle ORM (Phase 1 schema), Zod `^3.24.2`, Web Audio / `MediaRecorder` / IndexedDB, Python `edge-tts` (`scripts/build-audio.py`), Vitest `^3.2.0`, `@testing-library/react`.

**Spec:** [docs/superpowers/specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md](../specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md)

## Global Constraints

- **Reading Library:** Exactly 24 original passages (12 A1: 60–110 words; 12 A2: 110–180 words) across all 6 specified themes fit for a 10-year-old girl, each with per-sentence structure, inline Turkish glossary, 5 comprehension checks, and optional reflection prompt.
- **Speaking Ladders:** Exactly 20 themed ladders × 5 escalating rungs = 100 prompts (Rung 1 Yes/No → Rung 2 What/Which → Rung 3 When/Where/Who → Rung 4 Why/How → Rung 5 A2 Past/Future stretch), each with Turkish translation, 2 sentence starters, and a model answer.
- **Audio Budget:** `public/audio/` total footprint stays under 45 MB by pre-rendering default voice (`en-US-AvaNeural`) only for reading sentences and speaking prompts on top of the existing 830×2 clips, with clean `speechSynthesis` fallback everywhere else.
- **Atomic Shop & Forgiving Streak:** Spending stars in the Prize Shop must be atomic (`stars_balance >= price` inside DB transaction — never negative balance, never double-charged on retry); missing 1 day consumes the weekly Streak Freeze Shield automatically instead of resetting streak to 0.
- **Certificate Thresholds (verbatim from spec):** A1 = ≥20/24 A1 grammar (≥1 crown), ≥200 A1 words (Box ≥3), ≥8/12 A1 readings, ≥6 speaking ladders. A2 = A1 + ≥13/16 A2 grammar (≥1 crown), ≥400/500 words (Box ≥3), ≥8/12 A2 readings, ≥12 speaking ladders.

## Review Focus

1. **Safari/iOS `MediaRecorder` MIME fallback & denied microphone permission:** When `audio/webm;codecs=opus` is unsupported (Safari/iOS) or the user denies mic permission, the recorder must fall back to `audio/mp4` or show a friendly bilingual mic-permission guide without crashing (pinned in Task 4).
2. **Recording hits 60-second limit:** Recording past 60 seconds must auto-stop cleanly at 60,000 ms and hand the valid clip to Replay/Save rather than uploading an oversized clip rejected by the server (pinned in Task 4).
3. **Concurrent/duplicate Prize Shop purchase:** Clicking "Buy" twice rapidly when balance equals item price must deduct stars once, unlock the item once, and never drive `stars_balance` negative (pinned in Task 6).
4. **Weekly Streak Freeze consumption & refresh:** Missing exactly 1 calendar day with `streakFreezeAvailable = true` must preserve `streakDays` and consume the shield; missing 2+ consecutive days must gently reset `streakDays` to 1 on return; shield refreshes every 7 days (pinned in Task 5).
5. **Certificate boundary check:** Meeting 3 of 4 thresholds (e.g., 19/24 A1 grammar units) must report locked with exact remaining counts; meeting all 4 thresholds unlocks the printable certificate (pinned in Task 5 & Task 6).

---

## File Structure

- `src/content/reading/a1-passages.ts`, `src/content/reading/a2-passages.ts`, `src/content/reading/index.ts` — All 24 passages (12 A1 + 12 A2), glossaries, comprehension questions, reflection prompts.
- `src/content/speaking/ladders-01-10.ts`, `src/content/speaking/ladders-11-20.ts`, `src/content/speaking/index.ts` — All 20 progressive speaking ladders (100 prompts).
- `src/content/gamification/catalog.ts` — 48+ Sticker/Charm collectibles, Prize Shop items (outfits, hats, room furniture, pets, themes), 24 Brain Break activities, Explorer Ranks.
- `scripts/validate-content.ts` — Extended to validate 24 passages, 20 ladders (100 prompts), 48+ stickers, and Prize Shop catalog.
- `scripts/build-audio.py` — Updated to extract reading sentences + speaking prompts from `src/content/` and generate `en-US-AvaNeural` clips into `public/audio/`.
- `src/components/reading/ReadingPlayer.tsx`, `src/app/learn/reading/page.tsx`, `src/app/learn/reading/[slug]/page.tsx` — Story Library + interactive reader with per-sentence audio sync, tap-to-translate Turkish glossary, 5-question quiz, and reflection journal.
- `src/lib/recorder.ts`, `src/components/speaking/SpeakingLadderPlayer.tsx`, `src/app/learn/speaking/page.tsx`, `src/app/learn/speaking/[ladderId]/page.tsx` — `MediaRecorder` helper + IndexedDB draft cache + progressive ladder UI + voice assist + record/replay/save.
- `src/lib/gamification.ts` — Pure evaluators for Explorer Ranks, Streak + Streak Freeze, Sticker auto-unlocks, Today's Adventure daily quest builder, and A1/A2 Certificate eligibility.
- `src/app/api/student/reading-reflection/route.ts`, `src/app/api/student/shop/buy/route.ts`, `src/app/api/student/room/route.ts`, `src/app/api/student/mailbox/route.ts`, `src/app/api/student/today/route.ts` — Student gamification & feedback APIs.
- `src/app/learn/shop/page.tsx`, `src/app/learn/stickers/page.tsx`, `src/app/learn/games/page.tsx`, `src/app/learn/break/page.tsx`, `src/app/learn/certificates/page.tsx`, `src/components/student/MailboxModal.tsx` — Gamification & certificate views.

---

### Task 1: Author 24 A1–A2 Reading Passages & Extend Content Validator

**Files:**
- Modify: `src/content/types.ts`, `scripts/validate-content.ts`
- Create: `src/content/reading/a1-passages.ts`, `src/content/reading/a2-passages.ts`, `src/content/reading/index.ts`
- Test: `tests/unit/reading-catalog.test.ts`

**Interfaces:**
- Consumes: `ExerciseItem` from `src/content/types.ts`
- Produces:
  - `ReadingPassage` type (`id`, `slug`, `level: 'A1' | 'A2'`, `theme`, `emoji`, `titleEn`, `titleTr`, `sentences: string[]`, `glossary: Array<{ word: string; turkish: string; exampleTr?: string }>`, `questions: ReadingQuestion[]` (5 items covering main idea, detail, true/false, vocab-in-context, order), `reflectionPromptEn`, `reflectionPromptTr`)
  - `READING_PASSAGES: readonly ReadingPassage[]` (exact length `24`: 12 A1 + 12 A2 matching the 24 spec titles across all 6 themes)
  - `validateReadingCatalog(passages: ReadingPassage[]): ValidationReport` (verifies exact count 24, 12 A1 word count 60–110, 12 A2 word count 110–180, ≥5 glossary entries matching words present in passage text, 5 valid questions each)

- [ ] **Step 1: Write failing test validating all 24 reading passages & word-count bands**

Create `tests/unit/reading-catalog.test.ts` calling `validateReadingCatalog(READING_PASSAGES)` and asserting `ok === true`, 12 A1 + 12 A2 passages, all 6 themes represented, every glossary word actually appears in its passage, and 5 valid comprehension questions per passage.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/reading-catalog.test.ts`
Expected: FAIL.

- [ ] **Step 3: Extend `src/content/types.ts` & `scripts/validate-content.ts` and author all 24 passages**

Author all 12 A1 and 12 A2 passages listed in Section 5.3 with warm, curious, age-appropriate storytelling for a 10-year-old girl (including *The Friendly Cats of Istanbul*, *Breakfast on the Space Station*, *Mochi the Rescue Kitten*, etc.), clean sentence segmentation for synced audio playback, and Turkish glossaries.

- [ ] **Step 4: Run tests and `npm run validate:content`**

Run: `npm test -- tests/unit/reading-catalog.test.ts; npm run validate:content; npm run typecheck`
Expected: PASS, validator exits 0.

- [ ] **Step 5: Commit**

```bash
git add src/content/types.ts src/content/reading scripts/validate-content.ts tests/unit/reading-catalog.test.ts
git commit -m "feat: author 24 A1-A2 reading passages with Turkish glossaries and quizzes"
```

---

### Task 2: Interactive Reading Library UI, Sentence-Synced Audio & Reflection API

**Files:**
- Create: `src/components/reading/ReadingPlayer.tsx`, `src/app/learn/reading/page.tsx`, `src/app/learn/reading/[slug]/page.tsx`, `src/app/api/student/reading-reflection/route.ts`
- Test: `tests/unit/reading-ui.test.tsx`

**Interfaces:**
- Consumes: `READING_PASSAGES`, `useStudentPreferences`, `ExerciseRunner`, `src/db/schema.ts` (`readingReflections`)
- Produces:
  - `POST /api/student/reading-reflection` (student auth, body `{ passageId: string, responseText: string }` 1–500 chars → 201 saved to `reading_reflections`)
  - `<ReadingPlayer passage={...} />` supporting: Play Full Story (sequential sentence-by-sentence highlight + audio), Tap-any-sentence to replay that sentence, Tap highlighted glossary word for inline Turkish popup + audio, 5-question comprehension quiz, and optional personal reflection save.

- [ ] **Step 1: Write failing tests for inline glossary popup, sentence playback highlight, and reflection save**

Create `tests/unit/reading-ui.test.tsx` testing:
1. Clicking a highlighted glossary word opens its Turkish translation popover without navigating away.
2. Clicking "Listen to Story" highlights sentence 0 and invokes `speak` with sentence 0's exact text.
3. Submitting a reflection posts `{ passageId, responseText }` and rejects blank whitespace.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/reading-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `ReadingPlayer.tsx`, `/learn/reading/**`, and `POST /api/student/reading-reflection`**

Ensure `/learn/reading` lets the learner filter by A1 / A2 / Theme (open access to all 24 stories) and displays earned crowns on completed stories.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/reading-ui.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/reading src/app/learn/reading src/app/api/student/reading-reflection tests/unit/reading-ui.test.tsx
git commit -m "feat: add interactive Reading Library UI with inline Turkish glossary and reflections"
```

---

### Task 3: Author 20 Progressive Speaking Ladders (100 Prompts) & Update `build-audio.py`

**Files:**
- Modify: `src/content/types.ts`, `scripts/validate-content.ts`, `scripts/build-audio.py`
- Create: `src/content/speaking/ladders-01-10.ts`, `src/content/speaking/ladders-11-20.ts`, `src/content/speaking/index.ts`
- Test: `tests/unit/speaking-catalog.test.ts`

**Interfaces:**
- Consumes: `src/content/types.ts`
- Produces:
  - `SpeakingRung` (`rungIndex: 1 | 2 | 3 | 4 | 5`, `level: 'A1' | 'A2'`, `questionType: 'yes_no' | 'what_which' | 'when_where_who' | 'why_how' | 'story_stretch'`, `promptEn`, `promptTr`, `starters: [string, string]`, `modelAnswerEn`, `modelAnswerTr`)
  - `SpeakingLadder` (`id`, `slug`, `order` 1–20, `titleEn`, `titleTr`, `emoji`, `rungs: [SpeakingRung, SpeakingRung, SpeakingRung, SpeakingRung, SpeakingRung]`)
  - `SPEAKING_LADDERS: readonly SpeakingLadder[]` (exact length `20`, `100` rungs total)
  - `validateSpeakingCatalog(ladders: SpeakingLadder[]): ValidationReport`
  - Updated `scripts/build-audio.py` reading `src/content/reading/*.ts` and `src/content/speaking/*.ts` (or an exported JSON dump `scripts/export-audio-phrases.ts`) to pre-render `en-US-AvaNeural` clips into `public/audio/` without exceeding the 45 MB budget.

- [ ] **Step 1: Write failing test validating all 20 ladders & exact 5-rung progressive escalation**

Create `tests/unit/speaking-catalog.test.ts` asserting `validateSpeakingCatalog(SPEAKING_LADDERS).ok === true`, exact 20 ladders × 5 rungs = 100 prompts, and every ladder strictly escalates `['yes_no', 'what_which', 'when_where_who', 'why_how', 'story_stretch']` with 2 sentence starters and EN+TR model answers.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/speaking-catalog.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author all 20 Speaking Ladders (100 prompts) and update `scripts/build-audio.py`**

Author all 20 themes from Section 5.4 (Hobbies, Food, Pets & Animals, ..., Favourite Place in Turkey, Shopping, A Funny Memory) with natural, progressive everyday questions (*"Do you like…?" → "What do you like…?" → "When/Where do you…?" → "Why…?" → "Tell me about…"*). Update `scripts/build-audio.py` + add `npm run audio:export-phrases` helper so neural clips can be regenerated cleanly for all new reading sentences & speaking prompts.

- [ ] **Step 4: Run tests and `npm run validate:content`**

Run: `npm test -- tests/unit/speaking-catalog.test.ts; npm run validate:content; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/types.ts src/content/speaking scripts/validate-content.ts scripts/build-audio.py tests/unit/speaking-catalog.test.ts
git commit -m "feat: author 20 progressive speaking ladders (100 prompts) and audio export script"
```

---

### Task 4: Browser Voice Recorder (`MediaRecorder` + IndexedDB Draft) & Speaking Studio UI

**Files:**
- Create: `src/lib/recorder.ts`, `src/components/speaking/SpeakingLadderPlayer.tsx`, `src/app/learn/speaking/page.tsx`, `src/app/learn/speaking/[ladderId]/page.tsx`
- Test: `tests/unit/recorder.test.ts`, `tests/unit/speaking-ui.test.tsx`

**Interfaces:**
- Consumes: `SPEAKING_LADDERS`, `POST /api/recordings`, `GET /api/recordings/[id]/audio`, `useStudentPreferences`, `MAX_RECORDING_DURATION_MS`
- Produces:
  - `pickSupportedAudioMime(isTypeSupported: (mime: string) => boolean): string | null` (prefers `audio/webm;codecs=opus` → `audio/webm` → `audio/mp4` → `audio/ogg;codecs=opus`)
  - `useVoiceRecorder(opts: { maxDurationMs?: number })` returning `{ state: 'idle' | 'recording' | 'recorded' | 'error'; errorCode?: 'mic_denied' | 'unsupported' | 'unknown'; durationMs; level; audioBlob; audioUrl; mimeType; start(); stop(); reset(); }`
  - `saveLocalRecordingDraft(draft)` / `loadLocalRecordingDrafts()` / `deleteLocalRecordingDraft(id)` (IndexedDB safety net)
  - Routes `/learn/speaking` (20 ladder cards with rung progress dots 1..5) and `/learn/speaking/[ladderId]` (progressive rung unlock + optional Free Practice toggle + Voice Assist + Hint/Yardım drawer + Record/Replay/Save + displays existing saved clip playback or *"Expired after 10 days"* badge + any adult sticker/note).

- [ ] **Step 1: Write failing tests for Safari MIME fallback, mic-denied handling, 60s auto-stop, and progressive rung UI**

Create `tests/unit/recorder.test.ts` testing:
1. `pickSupportedAudioMime` selects `audio/mp4` when `audio/webm*` returns `false` (Safari/iOS fallback) and returns `null` when none supported. *(Pins Review Focus #1)*
2. `useVoiceRecorder` sets `errorCode: 'mic_denied'` when `getUserMedia` rejects with `NotAllowedError` and auto-invokes `stop()` when elapsed reaches `60_000` ms. *(Pins Review Focus #1 & #2)*

Create `tests/unit/speaking-ui.test.tsx` testing:
1. Rung 1 starts unlocked, Rung 2 starts locked until Rung 1 is saved (or Free Practice toggle is enabled).
2. Clicking "💡 Need Help? / Yardım" reveals the Turkish prompt, 2 sentence starters, and "🔊 Hear Model Answer" button.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/recorder.test.ts tests/unit/speaking-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/recorder.ts`, `SpeakingLadderPlayer.tsx`, and `/learn/speaking/**`**

Wire Save button to store draft in IndexedDB first, upload `FormData` (`audio`, `ladderId`, `rungIndex`, `promptText`, `durationMs`) to `POST /api/recordings`, remove local draft on 201, advance unlocked rung, and trigger Luna celebration! Include optional non-blocking `SpeechRecognition` live caption preview when browser supports it.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/recorder.test.ts tests/unit/speaking-ui.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/recorder.ts src/components/speaking src/app/learn/speaking tests/unit/recorder.test.ts tests/unit/speaking-ui.test.tsx
git commit -m "feat: add Voice Recorder with Safari fallback, IndexedDB draft, and Speaking Studio UI"
```

---

### Task 5: Gamification Domain Engine (Ranks, Streak Freeze, 48+ Stickers, Daily Quest & Certificates)

**Files:**
- Create: `src/content/gamification/catalog.ts`, `src/lib/gamification.ts`
- Modify: `scripts/validate-content.ts` (validate ≥48 unique stickers, shop items, 24 brain breaks)
- Test: `tests/unit/gamification.test.ts`

**Interfaces:**
- Consumes: `GRAMMAR_UNITS`, `VOCAB_WORDS`, `READING_PASSAGES`, `SPEAKING_LADDERS`
- Produces:
  - `STICKER_CATALOG` (≥48 collectibles with `id`, `nameEn`, `nameTr`, `emoji`, `category`, `unlockRule`)
  - `SHOP_CATALOG` (outfits, hats, glasses, room furniture, pets, room themes with `id`, `slot`, `nameEn`, `nameTr`, `priceStars`, `svgKey`)
  - `BRAIN_BREAKS` (24 playful 15–30s activities with `id`, `emoji`, `textEn`, `textTr`, `seconds`)
  - `EXPLORER_RANKS` (6 ranks from *Seedling* to *A2 Master*)
  - `computeNextStreak(current: { streakDays: number; lastActiveDate: string | null; streakFreezeAvailable: boolean; streakFreezeRefreshedAt: Date | null }, todayIso: string, now: Date): { streakDays: number; streakFreezeAvailable: boolean; streakFreezeRefreshedAt: Date; freezeConsumed: boolean }`
  - `evaluateUnlockedStickers(snapshot: StudentProgressSnapshot, existingIds: Set<string>): string[]`
  - `buildTodaysAdventure(snapshot: StudentProgressSnapshot, assignments: ActiveAssignment[], dueVocabCount: number): DailyQuestTask[]` (3 tasks: pinned Focus assignment first → due SRS vocab → next unstarted guided lesson)
  - `evaluateCertificates(snapshot: StudentProgressSnapshot): { a1: CertificateStatus; a2: CertificateStatus }`

- [ ] **Step 1: Write failing tests for Streak Freeze, Sticker auto-unlocks, Daily Quest priority, and Certificate thresholds**

Create `tests/unit/gamification.test.ts` testing:
1. Missing 1 day (`lastActiveDate = '2026-12-06'`, `today = '2026-12-08'`) with `streakFreezeAvailable = true` keeps `streakDays` intact and sets `freezeConsumed = true, streakFreezeAvailable = false`; missing 2 days resets `streakDays` to `1`; after 7 days since `streakFreezeRefreshedAt`, shield replenishes. *(Pins Review Focus #4)*
2. `buildTodaysAdventure` puts active teacher/parent Focus assignments in Slot 1, due SRS review in Slot 2, and next recommended unit in Slot 3.
3. `evaluateCertificates` locks A1 at `19/24` grammar units with exact missing count `{ grammarRemaining: 1 }`, unlocks A1 at exact thresholds `(20, 200, 8, 6)`, and unlocks A2 only when both A1 and A2 thresholds `(13, 400, 8, 12)` pass. *(Pins Review Focus #5)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/gamification.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/content/gamification/catalog.ts` and `src/lib/gamification.ts`**

Keep every function pure and deterministic (accepting `now: Date` / `todayIso: string`) so tests have zero clock flakiness.

- [ ] **Step 4: Run tests and `npm run validate:content`**

Run: `npm test -- tests/unit/gamification.test.ts; npm run validate:content; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/gamification src/lib/gamification.ts scripts/validate-content.ts tests/unit/gamification.test.ts
git commit -m "feat: add gamification catalog, Streak Freeze, Daily Quest, and Certificate rules"
```

---

### Task 6: Prize Shop, Luna's Cozy Room, Sticker Album, Game Arcade, Brain Breaks, Mailbox & Certificates UI + APIs

**Files:**
- Create: `src/app/api/student/shop/buy/route.ts`, `src/app/api/student/room/route.ts`, `src/app/api/student/today/route.ts`, `src/app/api/student/mailbox/route.ts`, `src/components/student/MailboxModal.tsx`, `src/app/learn/shop/page.tsx`, `src/app/learn/stickers/page.tsx`, `src/app/learn/games/page.tsx`, `src/app/learn/break/page.tsx`, `src/app/learn/certificates/page.tsx`
- Modify: `src/components/student/HomeHub.tsx`, `src/app/page.tsx` (wire live Today's Adventure + Adult Mailbox envelope badge + Luna's equipped outfit/room preview)
- Test: `tests/unit/shop-and-gamification-api.test.ts`, `tests/unit/certificates-ui.test.tsx`

**Interfaces:**
- Consumes: `src/lib/gamification.ts`, `SHOP_CATALOG`, `STICKER_CATALOG`, `BRAIN_BREAKS`, `TopicMiniGame`, `src/db/schema.ts`
- Produces:
  - `POST /api/student/shop/buy` (body `{ itemId }`) → atomic conditional update `WHERE id = $1 AND stars_balance >= $price` + `INSERT INTO student_unlocks ... ON CONFLICT DO NOTHING`; returns `409` if already owned, `400` if insufficient stars, `200 { starsBalance, itemId }` on purchase
  - `PATCH /api/student/room` (body `{ avatarConfig, roomConfig }` validated against owned `student_unlocks`) → persists Luna's outfit & Cozy Room layout
  - `GET /api/student/today` → returns Today's Adventure 3 tasks, streak status, unread Adult Mailbox notes count, and active Real-Life Reward Milestones
  - `GET /api/student/mailbox` & `POST /api/student/mailbox` (marks feedback notes seen)
  - Printable CSS (`@media print`) on `/learn/certificates` producing clean A1 & A2 Mastery Certificates with learner's name & completion date.

- [ ] **Step 1: Write failing tests for atomic Shop spend (no double charge / negative balance) and Certificate lock/unlock UI**

Create `tests/unit/shop-and-gamification-api.test.ts` testing:
1. Purchasing a 50-star hat with `starsBalance = 50` succeeds (`starsBalance = 0`), and a concurrent/second purchase of the same item returns `409` without deducting stars again; purchasing a 60-star pet with `starsBalance = 50` returns `400` and leaves balance `50`. *(Pins Review Focus #3)*
2. `PATCH /api/student/room` rejects equipping an unowned `itemId` (`403`).

Create `tests/unit/certificates-ui.test.tsx` verifying locked A1 certificate renders exact remaining counts and unlocked A1 certificate renders student name + Print button. *(Pins Review Focus #5)*

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/shop-and-gamification-api.test.ts tests/unit/certificates-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement Shop/Room/Today/Mailbox APIs and all 5 gamification pages + HomeHub wiring**

Wire `HomeHub.tsx` to display Today's Adventure, glowing `💌 New Note!` Mailbox button whenever a parent/teacher leaves speaking feedback, current real-life reward goal progress bar (if configured), and Luna wearing her chosen outfit.

- [ ] **Step 4: Run full Phase 3 verification suite**

Run: `npm run validate:content; npm test; npm run typecheck; npm run build`
Expected: All curriculum validators, unit tests, component tests, typecheck, and production Next.js build PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/student src/app/learn src/components/student tests/unit/shop-and-gamification-api.test.ts tests/unit/certificates-ui.test.tsx
git commit -m "feat: add Prize Shop, Luna's Room, Stickers, Brain Breaks, Mailbox, and A1/A2 Certificates"
```
