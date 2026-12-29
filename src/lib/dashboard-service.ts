import { randomBytes, randomInt } from 'node:crypto';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { DbClient } from '@/db';
import {
  assignments,
  attemptEvents,
  inviteCodes,
  readingReflections,
  rewardMilestones,
  speakingRecordings,
  studentCourseEnrollments,
  studentGuardians,
  students,
  topicProgress,
  vocabSrs,
} from '@/db/schema';
import {
  getAudioStorage,
  purgeExpiredRecordings,
  type AudioStorage,
} from '@/lib/audio-storage';
import { hashSecret } from '@/lib/auth/crypto';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import type { AdultRole, AuthActor } from '@/lib/auth/session';
import { DEFAULT_COURSE_ID, getCoursePackage, resolveCourseTopic } from '@/content/courses/registry';
import type { CourseTopicType } from '@/content/courses/types';
import type { CsvProgressReportInput } from '@/lib/csv-export';
import {
  evaluateCertificates,
  type CertificateEvaluation,
  type StudentProgressSnapshot,
} from '@/lib/gamification';
import { GRAMMAR_WORLDS } from '@/content/grammar/worlds';
import { WORLD_1_UNITS } from '@/content/grammar/world-1';
import { WORLD_2_UNITS } from '@/content/grammar/world-2';
import { WORLD_3_UNITS } from '@/content/grammar/world-3';
import { WORLD_4_UNITS } from '@/content/grammar/world-4';
import { WORLD_5_UNITS } from '@/content/grammar/world-5';
import { WORLD_6_UNITS } from '@/content/grammar/world-6';
import { WORLD_7_UNITS } from '@/content/grammar/world-7';
import { READING_PASSAGES } from '@/content/reading';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { VOCAB_SETS, VOCAB_WORDS } from '@/content/vocabulary';
import type {
  CefrLevel,
  GrammarUnit,
  GrammarWorld,
  ReadingTheme,
} from '@/content/types';

// Assemble all 40 grammar units directly from world modules so we never touch src/content/grammar/index.ts.
const ALL_GRAMMAR_UNITS: readonly GrammarUnit[] = [
  ...WORLD_1_UNITS,
  ...WORLD_2_UNITS,
  ...WORLD_3_UNITS,
  ...WORLD_4_UNITS,
  ...WORLD_5_UNITS,
  ...WORLD_6_UNITS,
  ...WORLD_7_UNITS,
].sort((a, b) => a.order - b.order);

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const INVITE_TTL_DAYS = 7;

export class DashboardError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'DashboardError';
    this.status = status;
  }
}

// ── Shared Types ─────────────────────────────────────────────────────────────

export interface StudentSummary {
  id: string;
  displayName: string;
  studentCode: string;
  starsBalance: number;
  totalStarsEarned: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  relationship: AdultRole;
}

export interface GrammarGridEntry {
  unitId: string;
  slug: string;
  order: number;
  world: number;
  level: CefrLevel;
  titleEn: string;
  titleTr: string;
  emoji: string;
  status: 'not_started' | 'in_progress' | 'completed';
  crowns: number;
  bestScore: number;
  attempts: number;
  completedAt: string | null;
}

export interface VocabSetProgressEntry {
  setId: string;
  order: number;
  titleEn: string;
  titleTr: string;
  emoji: string;
  totalWords: number;
  unseenCount: number;
  sproutingCount: number;
  bloomingCount: number;
  masteredCount: number;
  learningCount: number;
}

export interface TrickyWordEntry {
  wordId: string;
  setId: string;
  word: string;
  turkish: string;
  emoji: string;
  cefr: CefrLevel;
  box: number;
  wrongCount: number;
  correctCount: number;
}

export interface SrsBoxDistribution {
  unseen: number;
  box1: number;
  box2: number;
  box3: number;
  box4: number;
  box5: number;
}

export interface DashboardRecordingEntry {
  id: string;
  ladderId: string;
  ladderTitleEn: string;
  rungIndex: number;
  promptText: string;
  durationMs: number;
  sizeBytes: number;
  transcriptPreview: string | null;
  createdAt: string;
  expiresAt: string;
  audioDeletedAt: string | null;
  audioExpired: boolean;
  daysRemaining: number;
  adultFeedbackNote: string | null;
  adultSticker: string | null;
  bonusStarsAwarded: number;
  feedbackSeenByStudent: boolean;
  reviewedAt: string | null;
}

export interface DashboardReadingReflection {
  id: string;
  responseText: string;
  createdAt: string;
}

export interface DashboardReadingEntry {
  passageId: string;
  slug: string;
  level: CefrLevel;
  theme: ReadingTheme;
  titleEn: string;
  titleTr: string;
  emoji: string;
  status: 'not_started' | 'in_progress' | 'completed';
  crowns: number;
  bestScore: number;
  completedAt: string | null;
  reflections: DashboardReadingReflection[];
}

