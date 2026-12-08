# Phase 2: Complete A1–A2 Grammar Lab (40 Units) & 500-Word Repetitive Vocabulary Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Author and validate the complete 40-unit CEFR A1–A2 grammar curriculum (with Turkish explanations and L1 trap cards) and all 500 everyday vocabulary words across 25 themed sets, build the 5 reusable interactive exercise engines, the 5-stage repetitive Leitner SRS vocabulary engine, topic mini-games, and idempotent Neon progress sync APIs.

**Architecture:** Typed content modules under `src/content/` validated by a strict Zod-powered `npm run validate:content` CLI; pure, unit-tested domain logic for exercise grading, mastery crown calculation, and Leitner 5-box SRS scheduling (`src/lib/srs.ts`, `src/lib/grading.ts`); thin Next.js API routes persisting atomic, idempotent attempt events and SRS updates to Neon; and joyful, open-map student UI pages under `/learn/grammar/**` and `/learn/vocab/**`.

**Tech Stack:** Next.js 15, React 19, TypeScript (strict), Tailwind CSS v4, Drizzle ORM (Phase 1 schema), Zod `^3.24.2`, Vitest `^3.2.0`, `@testing-library/react`.

**Spec:** [docs/superpowers/specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md](../specs/2026-12-08-lunas-english-a1-a2-rebuild-design.md)

## Global Constraints

- **Rule 1 (Grammar):** All 40 CEFR A1–A2 units (24 A1 + 16 A2) must be present, ordered 1–40 across Worlds 1–7, each with visual rule cards, Turkish explanation, Turkish→English Trap Card (`trTrap`), audio examples, and ≥14 exercises spanning at least 3 distinct exercise types (Guided Practice + Mix & Play + Boss Challenge).
- **Rule 1 (Vocabulary):** Exactly **500 unique everyday words** across **25 themed sets × 20 words**, each with English word, Turkish meaning, emoji, CEFR tag (`A1 | A2`), part of speech, and EN+TR everyday example sentence.
- **Open Map with Guided Path:** All 40 grammar units and 25 vocab sets are freely accessible in any order, with a clear "Recommended Next" highlight.
- **Idempotent Progress Sync:** Retrying an attempt sync with the same `client_event_id` must never double-award stars, XP, or duplicate `attempt_events` rows.
- **Gentle, Turkish-Supportive UX:** Every exercise supports the global `🇹🇷 Yardım` toggle, accepts minor punctuation/case differences on typed fill-in answers, and re-queues missed vocabulary words inside the same session so the learner always ends on a win.

## Review Focus

1. **Case, whitespace, apostrophe, and contraction tolerance in typed exercises:** Typing `"doesn't"`, `"doesnt"`, or `"  Doesn’t  "` (curly apostrophe / extra spaces) in Fill-in-the-Blank or Spell Builder must be graded fairly and consistently (pinned in Task 4).
2. **Duplicate `client_event_id` replay on flaky Wi-Fi:** Re-submitting the exact same attempt batch twice to `POST /api/student/attempts` must return `200`, insert zero duplicate rows, and award zero duplicate stars (pinned in Task 7).
3. **Leitner SRS wrong-answer & Box-5 ceiling edge cases:** Answering wrong from Box 5 must drop the word to Box 1 (`nextReviewAt = +1 day`) and re-queue it in the active session; answering right at Box 5 must stay at Box 5 (`+30 days`) without overflowing to Box 6 (pinned in Task 6).
4. **Content integrity regressions:** Any duplicate word across the 25 vocab sets, out-of-bounds `correctIndex` in MCQ, missing Turkish trap card, or unit count ≠ 40 / word count ≠ 500 must fail `npm run validate:content` with a non-zero exit code (pinned in Task 1, Task 3, Task 5).
5. **Turkish character & keyboard safety on Spell Builder:** Clicking letter tiles or typing on a Turkish keyboard (e.g., uppercase `İ`/`ı`) must normalize safely without locking out English `i`/`I` answers (pinned in Task 4 & Task 6).

---

## File Structure

