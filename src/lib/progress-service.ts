import { and, eq, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { DEFAULT_COURSE_ID, getCoursePackage, getCourseTopicAliases, resolveCourseTopic } from '@/content/courses/registry';
import type { CourseTopicType } from '@/content/courses/types';
import { GRAMMAR_UNITS } from '@/content/grammar';
import { READING_PASSAGES } from '@/content/reading';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { VOCAB_SETS, VOCAB_WORDS } from '@/content/vocabulary';
import type { ReadingTheme } from '@/content/types';
import type { DbClient } from '@/db';
import {
  assignments,
  attemptEvents,
  speakingRecordings,
  studentUnlocks,
  students,
  topicProgress,
  vocabSrs,
} from '@/db/schema';
import { AuthError } from '@/lib/auth/rbac';
import {
  computeNextStreak,
  evaluateCertificates,
  evaluateUnlockedStickers,
  getExplorerRankProgress,
  type StudentProgressSnapshot,
} from '@/lib/gamification';
import { calculateCrowns } from '@/lib/grading';
import { advanceSrsBox, type LeitnerBox, type SrsRecord } from '@/lib/srs';

const GRAMMAR_UNIT_BY_ID = new Map(GRAMMAR_UNITS.map((u) => [u.id, u]));
const GRAMMAR_UNIT_BY_SLUG = new Map(GRAMMAR_UNITS.map((u) => [u.slug, u]));
const VOCAB_WORD_BY_ID = new Map(VOCAB_WORDS.map((w) => [w.id, w]));
const READING_BY_ID = new Map(READING_PASSAGES.map((p) => [p.id, p]));
const READING_BY_SLUG = new Map(READING_PASSAGES.map((p) => [p.slug, p]));

const STARS_PER_CORRECT_ATTEMPT = 3;
const XP_PER_CORRECT_ATTEMPT = 10;
const XP_PER_EFFORT_ATTEMPT = 2;
const STARS_PER_CROWN_UPGRADE = 5;
const XP_PER_CROWN_UPGRADE = 15;
const STARS_PER_CORRECT_VOCAB = 2;
const XP_PER_CORRECT_VOCAB = 8;

export const attemptEventInputSchema = z.object({
  clientEventId: z.string().trim().min(1).max(128),
  topicType: z.string().trim().min(1).max(64),
  topicId: z.string().trim().min(1).max(128),
  questionId: z.string().trim().min(1).max(128),
  promptText: z.string().min(1).max(1000),
  expectedAnswer: z.string().max(500),
  chosenAnswer: z.string().max(500),
  wasCorrect: z.boolean(),
  answeredAt: z.union([z.string().datetime(), z.date()]).optional(),
});

export const topicCompletionInputSchema = z.object({
  topicType: z.string().trim().min(1).max(64),
  topicId: z.string().trim().min(1).max(128),
  score: z.number().int().min(0),
  total: z.number().int().min(1),
});

export const recordAttemptsPayloadSchema = z.object({
  courseId: z.string().trim().min(1).max(128).default(DEFAULT_COURSE_ID),
  events: z.array(attemptEventInputSchema).max(200),
  topicCompletion: topicCompletionInputSchema.optional(),
});

export const vocabReviewItemSchema = z.object({
  clientEventId: z.string().trim().min(1).max(128),
  wordId: z.string().trim().min(1).max(128),
  wasCorrect: z.boolean(),
  reviewedAt: z.union([z.string().datetime(), z.date()]).optional(),
  promptText: z.string().max(500).optional(),
  expectedAnswer: z.string().max(500).optional(),
  chosenAnswer: z.string().max(500).optional(),
});

export const recordVocabReviewsPayloadSchema = z.object({
  courseId: z.string().trim().min(1).max(128).default(DEFAULT_COURSE_ID),
  reviews: z.array(vocabReviewItemSchema).min(1).max(100),
});

export type RecordAttemptsPayload = z.infer<typeof recordAttemptsPayloadSchema>;
export type RecordVocabReviewsPayload = z.infer<typeof recordVocabReviewsPayloadSchema>;

function toDate(value: string | Date | undefined, fallback: Date): Date {
  if (!value) return fallback;
  return value instanceof Date ? value : new Date(value);
}

function clampLeitnerBox(box: number): LeitnerBox {
  if (box <= 1) return 1;
  if (box === 2) return 2;
  if (box === 3) return 3;
  if (box === 4) return 4;
  return 5;
}

export interface SnapshotSourceRows {
  streakDays: number;
  totalStarsEarned: number;
  xp: number;
  topicProgressRows: ReadonlyArray<{
    topicType: string;
    topicId: string;
    status: string;
    crowns: number;
  }>;
  vocabSrsRows: ReadonlyArray<{
    wordId: string;
    box: number;
  }>;
  speakingRecordingRows: ReadonlyArray<{
    ladderId: string;
    rungIndex: number;
  }>;
}

export function buildStudentSnapshotFromRows(
  source: SnapshotSourceRows,
  courseId: string = DEFAULT_COURSE_ID,
): StudentProgressSnapshot {
  const course = getCoursePackage(courseId);
  if (!course) throw new AuthError(404, 'Course not found');
  const grammarUnits = course.topics.grammar.filter(item => resolveCourseTopic(courseId, 'grammar', item.id));
  const readingPassages = course.topics.reading.filter(item => resolveCourseTopic(courseId, 'reading', item.id));
  const vocabSets = course.topics.vocab.filter(item => resolveCourseTopic(courseId, 'vocab', item.id));
  const vocabSetIds = new Set(vocabSets.map(item => item.id));
  const vocabWords = course.vocabularyWords.filter(item => vocabSetIds.has(item.setId));
  const speakingLadders = course.topics.speaking.filter(item => resolveCourseTopic(courseId, 'speaking', item.id));
  const completedGrammarIds = new Set<string>();
  let grammarA1Completed = 0;
  let grammarA2Completed = 0;
  let grammarTotalCrowns = 0;

  const completedReadingIds = new Set<string>();
  let readingA1Completed = 0;
  let readingA2Completed = 0;

  for (const row of source.topicProgressRows) {
    if (row.topicType === 'grammar') {
      grammarTotalCrowns += Math.max(0, row.crowns);
      const unit = grammarUnits.find(item => item.id === row.topicId || item.slug === row.topicId);
      if (unit && (row.crowns >= 1 || row.status === 'completed')) {
        if (!completedGrammarIds.has(unit.id)) {
          completedGrammarIds.add(unit.id);
          if (unit.level === 'A1') grammarA1Completed += 1;
          else grammarA2Completed += 1;
        }
      }
    } else if (row.topicType === 'reading') {
      const passage = readingPassages.find(item => item.id === row.topicId || item.slug === row.topicId);
      if (passage && (row.crowns >= 1 || row.status === 'completed')) {
        if (!completedReadingIds.has(passage.id)) {
          completedReadingIds.add(passage.id);
          if (passage.level === 'A1') readingA1Completed += 1;
          else readingA2Completed += 1;
        }
      }
    }
  }

  const grammarCompletedWorlds: number[] = [];
  for (let world = 1; world <= 7; world += 1) {
    const worldUnits = grammarUnits.filter((u) => u.world === world);
    if (
      worldUnits.length > 0 &&
      worldUnits.every((u) => completedGrammarIds.has(u.id))
    ) {
      grammarCompletedWorlds.push(world);
    }
  }

  const readingThemes = new Set<ReadingTheme>(readingPassages.map((p) => p.theme));
  const readingCompletedThemes: ReadingTheme[] = [];
  for (const theme of readingThemes) {
    const themePassages = readingPassages.filter((p) => p.theme === theme);
    if (
      themePassages.length > 0 &&
      themePassages.every((p) => completedReadingIds.has(p.id))
    ) {
      readingCompletedThemes.push(theme);
    }
  }

  let vocabTotalMastered = 0;
  let vocabA1Mastered = 0;
  const vocabSetsSeen = new Set<string>();
  const vocabMasteredBySet = new Map<string, number>();

  for (const row of source.vocabSrsRows) {
    const vocabWord = vocabWords.find(word => word.id === row.wordId);
    if (vocabWord) {
      vocabSetsSeen.add(vocabWord.setId);
    }
    if (row.box >= 3) {
      vocabTotalMastered += 1;
      if (vocabWord) {
        if (vocabWord.cefr === 'A1') {
          vocabA1Mastered += 1;
        }
        vocabMasteredBySet.set(
          vocabWord.setId,
          (vocabMasteredBySet.get(vocabWord.setId) ?? 0) + 1,
        );
      }
    }
  }

  const speakingLaddersSet = new Set<string>();
  const speakingRungKeys = new Set<string>();
  for (const rec of source.speakingRecordingRows) {
    speakingLaddersSet.add(rec.ladderId);
    speakingRungKeys.add(`${rec.ladderId}:${rec.rungIndex}`);
  }

  const nextGrammar = grammarUnits.find((u) => !completedGrammarIds.has(u.id));
  const nextVocab = vocabSets.find(
    (set) => (vocabMasteredBySet.get(set.id) ?? 0) < vocabWords.filter(word => word.setId === set.id).length,
  );
  const nextReading = readingPassages.find((p) => !completedReadingIds.has(p.id));
  const nextSpeaking = speakingLadders.find(
    (l) => !speakingLaddersSet.has(l.id) && !speakingLaddersSet.has(l.slug),
  );

  return {
    grammarA1Completed,
    grammarA2Completed,
    grammarCompletedWorlds,
    grammarTotalCrowns,
    vocabA1Mastered,
    vocabTotalMastered,
    vocabSetsStarted: vocabSetsSeen.size,
    readingA1Completed,
    readingA2Completed,
    readingCompletedThemes,
    speakingRungsSaved: speakingRungKeys.size,
    speakingLaddersWithRecordings: speakingLaddersSet.size,
    streakDays: source.streakDays,
    totalStarsEarned: source.totalStarsEarned,
    xp: source.xp,
    nextGrammarUnit: nextGrammar
      ? {
          id: nextGrammar.id,
          slug: nextGrammar.slug,
          titleEn: nextGrammar.titleEn,
          titleTr: nextGrammar.titleTr,
          emoji: nextGrammar.emoji,
        }
      : null,
    nextVocabSet: nextVocab
      ? {
          id: nextVocab.id,
          slug: nextVocab.id,
          titleEn: nextVocab.titleEn,
          titleTr: nextVocab.titleTr,
          emoji: nextVocab.emoji,
        }
      : null,
    nextReadingPassage: nextReading
      ? {
          id: nextReading.id,
          slug: nextReading.slug,
          titleEn: nextReading.titleEn,
          titleTr: nextReading.titleTr,
          emoji: nextReading.emoji,
        }
      : null,
    nextSpeakingLadder: nextSpeaking
      ? {
          id: nextSpeaking.id,
          slug: nextSpeaking.slug,
          titleEn: nextSpeaking.titleEn,
          titleTr: nextSpeaking.titleTr,
          emoji: nextSpeaking.emoji,
        }
      : null,
  };
}

export async function recordStudentAttempts(
  db: DbClient,
  studentId: string,
  rawPayload: unknown,
  now: Date = new Date(),
): Promise<{
  courseId: string;
  insertedCount: number;
  duplicateCount: number;
  starsAwarded: number;
  xpAwarded: number;
  starsBalance: number;
  xp: number;
  streakDays: number;
  newlyUnlockedStickers: string[];
  topicProgress: {
    topicType: string;
    topicId: string;
    status: 'not_started' | 'in_progress' | 'completed';
    crowns: number;
    bestScore: number;
    attempts: number;
  } | null;
}> {
  const parsed = recordAttemptsPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid attempts payload');
  }
  const { courseId } = parsed.data;

  return db.transaction(async (tx) => {
    const studentRows = await tx
      .select()
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    const student = studentRows[0];
    if (!student) {
      throw new AuthError(404, 'Student not found');
    }

    let insertedCount = 0;
    let correctInsertedCount = 0;

    if (parsed.data.events.length > 0) {
      const inserted = await tx
        .insert(attemptEvents)
        .values(
          parsed.data.events.map((evt) => ({
            studentId,
            courseId,
            clientEventId: evt.clientEventId,
            topicType: evt.topicType,
            topicId: evt.topicId,
            questionId: evt.questionId,
            promptText: evt.promptText,
            expectedAnswer: evt.expectedAnswer,
            chosenAnswer: evt.chosenAnswer,
            wasCorrect: evt.wasCorrect,
            answeredAt: toDate(evt.answeredAt, now),
          })),
        )
        .onConflictDoNothing({
          target: [attemptEvents.studentId, attemptEvents.courseId, attemptEvents.clientEventId],
        })
        .returning({
          id: attemptEvents.id,
          wasCorrect: attemptEvents.wasCorrect,
        });

      insertedCount = inserted.length;
      correctInsertedCount = inserted.filter((row) => row.wasCorrect).length;
    }

    const duplicateCount = parsed.data.events.length - insertedCount;
    const incorrectInsertedCount = insertedCount - correctInsertedCount;

    let starsAwarded = correctInsertedCount * STARS_PER_CORRECT_ATTEMPT;
    let xpAwarded =
      correctInsertedCount * XP_PER_CORRECT_ATTEMPT +
      incorrectInsertedCount * XP_PER_EFFORT_ATTEMPT;

    let updatedTopic: {
      topicType: string;
      topicId: string;
      status: 'not_started' | 'in_progress' | 'completed';
      crowns: number;
      bestScore: number;
      attempts: number;
    } | null = null;

    let crownDelta = 0;

    if (parsed.data.topicCompletion) {
      const comp = parsed.data.topicCompletion;
      const newCrowns = calculateCrowns(comp.score, comp.total);
      const newScore = Math.min(100, Math.round((comp.score / comp.total) * 100));

      const existingRows = await tx
        .select()
        .from(topicProgress)
        .where(
          and(
            eq(topicProgress.studentId, studentId),
            eq(topicProgress.courseId, courseId),
            eq(topicProgress.topicType, comp.topicType),
            eq(topicProgress.topicId, comp.topicId),
          ),
        )
        .limit(1);

      const existing = existingRows[0];
      const prevCrowns = existing?.crowns ?? 0;
      const prevBestScore = existing?.bestScore ?? 0;

      const bestCrowns = Math.max(prevCrowns, newCrowns);
      const bestScore = Math.max(prevBestScore, newScore);
      crownDelta = Math.max(0, bestCrowns - prevCrowns);

      const nextStatus: 'not_started' | 'in_progress' | 'completed' =
        bestCrowns >= 1 || existing?.status === 'completed'
          ? 'completed'
          : 'in_progress';

      const nextAttempts =
        (existing?.attempts ?? 0) + (insertedCount > 0 || !existing ? 1 : 0);
      const completedAt =
        existing?.completedAt ?? (nextStatus === 'completed' ? now : null);

      await tx
        .insert(topicProgress)
        .values({
          studentId,
          courseId,
          topicType: comp.topicType,
          topicId: comp.topicId,
          status: nextStatus,
          crowns: bestCrowns,
          bestScore,
          attempts: nextAttempts,
          completedAt,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            topicProgress.studentId,
            topicProgress.courseId,
            topicProgress.topicType,
            topicProgress.topicId,
          ],
          set: {
            status: nextStatus,
            crowns: bestCrowns,
            bestScore,
            attempts: nextAttempts,
            completedAt,
            updatedAt: now,
          },
        });

      starsAwarded += crownDelta * STARS_PER_CROWN_UPGRADE;
      xpAwarded += crownDelta * XP_PER_CROWN_UPGRADE;

      if (bestCrowns >= 1) {
        await tx
          .update(assignments)
          .set({ completedAt: now })
          .where(
            and(
              eq(assignments.studentId, studentId),
              eq(assignments.courseId, courseId),
              eq(assignments.topicType, comp.topicType),
              inArray(assignments.topicId, getCourseTopicAliases(courseId, comp.topicType as CourseTopicType, comp.topicId).length
                ? getCourseTopicAliases(courseId, comp.topicType as CourseTopicType, comp.topicId) : [comp.topicId]),
              isNull(assignments.completedAt),
            ),
          );
      }

      updatedTopic = {
        topicType: comp.topicType,
        topicId: comp.topicId,
        status: nextStatus,
        crowns: bestCrowns,
        bestScore,
        attempts: nextAttempts,
      };
    }

    let nextStarsBalance = student.starsBalance;
    let nextTotalStars = student.totalStarsEarned;
    let nextXp = student.xp;
    let nextStreakDays = student.streakDays;
    let newlyUnlockedStickers: string[] = [];

    if (insertedCount > 0 || crownDelta > 0) {
      const todayIso = now.toISOString().slice(0, 10);
      const streak = computeNextStreak(
        {
          streakDays: student.streakDays,
          lastActiveDate: student.lastActiveDate,
          streakFreezeAvailable: student.streakFreezeAvailable,
          streakFreezeRefreshedAt: student.streakFreezeRefreshedAt,
        },
        todayIso,
        now,
      );

      nextStarsBalance = student.starsBalance + starsAwarded;
      nextTotalStars = student.totalStarsEarned + starsAwarded;
      nextXp = student.xp + xpAwarded;
      nextStreakDays = streak.streakDays;

      await tx
        .update(students)
        .set({
          starsBalance: nextStarsBalance,
          totalStarsEarned: nextTotalStars,
          xp: nextXp,
          streakDays: streak.streakDays,
          streakFreezeAvailable: streak.streakFreezeAvailable,
          streakFreezeRefreshedAt: streak.streakFreezeRefreshedAt,
          lastActiveDate: streak.lastActiveDate,
        })
        .where(eq(students.id, studentId));

      const [allTopicProgress, allVocabSrs, allRecordings, allUnlocks] =
        await Promise.all([
          tx
            .select({
              topicType: topicProgress.topicType,
              topicId: topicProgress.topicId,
              status: topicProgress.status,
              crowns: topicProgress.crowns,
            })
            .from(topicProgress)
            .where(and(eq(topicProgress.studentId, studentId), eq(topicProgress.courseId, courseId))),
          tx
            .select({
              wordId: vocabSrs.wordId,
              box: vocabSrs.box,
            })
            .from(vocabSrs)
            .where(and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId))),
          tx
            .select({
              ladderId: speakingRecordings.ladderId,
              rungIndex: speakingRecordings.rungIndex,
            })
            .from(speakingRecordings)
            .where(and(eq(speakingRecordings.studentId, studentId), eq(speakingRecordings.courseId, courseId))),
          tx
            .select({
              itemType: studentUnlocks.itemType,
              itemId: studentUnlocks.itemId,
            })
            .from(studentUnlocks)
            .where(eq(studentUnlocks.studentId, studentId)),
        ]);

      const existingStickerIds = new Set(
        allUnlocks
          .filter((u) => u.itemType === 'sticker')
          .map((u) => u.itemId),
      );

      const snapshot = buildStudentSnapshotFromRows({
        streakDays: nextStreakDays,
        totalStarsEarned: nextTotalStars,
        xp: nextXp,
        topicProgressRows: allTopicProgress,
        vocabSrsRows: allVocabSrs,
        speakingRecordingRows: allRecordings,
      }, courseId);

      newlyUnlockedStickers = evaluateUnlockedStickers(snapshot, existingStickerIds, undefined, getCoursePackage(courseId)?.certificateThresholds);
      if (newlyUnlockedStickers.length > 0) {
        await tx
          .insert(studentUnlocks)
          .values(
            newlyUnlockedStickers.map((stickerId) => ({
              studentId,
              itemType: 'sticker' as const,
              itemId: stickerId,
              unlockedAt: now,
            })),
          )
          .onConflictDoNothing();
      }
    }

    return {
      courseId,
      insertedCount,
      duplicateCount,
      starsAwarded,
      xpAwarded,
      starsBalance: nextStarsBalance,
      xp: nextXp,
      streakDays: nextStreakDays,
      newlyUnlockedStickers,
      topicProgress: updatedTopic,
    };
  });
}