export interface DashboardAssignmentEntry {
  id: string;
  courseId: string;
  topicType: string;
  topicId: string;
  titleEn: string;
  titleTr: string;
  note: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface DashboardRewardMilestoneEntry {
  id: string;
  title: string;
  targetStars: number;
  claimedAt: string | null;
  createdAt: string;
  canClaim: boolean;
}

export interface AvailableTopicOption {
  topicType: 'grammar' | 'vocab' | 'reading' | 'speaking';
  topicId: string;
  titleEn: string;
  titleTr: string;
  level?: CefrLevel;
}

export interface MistakeEntry {
  id: string;
  topicType: string;
  topicId: string;
  questionId: string;
  promptText: string;
  expectedAnswer: string;
  chosenAnswer: string;
  answeredAt: string;
}

export interface DashboardOverview {
  courseId: string;
  student: {
    id: string;
    displayName: string;
    studentCode: string;
    starsBalance: number;
    totalStarsEarned: number;
    xp: number;
    streakDays: number;
    lastActiveDate: string | null;
  };
  generatedAt: string;
  a1Percent: number;
  a2Percent: number;
  wordsMastered: number;
  wordsInProgress: number;
  srsDistribution: SrsBoxDistribution;
  streakDays: number;
  weeklyActivityMinutes: number;
  unreviewedRecordingsCount: number;
  grammarWorlds: readonly GrammarWorld[];
  grammarGrid: GrammarGridEntry[];
  vocabSets: VocabSetProgressEntry[];
  trickyWords: TrickyWordEntry[];
  recordings: DashboardRecordingEntry[];
  readings: DashboardReadingEntry[];
  assignments: DashboardAssignmentEntry[];
  rewardMilestones: DashboardRewardMilestoneEntry[];
  certificates: CertificateEvaluation;
  availableTopics: AvailableTopicOption[];
}

// ── Validation Schemas ───────────────────────────────────────────────────────

const PinSchema = z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits');

const CreateStudentInputSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required').max(60),
  pin: PinSchema,
});

const SpeakingFeedbackInputSchema = z.object({
  sticker: z.string().trim().min(1, 'Sticker is required').max(32),
  note: z.string().trim().max(500).default(''),
  bonusStars: z
    .number()
    .int('bonusStars must be an integer')
    .min(0, 'bonusStars must be between 0 and 20')
    .max(20, 'bonusStars must be between 0 and 20'),
});

const CreateAssignmentInputSchema = z.object({
  courseId: z.string().trim().min(1).max(128).default(DEFAULT_COURSE_ID),
  topicType: z.enum(['grammar', 'vocab', 'reading', 'speaking']),
  topicId: z.string().trim().min(1, 'topicId is required'),
  note: z.string().trim().max(300).optional(),
  dueDate: z.string().trim().optional(),
});

const CreateRewardInputSchema = z.object({
  title: z.string().trim().min(1, 'Reward title is required').max(120),
  targetStars: z.number().int().min(1, 'targetStars must be >= 1').max(100_000),
});

const CreateInviteInputSchema = z.object({
  studentId: z.string().trim().min(1, 'studentId is required'),
  role: z.enum(['parent', 'teacher']),
});

// ── Catalog Lookup Helpers ───────────────────────────────────────────────────

const GRAMMAR_BY_ID = new Map<string, GrammarUnit>();
const GRAMMAR_BY_SLUG = new Map<string, GrammarUnit>();
for (const unit of ALL_GRAMMAR_UNITS) {
  GRAMMAR_BY_ID.set(unit.id, unit);
  GRAMMAR_BY_SLUG.set(unit.slug, unit);
}

const VOCAB_SET_BY_ID = new Map(VOCAB_SETS.map((s) => [s.id, s]));
const VOCAB_WORD_BY_ID = new Map(VOCAB_WORDS.map((w) => [w.id, w]));

const READING_BY_ID = new Map(READING_PASSAGES.map((p) => [p.id, p]));
const READING_BY_SLUG = new Map(READING_PASSAGES.map((p) => [p.slug, p]));

const SPEAKING_BY_ID = new Map(SPEAKING_LADDERS.map((l) => [l.id, l]));
const SPEAKING_BY_SLUG = new Map(SPEAKING_LADDERS.map((l) => [l.slug, l]));

const AVAILABLE_TOPICS: AvailableTopicOption[] = [
  ...ALL_GRAMMAR_UNITS.map((u) => ({
    topicType: 'grammar' as const,
    topicId: u.slug,
    titleEn: `${u.order}. ${u.titleEn}`,
    titleTr: u.titleTr,
    level: u.level,
  })),
  ...VOCAB_SETS.map((s) => ({
    topicType: 'vocab' as const,
    topicId: s.id,
    titleEn: `${s.order}. ${s.titleEn}`,
    titleTr: s.titleTr,
  })),
  ...READING_PASSAGES.map((p) => ({
    topicType: 'reading' as const,
    topicId: p.slug,
    titleEn: p.titleEn,
    titleTr: p.titleTr,
    level: p.level,
  })),
  ...SPEAKING_LADDERS.map((l) => ({
    topicType: 'speaking' as const,
    topicId: l.slug,
    titleEn: `${l.order}. ${l.titleEn}`,
    titleTr: l.titleTr,
  })),
];

export function resolveCurriculumTopic(
  topicType: string,
  topicId: string,
  courseId: string = DEFAULT_COURSE_ID,
): { titleEn: string; titleTr: string } | null {
  const topic = resolveCourseTopic(courseId, topicType as CourseTopicType, topicId);
  return topic ? { titleEn: topic.titleEn, titleTr: topic.titleTr } : null;
}

function generateStudentCode(displayName: string): string {
  const lettersOnly = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
  const prefix = (lettersOnly.slice(0, 4) || 'LUNA').padEnd(3, 'X');
  const digits = randomInt(1000, 10000);
  return `${prefix}-${digits}`;
}

function generateInviteCode(): string {
  const raw = randomBytes(5).toString('hex').toUpperCase();
  return `LUNA-${raw.slice(0, 6)}`;
}