- `src/content/types.ts` — Zod schemas & TypeScript types for Grammar Units, Exercise Items (5 kinds), Vocab Sets, Vocab Words, Reading Passages, Speaking Ladders (shared across Phases 2–4).
- `src/content/grammar/world-1.ts` .. `src/content/grammar/world-7.ts` & `src/content/grammar/index.ts` — All 40 A1–A2 grammar units (Worlds 1–4 = A1 Units 1–24; Worlds 5–7 = A2 Units 25–40).
- `src/content/vocabulary/sets-01-05.ts` .. `src/content/vocabulary/sets-21-25.ts` & `src/content/vocabulary/index.ts` — All 500 everyday words across 25 sets × 20 words.
- `scripts/validate-content.ts` — Strict curriculum integrity validator (`npm run validate:content`).
- `src/lib/grading.ts` — Pure answer normalization (Turkish `İ/ı` safe, curly apostrophes, contractions), exercise checking for all 5 types, crown/star/XP calculation.
- `src/lib/srs.ts` — Pure Leitner 5-box scheduler (`advanceSrsBox`, `buildVocabSessionQueue`, `requeueMissedWord`, `computeGardenStats`).
- `src/components/exercises/` — `MultipleChoiceExercise.tsx`, `FillBlankExercise.tsx`, `SentenceBuilderExercise.tsx`, `SpotMistakeExercise.tsx`, `CategorySortExercise.tsx`, `ExerciseRunner.tsx`.
- `src/components/games/TopicMiniGame.tsx` — Quick topic game modes (`scramble | sprint | memory | truefalse | balloon`).
- `src/app/learn/grammar/page.tsx` & `src/app/learn/grammar/[slug]/page.tsx` — Open 7-World Grammar Map + 4-stage Grammar Unit Player (Learn → Guided Practice → Mix & Play → Boss Challenge + Mini-Game).
- `src/app/learn/vocab/page.tsx` & `src/app/learn/vocab/[setId]/page.tsx` — Visual 500-Word Garden + 5-Stage Repetitive Vocab Session Player (See & Hear → Quick Match → Listen & Catch → Spell Builder → Sentence Fit).
- `src/app/api/student/attempts/route.ts`, `src/app/api/student/vocab-review/route.ts`, `src/app/api/student/progress/route.ts` — Idempotent Neon sync endpoints.

---

### Task 1: Curriculum Type System & Strict Content Validator CLI

**Files:**
- Create: `src/content/types.ts`, `scripts/validate-content.ts`
- Modify: `package.json` (add `"validate:content": "tsx scripts/validate-content.ts"`)
- Test: `tests/unit/content-validator.test.ts`

**Interfaces:**
- Consumes: `zod`
- Produces:
  - Zod schemas & inferred types: `GrammarUnit`, `GrammarRuleCard`, `TurkishTrapCard`, `ExerciseItem` (discriminated union of `'mcq' | 'fill' | 'builder' | 'spot_mistake' | 'sort'`), `VocabSet`, `VocabWord`
  - `validateGrammarCatalog(units: GrammarUnit[]): ValidationReport`
  - `validateVocabCatalog(sets: VocabSet[], words: VocabWord[]): ValidationReport`

- [ ] **Step 1: Write failing tests for curriculum validation rules**