export async function recordVocabReviews(
  db: DbClient,
  studentId: string,
  rawPayload: unknown,
  now: Date = new Date(),
): Promise<{
  courseId: string;
  processedCount: number;
  duplicateCount: number;
  starsAwarded: number;
  xpAwarded: number;
  starsBalance: number;
  xp: number;
  streakDays: number;
  updatedSrs: SrsRecord[];
  newlyUnlockedStickers: string[];
}> {
  const parsed = recordVocabReviewsPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new AuthError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid vocab review payload',
    );
  }
  const { courseId } = parsed.data;

  return db.transaction(async (tx) => {
    const studentRows = await tx
      .select()
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    const student = studentRows[0];
    if (!student) {
      throw new AuthError(404, 'Student not found');
    }

    let processedCount = 0;
    let duplicateCount = 0;
    let starsAwarded = 0;
    let xpAwarded = 0;
    const updatedSrs: SrsRecord[] = [];

    for (const review of parsed.data.reviews) {
      const reviewedAt = toDate(review.reviewedAt, now);

      const inserted = await tx
        .insert(attemptEvents)
        .values({
          studentId,
          courseId,
          clientEventId: review.clientEventId,
          topicType: 'vocab',
          topicId: review.wordId,
          questionId: review.wordId,
          promptText: review.promptText ?? `Vocabulary review: ${review.wordId}`,
          expectedAnswer: review.expectedAnswer ?? review.wordId,
          chosenAnswer: review.chosenAnswer ?? (review.wasCorrect ? review.wordId : ''),
          wasCorrect: review.wasCorrect,
          answeredAt: reviewedAt,
        })
        .onConflictDoNothing({
          target: [attemptEvents.studentId, attemptEvents.courseId, attemptEvents.clientEventId],
        })
        .returning({ id: attemptEvents.id });

      if (inserted.length === 0) {
        duplicateCount += 1;
        continue;
      }

      processedCount += 1;

      const existingRows = await tx
        .select()
        .from(vocabSrs)
        .where(
          and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId), eq(vocabSrs.wordId, review.wordId)),
        )
        .limit(1);

      const existingRow = existingRows[0];
      const existingRecord: SrsRecord | null = existingRow
        ? {
            wordId: existingRow.wordId,
            box: clampLeitnerBox(existingRow.box),
            correctCount: existingRow.correctCount,
            wrongCount: existingRow.wrongCount,
            nextReviewAt: existingRow.nextReviewAt,
            lastReviewedAt: existingRow.lastReviewedAt ?? reviewedAt,
          }
        : null;

      const nextRecord = advanceSrsBox(
        existingRecord,
        review.wasCorrect,
        reviewedAt,
        review.wordId,
      );

      await tx
        .insert(vocabSrs)
        .values({
          studentId,
          courseId,
          wordId: nextRecord.wordId,
          box: nextRecord.box,
          correctCount: nextRecord.correctCount,
          wrongCount: nextRecord.wrongCount,
          nextReviewAt: nextRecord.nextReviewAt,
          lastReviewedAt: nextRecord.lastReviewedAt,
        })
        .onConflictDoUpdate({
          target: [vocabSrs.studentId, vocabSrs.courseId, vocabSrs.wordId],
          set: {
            box: nextRecord.box,
            correctCount: nextRecord.correctCount,
            wrongCount: nextRecord.wrongCount,
            nextReviewAt: nextRecord.nextReviewAt,
            lastReviewedAt: nextRecord.lastReviewedAt,
          },
        });

      updatedSrs.push(nextRecord);
      if (review.wasCorrect) {
        starsAwarded += STARS_PER_CORRECT_VOCAB;
        xpAwarded += XP_PER_CORRECT_VOCAB;
      } else {
        xpAwarded += XP_PER_EFFORT_ATTEMPT;
      }
    }

    let nextStarsBalance = student.starsBalance;
    let nextTotalStars = student.totalStarsEarned;
    let nextXp = student.xp;
    let nextStreakDays = student.streakDays;
    let newlyUnlockedStickers: string[] = [];

    if (processedCount > 0) {
      const todayIso = now.toISOString().slice(0, 10);
      const streak = computeNextStreak(
        {
          streakDays: student.streakDays,
          lastActiveDate: student.lastActiveDate,
          streakFreezeAvailable: student.streakFreezeAvailable,
          streakFreezeRefreshedAt: student.streakFreezeRefreshedAt,
        },
        todayIso,
        now,
      );

      nextStarsBalance = student.starsBalance + starsAwarded;
      nextTotalStars = student.totalStarsEarned + starsAwarded;
      nextXp = student.xp + xpAwarded;
      nextStreakDays = streak.streakDays;

      await tx
        .update(students)
        .set({
          starsBalance: nextStarsBalance,
          totalStarsEarned: nextTotalStars,
          xp: nextXp,
          streakDays: streak.streakDays,
          streakFreezeAvailable: streak.streakFreezeAvailable,
          streakFreezeRefreshedAt: streak.streakFreezeRefreshedAt,
          lastActiveDate: streak.lastActiveDate,
        })
        .where(eq(students.id, studentId));

      const [allTopicProgress, allVocabSrs, allRecordings, allUnlocks] =
        await Promise.all([
          tx
            .select({
              topicType: topicProgress.topicType,
              topicId: topicProgress.topicId,
              status: topicProgress.status,
              crowns: topicProgress.crowns,
            })
            .from(topicProgress)
            .where(and(eq(topicProgress.studentId, studentId), eq(topicProgress.courseId, courseId))),
          tx
            .select({
              wordId: vocabSrs.wordId,
              box: vocabSrs.box,
            })
            .from(vocabSrs)
            .where(and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId))),
          tx
            .select({
              ladderId: speakingRecordings.ladderId,
              rungIndex: speakingRecordings.rungIndex,
            })
            .from(speakingRecordings)
            .where(and(eq(speakingRecordings.studentId, studentId), eq(speakingRecordings.courseId, courseId))),
          tx
            .select({
              itemType: studentUnlocks.itemType,
              itemId: studentUnlocks.itemId,
            })
            .from(studentUnlocks)
            .where(eq(studentUnlocks.studentId, studentId)),
        ]);

      const existingStickerIds = new Set(
        allUnlocks
          .filter((u) => u.itemType === 'sticker')
          .map((u) => u.itemId),
      );

      const snapshot = buildStudentSnapshotFromRows({
        streakDays: nextStreakDays,
        totalStarsEarned: nextTotalStars,
        xp: nextXp,
        topicProgressRows: allTopicProgress,
        vocabSrsRows: allVocabSrs,
        speakingRecordingRows: allRecordings,
      }, courseId);

      newlyUnlockedStickers = evaluateUnlockedStickers(snapshot, existingStickerIds, undefined, getCoursePackage(courseId)?.certificateThresholds);
      if (newlyUnlockedStickers.length > 0) {
        await tx
          .insert(studentUnlocks)
          .values(
            newlyUnlockedStickers.map((stickerId) => ({
              studentId,
              itemType: 'sticker' as const,
              itemId: stickerId,
              unlockedAt: now,
            })),
          )
          .onConflictDoNothing();
      }
    }

    return {
      courseId,
      processedCount,
      duplicateCount,
      starsAwarded,
      xpAwarded,
      starsBalance: nextStarsBalance,
      xp: nextXp,
      streakDays: nextStreakDays,
      updatedSrs,
      newlyUnlockedStickers,
    };
  });
}