// ── 1. Student Listing & Creation ────────────────────────────────────────────

export async function listGuardianStudents(
  db: DbClient,
  userId: string,
): Promise<StudentSummary[]> {
  const rows = await db
    .select({
      id: students.id,
      displayName: students.displayName,
      studentCode: students.studentCode,
      starsBalance: students.starsBalance,
      totalStarsEarned: students.totalStarsEarned,
      xp: students.xp,
      streakDays: students.streakDays,
      lastActiveDate: students.lastActiveDate,
      relationship: studentGuardians.relationship,
    })
    .from(studentGuardians)
    .innerJoin(students, eq(studentGuardians.studentId, students.id))
    .where(eq(studentGuardians.userId, userId));

  return rows.map((row) => ({
    id: row.id,
    displayName: row.displayName,
    studentCode: row.studentCode,
    starsBalance: row.starsBalance,
    totalStarsEarned: row.totalStarsEarned,
    xp: row.xp,
    streakDays: row.streakDays,
    lastActiveDate: row.lastActiveDate,
    relationship: row.relationship,
  }));
}

export async function createStudentForGuardian(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  input: unknown,
): Promise<{ studentId: string; studentCode: string; displayName: string }> {
  if (!canPerformAction(actor.role, 'create_student')) {
    throw new AuthError(403, 'Not allowed to create student profiles');
  }

  const parsed = CreateStudentInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid student input';
    throw new DashboardError(400, firstIssue);
  }

  const { displayName, pin } = parsed.data;
  const pinHash = await hashSecret(pin);

  // Pick a unique studentCode (up to 5 collision retries)
  let studentCode = generateStudentCode(displayName);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.studentCode, studentCode))
      .limit(1);
    if (!existing[0]) {
      break;
    }
    studentCode = generateStudentCode(displayName);
  }

  const created = await db.transaction(async (tx) => {
    const insertedStudents = await tx
      .insert(students)
      .values({
        displayName,
        studentCode,
        pinHash,
      })
      .returning({
        id: students.id,
        studentCode: students.studentCode,
        displayName: students.displayName,
      });

    const student = insertedStudents[0];
    if (!student) {
      throw new DashboardError(500, 'Failed to create student profile');
    }

    await tx.insert(studentGuardians).values({
      userId: actor.userId,
      studentId: student.id,
      relationship: actor.role,
    });

    await tx.insert(studentCourseEnrollments).values({
      studentId: student.id, courseId: DEFAULT_COURSE_ID, enrolledByUserId: actor.userId,
    });

    return student;
  });

  return {
    studentId: created.id,
    studentCode: created.studentCode,
    displayName: created.displayName,
  };
}

// ── 2. Full Student Dashboard Overview & Mistakes ────────────────────────────