Create `tests/unit/content-validator.test.ts` asserting:
1. `validateGrammarCatalog` fails when count ≠ 40, when A1 count ≠ 24 or A2 count ≠ 16, when an MCQ `correctIndex` is out of range, when a unit has <14 exercises or <3 exercise kinds, or when `trTrap.mistakeEn`/`explanationTr` is blank.
2. `validateVocabCatalog` fails when set count ≠ 25, word count ≠ 500, any set has ≠ 20 words, duplicate normalized English words exist across sets, or Turkish meaning / example sentence is empty. *(Pins Review Focus #4)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/content-validator.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/content/types.ts` and `scripts/validate-content.ts`**

Define strict Zod schemas for all 5 exercise types (`mcq`, `fill`, `builder`, `spot_mistake`, `sort`), `GrammarUnit` (including `trExplanation`, `trTrap: { mistakeEn, correctEn, explanationTr }`, `ruleCards`, `guidedPractice` (6), `mixAndPlay` (6+), `bossChallenge` (5)), `VocabSet`, and `VocabWord` (`id`, `setId`, `word`, `turkish`, `emoji`, `cefr`, `partOfSpeech`, `phoneticTipTr?`, `exampleEn`, `exampleTr`). Wire `scripts/validate-content.ts` to run grammar + vocab validators (and reading/speaking once added in Phase 3) and exit `1` on any error.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/content-validator.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/types.ts scripts/validate-content.ts package.json tests/unit/content-validator.test.ts
git commit -m "feat: add curriculum Zod schemas and strict content validator"
```

---

### Task 2: Author A1 Grammar Worlds 1–4 (Units 1–24) with Turkish Support & Traps

**Files:**
- Create: `src/content/grammar/world-1.ts`, `src/content/grammar/world-2.ts`, `src/content/grammar/world-3.ts`, `src/content/grammar/world-4.ts`
- Test: `tests/unit/grammar-a1.test.ts`

**Interfaces:**
- Consumes: `GrammarUnit` from `src/content/types.ts`
- Produces:
  - `WORLD_1_UNITS` (Units 1–6), `WORLD_2_UNITS` (Units 7–12), `WORLD_3_UNITS` (Units 13–18), `WORLD_4_UNITS` (Units 19–24) matching Section 5.1 syllabus verbatim

- [ ] **Step 1: Write failing test pinning all 24 A1 unit IDs, orders, Turkish traps, and exercise quotas**

Create `tests/unit/grammar-a1.test.ts` verifying all 24 A1 units (`order` 1..24, `level: 'A1'`), each passing `GrammarUnitSchema.parse`, with ≥6 guided, ≥6 mix-and-play, 5 boss exercises, ≥3 exercise types, and non-empty Turkish explanations + L1 trap cards.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/grammar-a1.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author Worlds 1–4 (Units 1–24)**

Author kid-friendly, engaging A1 grammar content tailored for a 10-year-old girl (pets, school, hobbies, friendships, family, everyday Turkish-relatable scenes) with crystal-clear Turkish explanations and authentic Turkish→English trap cards for every unit (e.g., Unit 1 missing `am/is/are`, Unit 2 missing `a/an`, Unit 5 possessive `'s` vs Turkish suffix, Unit 11 `in/on/at` vs `-de/-da`, Unit 13/14 `do/does` & `-s`, Unit 17 Simple vs Continuous).

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/grammar-a1.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/grammar/world-1.ts src/content/grammar/world-2.ts src/content/grammar/world-3.ts src/content/grammar/world-4.ts tests/unit/grammar-a1.test.ts
git commit -m "feat: author all 24 A1 grammar units with Turkish traps and exercises"
```

---

### Task 3: Author A2 Grammar Worlds 5–7 (Units 25–40) & Grammar Registry Index

**Files:**
- Create: `src/content/grammar/world-5.ts`, `src/content/grammar/world-6.ts`, `src/content/grammar/world-7.ts`, `src/content/grammar/index.ts`
- Test: `tests/unit/grammar-full.test.ts`

**Interfaces:**
- Consumes: `GrammarUnit`, `WORLD_1_UNITS`..`WORLD_4_UNITS`
- Produces:
  - `GRAMMAR_WORLDS` (7 world metadata objects with EN/TR titles, emoji, level, accent color)
  - `GRAMMAR_UNITS: readonly GrammarUnit[]` (all 40 units in order 1..40)
  - `getGrammarUnitBySlug(slug: string): GrammarUnit | undefined`

- [ ] **Step 1: Write failing test validating all 40 A1–A2 units via `validateGrammarCatalog`**

Create `tests/unit/grammar-full.test.ts` calling `validateGrammarCatalog(GRAMMAR_UNITS)` and asserting `ok === true`, 24 A1 + 16 A2 units, unique slugs, and specific A2 landmarks (Unit 26 irregular verbs, Unit 33 Present Perfect vs Past Simple with Turkish `-di/-miş` trap, Unit 39 Zero & First Conditionals, Unit 40 Verb Patterns + Relative Clauses + Passive Intro). *(Pins Review Focus #4)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/grammar-full.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author Worlds 5–7 (Units 25–40) and `src/content/grammar/index.ts`**

Author all 16 A2 units matching Section 5.1 syllabus verbatim, keeping sentences lively and age-appropriate for a 10-year-old girl, with explicit Turkish L1 contrast notes on every unit.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/grammar-full.test.ts; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/grammar tests/unit/grammar-full.test.ts
git commit -m "feat: author all 16 A2 grammar units and complete 40-unit A1-A2 registry"
```

---

### Task 4: Answer Grading Engine, 5 Reusable Exercise Components & Grammar Lab UI

**Files:**
- Create: `src/lib/grading.ts`, `src/components/exercises/MultipleChoiceExercise.tsx`, `src/components/exercises/FillBlankExercise.tsx`, `src/components/exercises/SentenceBuilderExercise.tsx`, `src/components/exercises/SpotMistakeExercise.tsx`, `src/components/exercises/CategorySortExercise.tsx`, `src/components/exercises/ExerciseRunner.tsx`, `src/components/games/TopicMiniGame.tsx`, `src/app/learn/grammar/page.tsx`, `src/app/learn/grammar/[slug]/page.tsx`
- Test: `tests/unit/grading.test.ts`, `tests/unit/grammar-ui.test.tsx`

**Interfaces:**
- Consumes: `GRAMMAR_UNITS`, `GRAMMAR_WORLDS`, `ExerciseItem`, `useStudentPreferences`
- Produces:
  - `normalizeAnswer(input: string): string` (handles Turkish `İ/ı` → `i`, curly apostrophes `’` → `'`, collapsed whitespace, trailing punctuation)
  - `gradeExercise(item: ExerciseItem, submission: ExerciseSubmission): { correct: boolean; expectedDisplay: string; hintTr?: string }`
  - `calculateCrowns(correctCount: number, totalCount: number): 0 | 1 | 2 | 3` (`>=90% → 3`, `>=70% → 2`, `>=50% → 1`, else `0`)
  - `<ExerciseRunner items={...} onAnswer={...} onComplete={...} />`
  - `<TopicMiniGame mode={...} items={...} onFinish={...} />`
  - Routes `/learn/grammar` (open 7-World map + A1/A2 filter + Recommended Next banner) and `/learn/grammar/[slug]` (4-stage unit player: Learn → Guided Practice → Mix & Play → Boss Challenge + Mini-Game)

- [ ] **Step 1: Write failing tests for normalization (Turkish keyboard & contractions), grading, crowns, and Grammar Lab UI**

Create `tests/unit/grading.test.ts` testing:
1. `normalizeAnswer("  Doesn’t! ")` === `"doesn't"` and `normalizeAnswer("İs")` === `"is"` (Turkish `İ` safe). *(Pins Review Focus #1 & #5)*
2. `gradeExercise` accepts alternate accepted forms (e.g. `"does not"` / `"doesn't"`) on `'fill'` items, verifies exact token sequence on `'builder'`, verifies corrected span on `'spot_mistake'`, and verifies category buckets on `'sort'`.
3. `calculateCrowns` matches exact thresholds (`5/5 → 3`, `4/5 → 2`, `3/5 → 1`, `2/5 → 0`).

Create `tests/unit/grammar-ui.test.tsx` verifying `/learn/grammar/[slug]` renders visual rule cards, toggles Turkish Trap Card when `🇹🇷 Yardım` is on/off, lets the learner complete a guided question, and exposes tap-to-hear audio buttons.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/grading.test.ts tests/unit/grammar-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `grading.ts`, all 5 exercise components, `ExerciseRunner`, `TopicMiniGame`, and `/learn/grammar/**` pages**

- Use `input.replace(/İ/g, 'I').replace(/ı/g, 'i').toLowerCase()` before punctuation/whitespace normalization so Turkish keyboard input never causes false rejections.
- Ensure every unit in `/learn/grammar` is clickable immediately (open map) while highlighting the first incomplete unit as "⭐ Recommended Next".

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/grading.test.ts tests/unit/grammar-ui.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/grading.ts src/components/exercises src/components/games src/app/learn/grammar tests/unit/grading.test.ts tests/unit/grammar-ui.test.tsx
git commit -m "feat: add 5 exercise engines, topic mini-games, and A1-A2 Grammar Lab UI"
```

---

### Task 5: Author All 500 Everyday Words Across 25 Themed Sets

**Files:**
- Create: `src/content/vocabulary/sets-01-05.ts`, `src/content/vocabulary/sets-06-10.ts`, `src/content/vocabulary/sets-11-15.ts`, `src/content/vocabulary/sets-16-20.ts`, `src/content/vocabulary/sets-21-25.ts`, `src/content/vocabulary/index.ts`
- Test: `tests/unit/vocabulary-500.test.ts`

**Interfaces:**
- Consumes: `VocabSet`, `VocabWord`, `validateVocabCatalog`
- Produces:
  - `VOCAB_SETS: readonly VocabSet[]` (25 themed everyday sets matching Section 5.2 verbatim)
  - `VOCAB_WORDS: readonly VocabWord[]` (exact length `500`, 20 unique words per set, A1 & A2 everyday words with Turkish meanings, optional `phoneticTipTr` for Turkish pronunciation traps like `th`, `w/v`, silent letters, and EN+TR everyday sentences)
  - `getWordsBySetId(setId: string): VocabWord[]`
  - `getWordById(wordId: string): VocabWord | undefined`

- [ ] **Step 1: Write failing test pinning exactly 500 unique words across 25 sets via `validateVocabCatalog`**

Create `tests/unit/vocabulary-500.test.ts` asserting:
1. `VOCAB_SETS` has length `25`, `VOCAB_WORDS` has length `500`.
2. `validateVocabCatalog(VOCAB_SETS, VOCAB_WORDS).ok === true` (zero duplicate English words across all 25 sets, every set has 20 words, both A1 and A2 words represented, every word has `turkish`, `emoji`, `exampleEn`, `exampleTr`). *(Pins Review Focus #4)*

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/vocabulary-500.test.ts`
Expected: FAIL.

- [ ] **Step 3: Author all 25 themed sets (500 everyday words) & `src/content/vocabulary/index.ts`**

Build directly on the best real-life words from v2 while curating and expanding cleanly into 25 cohesive 20-word daily-life sets with accurate Turkish meanings and kid-relatable example sentences (zero duplicates across sets).

- [ ] **Step 4: Run tests and `npm run validate:content`**

Run: `npm test -- tests/unit/vocabulary-500.test.ts; npm run validate:content; npm run typecheck`
Expected: All 500 words and 40 grammar units pass validation with exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/content/vocabulary tests/unit/vocabulary-500.test.ts
git commit -m "feat: author 500 everyday A1-A2 vocabulary words across 25 themed sets"
```

---

### Task 6: Leitner 5-Box SRS Scheduler & 5-Stage Repetitive Vocabulary Session UI

**Files:**
- Create: `src/lib/srs.ts`, `src/components/vocab/VocabGarden.tsx`, `src/components/vocab/VocabSessionPlayer.tsx`, `src/app/learn/vocab/page.tsx`, `src/app/learn/vocab/[setId]/page.tsx`
- Test: `tests/unit/srs.test.ts`, `tests/unit/vocab-session.test.tsx`

**Interfaces:**
- Consumes: `VOCAB_SETS`, `VOCAB_WORDS`, `normalizeAnswer`, `useStudentPreferences`
- Produces:
  - `LEITNER_INTERVAL_DAYS = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 } as const`
  - `advanceSrsBox(state: SrsRecord | null, wasCorrect: boolean, now: Date): SrsRecord`
  - `buildVocabSessionQueue(setWords: VocabWord[], srsMap: Map<string, SrsRecord>, opts: { maxWords: number; now: Date }): VocabWord[]` (prioritizes due review words first, fills remainder up to `maxWords` (default 6) with unseen words)
  - `computeGardenStats(words: readonly VocabWord[], srsMap: Map<string, SrsRecord>): { total: 500; unseen: number; sprouting: number; blooming: number; mastered: number }` (`box 0 → unseen`, `1-2 → sprouting`, `3-4 → blooming`, `5 → mastered`)
  - `<VocabSessionPlayer words={...} onStageAttempt={...} onSessionComplete={...} />` running all 5 stages: `1. See & Hear → 2. Quick Match → 3. Listen & Catch → 4. Spell Builder → 5. Sentence Fit`, re-queuing missed words before finishing.

- [ ] **Step 1: Write failing tests for Leitner SRS scheduling, wrong-answer re-queuing, and 5-stage session flow**

Create `tests/unit/srs.test.ts` testing:
1. New word answered correctly → Box 1 → Box 2 (`+3d`); Box 4 correct → Box 5 (`+30d`); Box 5 correct → stays Box 5 (`+30d`, never 6).
2. Box 5 wrong → drops to Box 1 (`+1d`) and increments `wrongCount`. *(Pins Review Focus #3)*
3. `buildVocabSessionQueue` places overdue Box-1/Box-2 words ahead of unseen words and caps at `maxWords`.
4. `computeGardenStats` totals always equal `500`.

Create `tests/unit/vocab-session.test.tsx` verifying:
1. `<VocabSessionPlayer />` progresses through all 5 stages (`See & Hear`, `Quick Match`, `Listen & Catch`, `Spell Builder`, `Sentence Fit`).
2. Missing a word in Stage 4 or 5 re-queues that word for a gentle retry before triggering `onSessionComplete`.
3. Spell Builder accepts both tile clicks and Turkish-keyboard `İ/i` typing cleanly. *(Pins Review Focus #5)*

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/unit/srs.test.ts tests/unit/vocab-session.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/srs.ts`, `VocabGarden.tsx`, `VocabSessionPlayer.tsx`, and `/learn/vocab/**`**

Build the interactive 500-Word Garden visual progress board at `/learn/vocab` (showing overall 500-word ring + all 25 set cards with New/Sprouting/Blooming/Mastered counts + "Review Due Words" button) and the 5-stage repetitive player at `/learn/vocab/[setId]`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test -- tests/unit/srs.test.ts tests/unit/vocab-session.test.tsx; npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/srs.ts src/components/vocab src/app/learn/vocab tests/unit/srs.test.ts tests/unit/vocab-session.test.tsx
git commit -m "feat: add Leitner 5-box SRS engine and 5-stage 500-word repetitive vocab UI"
```

---

### Task 7: Idempotent Student Progress, Attempts & SRS Neon Sync APIs

**Files:**
- Create: `src/lib/progress-service.ts`, `src/app/api/student/attempts/route.ts`, `src/app/api/student/vocab-review/route.ts`, `src/app/api/student/progress/route.ts`
- Modify: `src/app/learn/grammar/[slug]/page.tsx`, `src/app/learn/vocab/[setId]/page.tsx` (wire live API persistence + demo-mode graceful fallback)
- Test: `tests/unit/progress-sync.test.ts`

**Interfaces:**
- Consumes: `src/db/schema.ts`, `src/lib/auth/session.ts`, `src/lib/srs.ts`, `src/lib/grading.ts`
- Produces:
  - `POST /api/student/attempts` body `{ events: Array<{ clientEventId, topicType, topicId, questionId, promptText, expectedAnswer, chosenAnswer, wasCorrect, answeredAt }>, topicCompletion?: { topicType, topicId, score, total } }` → atomic transaction inserting `attemptEvents` (`ON CONFLICT(student_id, client_event_id) DO NOTHING`), updating `topicProgress` (monotonic best crowns/score), and awarding stars/XP **only for newly inserted events** (plus first-time/improved crown bonuses)
  - `POST /api/student/vocab-review` body `{ reviews: Array<{ clientEventId, wordId, wasCorrect, reviewedAt }> }` → atomic transaction updating `vocabSrs` via `advanceSrsBox` + recording attempt event idempotently
  - `GET /api/student/progress` → returns student summary (`starsBalance`, `xp`, `streakDays`, `topicProgress[]`, `vocabSrs[]`) for the signed-in student

- [ ] **Step 1: Write failing tests for idempotent attempt sync, monotonic crown upgrades, and SRS persistence**

Create `tests/unit/progress-sync.test.ts` testing:
1. Submitting a batch of 5 attempts twice with identical `clientEventId`s inserts 5 rows total and awards stars only once. *(Pins Review Focus #2)*
2. Replaying a grammar unit and scoring lower (1 crown after previously earning 3 crowns) never downgrades `topicProgress.crowns` or `bestScore`.
3. `POST /api/student/vocab-review` advances `vocabSrs.box` accurately and skips duplicate `clientEventId` replays.
4. Unauthenticated request returns `401`; adult cookie calling student-write endpoint returns `403`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/progress-sync.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/progress-service.ts`, the 3 API routes, and wire Grammar/Vocab players**

Implement `recordStudentAttempts(db, studentId, payload)` and `recordVocabReviews(db, studentId, payload)` inside a single DB transaction (`db.transaction(...)`). Update Grammar and Vocab client views to generate UUID `clientEventId`s and POST when signed in (keeping Demo Mode local-only without errors).

- [ ] **Step 4: Run full Phase 2 verification suite**

Run: `npm run validate:content; npm test; npm run typecheck; npm run build`
Expected: 40 grammar units + 500 words validated, all unit/component tests PASS, zero TS errors, Next.js build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/lib/progress-service.ts src/app/api/student src/app/learn/grammar src/app/learn/vocab tests/unit/progress-sync.test.ts
git commit -m "feat: add idempotent Neon sync APIs for grammar progress, attempts, and vocab SRS"
```