export async function getStudentProgressSummary(
  db: DbClient,
  studentId: string,
  courseId: string = DEFAULT_COURSE_ID,
) {
  const studentRows = await db
    .select()
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  const student = studentRows[0];
  if (!student) {
    throw new AuthError(404, 'Student not found');
  }

  const [topicRows, vocabRows, unlockRows, recordingRows] = await Promise.all([
    db
      .select()
      .from(topicProgress)
      .where(and(eq(topicProgress.studentId, studentId), eq(topicProgress.courseId, courseId))),
    db
      .select()
      .from(vocabSrs)
      .where(and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId))),
    db
      .select()
      .from(studentUnlocks)
      .where(eq(studentUnlocks.studentId, studentId)),
    db
      .select({
        ladderId: speakingRecordings.ladderId,
        rungIndex: speakingRecordings.rungIndex,
      })
      .from(speakingRecordings)
      .where(and(eq(speakingRecordings.studentId, studentId), eq(speakingRecordings.courseId, courseId))),
  ]);

  const snapshot = buildStudentSnapshotFromRows({
    streakDays: student.streakDays,
    totalStarsEarned: student.totalStarsEarned,
    xp: student.xp,
    topicProgressRows: topicRows,
    vocabSrsRows: vocabRows,
    speakingRecordingRows: recordingRows,
  }, courseId);

  const unlockedStickers = unlockRows
    .filter((u) => u.itemType === 'sticker')
    .map((u) => u.itemId);
  const unlockedShopItems = unlockRows
    .filter((u) => u.itemType === 'shop_item')
    .map((u) => u.itemId);

  return {
    courseId,
    student: {
      id: student.id,
      displayName: student.displayName,
      studentCode: student.studentCode,
      starsBalance: student.starsBalance,
      totalStarsEarned: student.totalStarsEarned,
      xp: student.xp,
      streakDays: student.streakDays,
      streakFreezeAvailable: student.streakFreezeAvailable,
      lastActiveDate: student.lastActiveDate,
      avatarConfigJson: student.avatarConfigJson,
      roomConfigJson: student.roomConfigJson,
      turkishHelpDefault: student.turkishHelpDefault,
      preferredVoice: student.preferredVoice,
      preferredRate: student.preferredRate,
    },
    starsBalance: student.starsBalance,
    xp: student.xp,
    streakDays: student.streakDays,
    topicProgress: topicRows,
    vocabSrs: vocabRows,
    unlockedStickers,
    unlockedShopItems,
    certificates: evaluateCertificates(snapshot, getCoursePackage(courseId)?.certificateThresholds),
    rank: getExplorerRankProgress(student.xp),
  };
}