export async function getStudentDashboardOverview(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
  storage?: AudioStorage,
  courseId: string = DEFAULT_COURSE_ID,
): Promise<DashboardOverview> {
  const course = getCoursePackage(courseId);
  if (!course) throw new AuthError(404, 'Course not found');
  const grammarUnits = course.topics.grammar.filter(unit => resolveCourseTopic(courseId, 'grammar', unit.id));
  const vocabSetsForCourse = course.topics.vocab.filter(set => resolveCourseTopic(courseId, 'vocab', set.id));
  const vocabSetIds = new Set(vocabSetsForCourse.map(set => set.id));
  const vocabWordsForCourse = course.vocabularyWords.filter(word => vocabSetIds.has(word.setId));
  const readingPassages = course.topics.reading.filter(passage => resolveCourseTopic(courseId, 'reading', passage.id));
  const speakingLadders = course.topics.speaking.filter(ladder => resolveCourseTopic(courseId, 'speaking', ladder.id));
  // Opportunistic 10-day recording retention pass (preserves progress & feedback!)
  await purgeExpiredRecordings(db, storage ?? getAudioStorage(db), now);

  const studentRows = await db
    .select({
      id: students.id,
      displayName: students.displayName,
      studentCode: students.studentCode,
      starsBalance: students.starsBalance,
      totalStarsEarned: students.totalStarsEarned,
      xp: students.xp,
      streakDays: students.streakDays,
      lastActiveDate: students.lastActiveDate,
    })
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  const student = studentRows[0];
  if (!student) {
    throw new DashboardError(404, 'Student not found');
  }

  const sevenDaysAgo = new Date(now.getTime() - 7 * MS_PER_DAY);

  const [
    progressRows,
    srsRows,
    recordingRows,
    reflectionRows,
    assignmentRows,
    milestoneRows,
    weeklyAttemptRows,
  ] = await Promise.all([
    db.select().from(topicProgress).where(and(eq(topicProgress.studentId, studentId), eq(topicProgress.courseId, courseId))),
    db.select().from(vocabSrs).where(and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId))),
    db
      .select()
      .from(speakingRecordings)
      .where(and(eq(speakingRecordings.studentId, studentId), eq(speakingRecordings.courseId, courseId)))
      .orderBy(desc(speakingRecordings.createdAt)),
    db
      .select()
      .from(readingReflections)
      .where(and(eq(readingReflections.studentId, studentId), eq(readingReflections.courseId, courseId)))
      .orderBy(desc(readingReflections.createdAt)),
    db
      .select()
      .from(assignments)
      .where(and(eq(assignments.studentId, studentId), eq(assignments.courseId, courseId)))
      .orderBy(desc(assignments.createdAt)),
    db
      .select()
      .from(rewardMilestones)
      .where(eq(rewardMilestones.studentId, studentId))
      .orderBy(desc(rewardMilestones.createdAt)),
    db
      .select({
        id: attemptEvents.id,
        answeredAt: attemptEvents.answeredAt,
      })
      .from(attemptEvents)
      .where(
        and(
          eq(attemptEvents.studentId, studentId),
          eq(attemptEvents.courseId, courseId),
          gte(attemptEvents.answeredAt, sevenDaysAgo),
        ),
      ),
  ]);

  // Index topicProgress by `${topicType}:${topicId}`
  const progressByKey = new Map(
    progressRows.map((row) => [`${row.topicType}:${row.topicId}`, row]),
  );

  const findTopicProgress = (
    topicType: string,
    id: string,
    slug?: string,
  ): (typeof progressRows)[number] | undefined => {
    const byId = progressByKey.get(`${topicType}:${id}`);
    if (byId) return byId;
    if (slug) return progressByKey.get(`${topicType}:${slug}`);
    return undefined;
  };

  // ── Grammar 40-unit grid ──
  let grammarA1Completed = 0;
  let grammarA2Completed = 0;
  let grammarTotalCrowns = 0;
  const worldTotals = new Map<number, { total: number; done: number }>();

  const grammarGrid: GrammarGridEntry[] = grammarUnits.map((unit) => {
    const row = findTopicProgress('grammar', unit.id, unit.slug);
    const crowns = row?.crowns ?? 0;
    const status = row?.status ?? 'not_started';
    const hasCrown = crowns >= 1;

    grammarTotalCrowns += crowns;
    if (hasCrown) {
      if (unit.level === 'A1') grammarA1Completed += 1;
      if (unit.level === 'A2') grammarA2Completed += 1;
    }

    const bucket = worldTotals.get(unit.world) ?? { total: 0, done: 0 };
    bucket.total += 1;
    if (hasCrown) bucket.done += 1;
    worldTotals.set(unit.world, bucket);

    return {
      unitId: unit.id,
      slug: unit.slug,
      order: unit.order,
      world: unit.world,
      level: unit.level,
      titleEn: unit.titleEn,
      titleTr: unit.titleTr,
      emoji: unit.emoji,
      status,
      crowns,
      bestScore: row?.bestScore ?? 0,
      attempts: row?.attempts ?? 0,
      completedAt: row?.completedAt ? row.completedAt.toISOString() : null,
    };
  });

  const grammarCompletedWorlds: number[] = [];
  for (const [world, counts] of worldTotals.entries()) {
    if (counts.total > 0 && counts.done >= counts.total) {
      grammarCompletedWorlds.push(world);
    }
  }

  // ── Vocabulary 500-word SRS ──
  const srsByWordId = new Map(srsRows.map((row) => [row.wordId, row]));
  const srsDistribution: SrsBoxDistribution = {
    unseen: 0,
    box1: 0,
    box2: 0,
    box3: 0,
    box4: 0,
    box5: 0,
  };

  let wordsMastered = 0;
  let wordsInProgress = 0;
  let vocabA1Box3Plus = 0;
  let vocabTotalBox3Plus = 0;
  const startedSetIds = new Set<string>();

  const setCounters = new Map<
    string,
    { total: number; unseen: number; sprouting: number; blooming: number; mastered: number }
  >();
  for (const set of vocabSetsForCourse) {
    setCounters.set(set.id, { total: 0, unseen: 0, sprouting: 0, blooming: 0, mastered: 0 });
  }

  for (const word of vocabWordsForCourse) {
    const srs = srsByWordId.get(word.id);
    const counter = setCounters.get(word.setId);
    if (counter) counter.total += 1;

    if (!srs) {
      srsDistribution.unseen += 1;
      if (counter) counter.unseen += 1;
      continue;
    }

    startedSetIds.add(word.setId);
    const box = Math.min(5, Math.max(1, srs.box));

    if (box === 1) srsDistribution.box1 += 1;
    else if (box === 2) srsDistribution.box2 += 1;
    else if (box === 3) srsDistribution.box3 += 1;
    else if (box === 4) srsDistribution.box4 += 1;
    else srsDistribution.box5 += 1;

    if (box >= 3) {
      vocabTotalBox3Plus += 1;
      if (word.cefr === 'A1') vocabA1Box3Plus += 1;
    }

    if (box >= 5) {
      wordsMastered += 1;
      if (counter) counter.mastered += 1;
    } else {
      wordsInProgress += 1;
      if (counter) {
        if (box <= 2) counter.sprouting += 1;
        else counter.blooming += 1;
      }
    }
  }

  const vocabSets: VocabSetProgressEntry[] = vocabSetsForCourse.map((set) => {
    const counts = setCounters.get(set.id) ?? {
      total: 20,
      unseen: 20,
      sprouting: 0,
      blooming: 0,
      mastered: 0,
    };
    return {
      setId: set.id,
      order: set.order,
      titleEn: set.titleEn,
      titleTr: set.titleTr,
      emoji: set.emoji,
      totalWords: counts.total,
      unseenCount: counts.unseen,
      sproutingCount: counts.sprouting,
      bloomingCount: counts.blooming,
      masteredCount: counts.mastered,
      learningCount: counts.sprouting + counts.blooming,
    };
  });

  // Tricky words ranked by wrongCount DESC, then lower box first
  const trickyWords: TrickyWordEntry[] = srsRows
    .filter((row) => row.wrongCount > 0)
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      if (a.box !== b.box) return a.box - b.box;
      return a.wordId.localeCompare(b.wordId);
    })
    .slice(0, 20)
    .map((row) => {
      const word = vocabWordsForCourse.find(item => item.id === row.wordId);
      return {
        wordId: row.wordId,
        setId: word?.setId ?? '',
        word: word?.word ?? row.wordId,
        turkish: word?.turkish ?? '',
        emoji: word?.emoji ?? '📝',
        cefr: word?.cefr ?? 'A1',
        box: row.box,
        wrongCount: row.wrongCount,
        correctCount: row.correctCount,
      };
    });

  // ── Speaking Recordings ──
  const laddersWithRecordings = new Set<string>();
  let unreviewedRecordingsCount = 0;

  const recordings: DashboardRecordingEntry[] = recordingRows.map((rec) => {
    const ladder = speakingLadders.find(item => item.id === rec.ladderId || item.slug === rec.ladderId);
    laddersWithRecordings.add(ladder?.id ?? rec.ladderId);

    const isExpired =
      rec.audioDeletedAt !== null || rec.expiresAt.getTime() <= now.getTime();
    const remainingMs = Math.max(0, rec.expiresAt.getTime() - now.getTime());
    const daysRemaining = isExpired ? 0 : Math.ceil(remainingMs / MS_PER_DAY);

    if (rec.reviewedAt === null) {
      unreviewedRecordingsCount += 1;
    }

    return {
      id: rec.id,
      ladderId: rec.ladderId,
      ladderTitleEn: ladder?.titleEn ?? rec.ladderId,
      rungIndex: rec.rungIndex,
      promptText: rec.promptText,
      durationMs: rec.durationMs,
      sizeBytes: rec.sizeBytes,
      transcriptPreview: rec.transcriptPreview,
      createdAt: rec.createdAt.toISOString(),
      expiresAt: rec.expiresAt.toISOString(),
      audioDeletedAt: rec.audioDeletedAt ? rec.audioDeletedAt.toISOString() : null,
      audioExpired: isExpired,
      daysRemaining,
      adultFeedbackNote: rec.adultFeedbackNote,
      adultSticker: rec.adultSticker,
      bonusStarsAwarded: rec.bonusStarsAwarded,
      feedbackSeenByStudent: rec.feedbackSeenByStudent,
      reviewedAt: rec.reviewedAt ? rec.reviewedAt.toISOString() : null,
    };
  });

  // ── Readings & Reflections ──
  const reflectionsByPassage = new Map<string, DashboardReadingReflection[]>();
  for (const ref of reflectionRows) {
    const passage = readingPassages.find(item => item.id === ref.passageId || item.slug === ref.passageId);
    const canonicalId = passage?.id ?? ref.passageId;
    const list = reflectionsByPassage.get(canonicalId) ?? [];
    list.push({
      id: ref.id,
      responseText: ref.responseText,
      createdAt: ref.createdAt.toISOString(),
    });
    reflectionsByPassage.set(canonicalId, list);
  }

  let readingA1Completed = 0;
  let readingA2Completed = 0;
  const themeTotals = new Map<ReadingTheme, { total: number; done: number }>();

  const readings: DashboardReadingEntry[] = readingPassages.map((passage) => {
    const row = findTopicProgress('reading', passage.id, passage.slug);
    const status = row?.status ?? 'not_started';
    const crowns = row?.crowns ?? 0;
    const isCompleted = status === 'completed' || crowns >= 1;

    if (isCompleted) {
      if (passage.level === 'A1') readingA1Completed += 1;
      if (passage.level === 'A2') readingA2Completed += 1;
    }

    const themeBucket = themeTotals.get(passage.theme) ?? { total: 0, done: 0 };
    themeBucket.total += 1;
    if (isCompleted) themeBucket.done += 1;
    themeTotals.set(passage.theme, themeBucket);

    return {
      passageId: passage.id,
      slug: passage.slug,
      level: passage.level,
      theme: passage.theme,
      titleEn: passage.titleEn,
      titleTr: passage.titleTr,
      emoji: passage.emoji,
      status,
      crowns,
      bestScore: row?.bestScore ?? 0,
      completedAt: row?.completedAt ? row.completedAt.toISOString() : null,
      reflections: reflectionsByPassage.get(passage.id) ?? [],
    };
  });

  const readingCompletedThemes: ReadingTheme[] = [];
  for (const [theme, counts] of themeTotals.entries()) {
    if (counts.total > 0 && counts.done >= counts.total) {
      readingCompletedThemes.push(theme);
    }
  }

  // ── Certificates & A1 / A2 Progress Meters ──
  const progressSnapshot: StudentProgressSnapshot = {
    grammarA1Completed,
    grammarA2Completed,
    grammarCompletedWorlds,
    grammarTotalCrowns,
    vocabA1Mastered: vocabA1Box3Plus,
    vocabTotalMastered: vocabTotalBox3Plus,
    vocabSetsStarted: startedSetIds.size,
    readingA1Completed,
    readingA2Completed,
    readingCompletedThemes,
    speakingRungsSaved: recordingRows.length,
    speakingLaddersWithRecordings: laddersWithRecordings.size,
    streakDays: student.streakDays,
    totalStarsEarned: student.totalStarsEarned,
    xp: student.xp,
  };

  const certificates = evaluateCertificates(progressSnapshot, course.certificateThresholds);

  // Weekly activity estimate: ~0.5 min per exercise attempt + recording durations in last 7 days
  const weeklyRecordingMinutes = recordingRows
    .filter((rec) => rec.createdAt.getTime() >= sevenDaysAgo.getTime())
    .reduce((sum, rec) => sum + Math.max(1, Math.round(rec.durationMs / 60_000)), 0);
  const weeklyAttemptMinutes =
    weeklyAttemptRows.length > 0 ? Math.max(1, Math.round(weeklyAttemptRows.length * 0.5)) : 0;
  const weeklyActivityMinutes = weeklyAttemptMinutes + weeklyRecordingMinutes;

  // ── Assignments ──
  const formattedAssignments: DashboardAssignmentEntry[] = assignmentRows.map((row) => {
    const meta = resolveCurriculumTopic(row.topicType, row.topicId, courseId);
    return {
      id: row.id,
      courseId,
      topicType: row.topicType,
      topicId: row.topicId,
      titleEn: meta?.titleEn ?? row.topicId,
      titleTr: meta?.titleTr ?? row.topicId,
      note: row.note,
      dueDate: row.dueDate ? row.dueDate.toISOString() : null,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  });

  // ── Reward Milestones ──
  const formattedMilestones: DashboardRewardMilestoneEntry[] = milestoneRows.map((row) => ({
    id: row.id,
    title: row.title,
    targetStars: row.targetStars,
    claimedAt: row.claimedAt ? row.claimedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    canClaim: row.claimedAt === null && student.totalStarsEarned >= row.targetStars,
  }));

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
      lastActiveDate: student.lastActiveDate,
    },
    generatedAt: now.toISOString(),
    a1Percent: certificates.a1.overallPercent,
    a2Percent: certificates.a2.overallPercent,
    wordsMastered,
    wordsInProgress,
    srsDistribution,
    streakDays: student.streakDays,
    weeklyActivityMinutes,
    unreviewedRecordingsCount,
    grammarWorlds: course.grammarWorlds.filter(world => grammarUnits.some(unit => unit.world === world.world)),
    grammarGrid,
    vocabSets,
    trickyWords,
    recordings,
    readings,
    assignments: formattedAssignments,
    rewardMilestones: formattedMilestones,
    certificates,
    availableTopics: course.manifest.modules.flatMap(module => module.topicIds.map(topicId => resolveCourseTopic(courseId, module.topicType, topicId)))
      .filter((topic): topic is NonNullable<typeof topic> => !!topic && topic.topicType !== 'books')
      .map(topic => ({ topicType: topic.topicType as AvailableTopicOption['topicType'], topicId: topic.topicId, titleEn: topic.titleEn, titleTr: topic.titleTr })),
  };
}

export async function getStudentMistakes(
  db: DbClient,
  studentId: string,
  filters: { topicType?: string; topicId?: string; limit?: number; courseId?: string } = {},
): Promise<MistakeEntry[]> {
  const limit = Math.min(200, Math.max(1, Math.floor(filters.limit ?? 50)));
  const conditions = [
    eq(attemptEvents.studentId, studentId),
    eq(attemptEvents.courseId, filters.courseId ?? DEFAULT_COURSE_ID),
    eq(attemptEvents.wasCorrect, false),
  ];

  if (filters.topicType && filters.topicType.trim().length > 0) {
    conditions.push(eq(attemptEvents.topicType, filters.topicType.trim()));
  }
  if (filters.topicId && filters.topicId.trim().length > 0) {
    conditions.push(eq(attemptEvents.topicId, filters.topicId.trim()));
  }

  const rows = await db
    .select({
      id: attemptEvents.id,
      topicType: attemptEvents.topicType,
      topicId: attemptEvents.topicId,
      questionId: attemptEvents.questionId,
      promptText: attemptEvents.promptText,
      expectedAnswer: attemptEvents.expectedAnswer,
      chosenAnswer: attemptEvents.chosenAnswer,
      answeredAt: attemptEvents.answeredAt,
    })
    .from(attemptEvents)
    .where(and(...conditions))
    .orderBy(desc(attemptEvents.answeredAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    topicType: row.topicType,
    topicId: row.topicId,
    questionId: row.questionId,
    promptText: row.promptText,
    expectedAnswer: row.expectedAnswer,
    chosenAnswer: row.chosenAnswer,
    answeredAt: row.answeredAt.toISOString(),
  }));
}

// ── 3. Speaking Feedback (Delta-Safe Bonus Stars) ────────────────────────────

export async function submitSpeakingFeedback(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  recordingId: string,
  input: unknown,
  now: Date = new Date(),
): Promise<{
  recordingId: string;
  starsAdded: number;
  bonusStarsAwarded: number;
  reviewedAt: string;
}> {
  if (!canPerformAction(actor.role, 'send_feedback')) {
    throw new AuthError(403, 'Not allowed to send speaking feedback');
  }

  const parsed = SpeakingFeedbackInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid feedback input';
    throw new DashboardError(400, firstIssue);
  }

  const { sticker, note, bonusStars } = parsed.data;

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: speakingRecordings.id,
        studentId: speakingRecordings.studentId,
        bonusStarsAwarded: speakingRecordings.bonusStarsAwarded,
      })
      .from(speakingRecordings)
      .where(
        and(
          eq(speakingRecordings.id, recordingId),
          eq(speakingRecordings.studentId, studentId),
        ),
      )
      .limit(1);

    const existing = rows[0];
    if (!existing) {
      throw new DashboardError(404, 'Speaking recording not found for this student');
    }

    const delta = Math.max(0, bonusStars - existing.bonusStarsAwarded);
    const nextAwarded = Math.max(existing.bonusStarsAwarded, bonusStars);

    await tx
      .update(speakingRecordings)
      .set({
        adultSticker: sticker,
        adultFeedbackNote: note,
        bonusStarsAwarded: nextAwarded,
        feedbackSeenByStudent: false,
        reviewedByUserId: actor.userId,
        reviewedAt: now,
      })
      .where(eq(speakingRecordings.id, recordingId));

    if (delta > 0) {
      await tx
        .update(students)
        .set({
          starsBalance: sql`${students.starsBalance} + ${delta}`,
          totalStarsEarned: sql`${students.totalStarsEarned} + ${delta}`,
        })
        .where(eq(students.id, studentId));
    }

    return {
      recordingId,
      starsAdded: delta,
      bonusStarsAwarded: nextAwarded,
      reviewedAt: now.toISOString(),
    };
  });
}

// ── 4. Focus Assignments ─────────────────────────────────────────────────────

export async function createFocusAssignment(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  input: unknown,
): Promise<DashboardAssignmentEntry> {
  if (!canPerformAction(actor.role, 'manage_assignments')) {
    throw new AuthError(403, 'Not allowed to manage focus assignments');
  }

  const parsed = CreateAssignmentInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid assignment input';
    throw new DashboardError(400, firstIssue);
  }

  const { topicType, topicId, note, dueDate, courseId } = parsed.data;
  const resolved = resolveCurriculumTopic(topicType, topicId, courseId);
  if (!resolved) {
    throw new DashboardError(
      400,
      `Unknown ${topicType} topicId "${topicId}" in curriculum catalog`,
    );
  }

  let parsedDueDate: Date | null = null;
  if (dueDate) {
    const candidate = new Date(dueDate);
    if (Number.isNaN(candidate.getTime())) {
      throw new DashboardError(400, 'Invalid dueDate format');
    }
    parsedDueDate = candidate;
  }

  const inserted = await db
    .insert(assignments)
    .values({
      studentId,
      courseId,
      assignedByUserId: actor.userId,
      topicType,
      topicId,
      note: note && note.length > 0 ? note : null,
      dueDate: parsedDueDate,
    })
    .returning();

  const row = inserted[0];
  if (!row) {
    throw new DashboardError(500, 'Failed to create focus assignment');
  }

  return {
    id: row.id,
    courseId,
    topicType: row.topicType,
    topicId: row.topicId,
    titleEn: resolved.titleEn,
    titleTr: resolved.titleTr,
    note: row.note,
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function deleteFocusAssignment(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  assignmentId: string,
): Promise<{ deletedId: string }> {
  if (!canPerformAction(actor.role, 'manage_assignments')) {
    throw new AuthError(403, 'Not allowed to manage focus assignments');
  }

  const deleted = await db
    .delete(assignments)
    .where(and(eq(assignments.id, assignmentId), eq(assignments.studentId, studentId)))
    .returning({ id: assignments.id });

  if (!deleted[0]) {
    throw new DashboardError(404, 'Focus assignment not found');
  }

  return { deletedId: deleted[0].id };
}

// ── 5. Real-Life Reward Milestones ───────────────────────────────────────────

export async function createRewardMilestone(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  input: unknown,
): Promise<DashboardRewardMilestoneEntry> {
  if (!canPerformAction(actor.role, 'manage_reward_milestones')) {
    throw new AuthError(403, 'Not allowed to manage reward milestones');
  }

  const parsed = CreateRewardInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid reward milestone input';
    throw new DashboardError(400, firstIssue);
  }

  const studentRows = await db
    .select({ totalStarsEarned: students.totalStarsEarned })
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  const student = studentRows[0];
  if (!student) {
    throw new DashboardError(404, 'Student not found');
  }

  const inserted = await db
    .insert(rewardMilestones)
    .values({
      studentId,
      createdByUserId: actor.userId,
      title: parsed.data.title,
      targetStars: parsed.data.targetStars,
    })
    .returning();

  const row = inserted[0];
  if (!row) {
    throw new DashboardError(500, 'Failed to create reward milestone');
  }

  return {
    id: row.id,
    title: row.title,
    targetStars: row.targetStars,
    claimedAt: null,
    createdAt: row.createdAt.toISOString(),
    canClaim: student.totalStarsEarned >= row.targetStars,
  };
}

export async function claimRewardMilestone(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  rewardId: string,
  opts: { force?: boolean; now?: Date } = {},
): Promise<DashboardRewardMilestoneEntry> {
  if (!canPerformAction(actor.role, 'manage_reward_milestones')) {
    throw new AuthError(403, 'Not allowed to manage reward milestones');
  }

  const now = opts.now ?? new Date();

  return db.transaction(async (tx) => {
    const studentRows = await tx
      .select({ totalStarsEarned: students.totalStarsEarned })
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    const student = studentRows[0];
    if (!student) {
      throw new DashboardError(404, 'Student not found');
    }

    const milestoneRows = await tx
      .select()
      .from(rewardMilestones)
      .where(
        and(eq(rewardMilestones.id, rewardId), eq(rewardMilestones.studentId, studentId)),
      )
      .limit(1);

    const milestone = milestoneRows[0];
    if (!milestone) {
      throw new DashboardError(404, 'Reward milestone not found');
    }

    if (milestone.claimedAt !== null) {
      return {
        id: milestone.id,
        title: milestone.title,
        targetStars: milestone.targetStars,
        claimedAt: milestone.claimedAt.toISOString(),
        createdAt: milestone.createdAt.toISOString(),
        canClaim: false,
      };
    }

    if (!opts.force && student.totalStarsEarned < milestone.targetStars) {
      throw new DashboardError(
        400,
        `Student has earned ${student.totalStarsEarned} stars, which is below the ${milestone.targetStars}-star milestone target`,
      );
    }

    const updated = await tx
      .update(rewardMilestones)
      .set({ claimedAt: now })
      .where(eq(rewardMilestones.id, rewardId))
      .returning();

    const row = updated[0] ?? { ...milestone, claimedAt: now };

    return {
      id: row.id,
      title: row.title,
      targetStars: row.targetStars,
      claimedAt: (row.claimedAt ?? now).toISOString(),
      createdAt: row.createdAt.toISOString(),
      canClaim: false,
    };
  });
}

export async function deleteRewardMilestone(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  rewardId: string,
): Promise<{ deletedId: string }> {
  if (!canPerformAction(actor.role, 'manage_reward_milestones')) {
    throw new AuthError(403, 'Not allowed to manage reward milestones');
  }

  const deleted = await db
    .delete(rewardMilestones)
    .where(
      and(eq(rewardMilestones.id, rewardId), eq(rewardMilestones.studentId, studentId)),
    )
    .returning({ id: rewardMilestones.id });

  if (!deleted[0]) {
    throw new DashboardError(404, 'Reward milestone not found');
  }

  return { deletedId: deleted[0].id };
}

// ── 6. Student PIN Reset & Adult Invite Codes ────────────────────────────────

export async function resetStudentPin(
  db: DbClient,
  actor: Extract<AuthActor, { kind: 'adult' }>,
  studentId: string,
  pin: unknown,
): Promise<{ studentId: string; updated: true }> {
  if (!canPerformAction(actor.role, 'reset_student_pin')) {
    throw new AuthError(403, 'Not allowed to reset student PIN');
  }

  const parsed = PinSchema.safeParse(pin);
  if (!parsed.success) {
    throw new DashboardError(400, 'PIN must be exactly 4 digits');
  }

  const pinHash = await hashSecret(parsed.data);
  const updated = await db
    .update(students)
    .set({ pinHash })
    .where(eq(students.id, studentId))
    .returning({ id: students.id });

  if (!updated[0]) {
    throw new DashboardError(404, 'Student not found');
  }

  return { studentId, updated: true };
}

export async function createAdultInviteCode(
  db: DbClient,
  actor: AuthActor | null,
  input: unknown,
  now: Date = new Date(),
): Promise<{ code: string; role: AdultRole; studentId: string; expiresAt: Date }> {
  const adult = requireAdult(actor);
  if (!canPerformAction(adult.role, 'issue_invite_code')) {
    throw new AuthError(403, 'Not allowed to issue invite codes');
  }

  const parsed = CreateInviteInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid invite input';
    throw new DashboardError(400, firstIssue);
  }

  const { studentId, role } = parsed.data;
  await assertCanAccessStudent(db, adult, studentId);

  const code = generateInviteCode();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_DAYS * MS_PER_DAY);

  await db.insert(inviteCodes).values({
    code,
    createdByUserId: adult.userId,
    studentId,
    role,
    expiresAt,
  });

  return { code, role, studentId, expiresAt };
}

// ── 7. CSV Adapter ───────────────────────────────────────────────────────────

export function buildCsvReportInput(
  overview: DashboardOverview,
  mistakes: readonly MistakeEntry[],
): CsvProgressReportInput {
  const readingsCompleted = overview.readings.filter(
    (r) => r.status === 'completed' || r.crowns >= 1,
  ).length;
  const speakingLaddersCompleted = new Set(
    overview.recordings.map((rec) => rec.ladderId),
  ).size;

  const reflections = overview.readings.flatMap((reading) =>
    reading.reflections.map((ref) => ({
      passageId: reading.passageId,
      passageTitle: reading.titleEn,
      responseText: ref.responseText,
      createdAt: ref.createdAt,
    })),
  );

  return {
    student: {
      displayName: overview.student.displayName,
      studentCode: overview.student.studentCode,
      starsBalance: overview.student.starsBalance,
      totalStarsEarned: overview.student.totalStarsEarned,
      xp: overview.student.xp,
      streakDays: overview.student.streakDays,
    },
    generatedAt: overview.generatedAt,
    summary: {
      a1Percent: overview.a1Percent,
      a2Percent: overview.a2Percent,
      wordsMastered: overview.wordsMastered,
      wordsInProgress: overview.wordsInProgress,
      readingsCompleted,
      speakingLaddersCompleted,
    },
    grammarGrid: overview.grammarGrid.map((u) => ({
      unitId: u.unitId,
      order: u.order,
      level: u.level,
      titleEn: u.titleEn,
      status: u.status,
      crowns: u.crowns,
      bestScore: u.bestScore,
      attempts: u.attempts,
    })),
    vocabSets: overview.vocabSets.map((s) => ({
      setId: s.setId,
      order: s.order,
      titleEn: s.titleEn,
      totalWords: s.totalWords,
      masteredCount: s.masteredCount,
      learningCount: s.learningCount,
    })),
    mistakes: mistakes.map((m) => ({
      answeredAt: m.answeredAt,
      topicType: m.topicType,
      topicId: m.topicId,
      promptText: m.promptText,
      expectedAnswer: m.expectedAnswer,
      chosenAnswer: m.chosenAnswer,
    })),
    reflections,
  };
}
