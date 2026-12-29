import { EXPLORER_RANKS, STICKER_CATALOG } from '../content/gamification/catalog';
import type { CourseCertificateThresholds } from '@/content/courses/types';
import type {
  CefrLevel,
  ExplorerRank,
  ReadingTheme,
  StickerItem,
  StickerUnlockRule,
} from '../content/types';

// ── Certificate Threshold Constants (Verbatim from Spec §5) ──────────────────

export const A1_CERTIFICATE_THRESHOLDS = {
  grammarA1: 20, // out of 24 A1 grammar units (≥1 crown)
  vocabA1: 200, // A1 words at Box ≥3
  readingA1: 8, // out of 12 A1 reading passages
  speakingLadders: 6, // out of 20 speaking ladders with saved recording
} as const;

export const A2_CERTIFICATE_THRESHOLDS = {
  grammarA2: 13, // out of 16 A2 grammar units (≥1 crown)
  vocabTotal: 400, // out of 500 total words at Box ≥3
  readingA2: 8, // out of 12 A2 reading passages
  speakingLadders: 12, // out of 20 speaking ladders with saved recording
} as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const STREAK_FREEZE_REFRESH_DAYS = 7;
const STREAK_FREEZE_REFRESH_MS = STREAK_FREEZE_REFRESH_DAYS * MS_PER_DAY;

// ── Shared Progress Snapshot Types ───────────────────────────────────────────

export interface GuidedTopicRecommendation {
  id: string;
  slug?: string;
  titleEn: string;
  titleTr: string;
  emoji?: string;
}

export interface StudentProgressSnapshot {
  grammarA1Completed: number;
  grammarA2Completed: number;
  grammarCompletedWorlds: readonly number[];
  grammarTotalCrowns: number;
  vocabA1Mastered: number;
  vocabTotalMastered: number;
  vocabSetsStarted: number;
  readingA1Completed: number;
  readingA2Completed: number;
  readingCompletedThemes: readonly ReadingTheme[];
  speakingRungsSaved: number;
  speakingLaddersWithRecordings: number;
  streakDays: number;
  totalStarsEarned: number;
  xp?: number;
  nextGrammarUnit?: GuidedTopicRecommendation | null;
  nextVocabSet?: GuidedTopicRecommendation | null;
  nextReadingPassage?: GuidedTopicRecommendation | null;
  nextSpeakingLadder?: GuidedTopicRecommendation | null;
}

// ── 1. Explorer Ranks ────────────────────────────────────────────────────────

export interface ExplorerRankProgress {
  current: ExplorerRank;
  next: ExplorerRank | null;
  xpIntoRank: number;
  xpNeededForNext: number | null;
  progressPercent: number;
}

export function getExplorerRank(xp: number): ExplorerRank {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  let current: ExplorerRank = EXPLORER_RANKS[0]!;
  for (const rank of EXPLORER_RANKS) {
    if (safeXp >= rank.minXp) {
      current = rank;
    } else {
      break;
    }
  }
  return current;
}

export function getExplorerRankProgress(xp: number): ExplorerRankProgress {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const current = getExplorerRank(safeXp);
  const currentIndex = EXPLORER_RANKS.findIndex((rank) => rank.id === current.id);
  const next =
    currentIndex >= 0 && currentIndex + 1 < EXPLORER_RANKS.length
      ? EXPLORER_RANKS[currentIndex + 1]!
      : null;

  if (!next) {
    return {
      current,
      next: null,
      xpIntoRank: safeXp - current.minXp,
      xpNeededForNext: null,
      progressPercent: 100,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const xpIntoRank = Math.max(0, safeXp - current.minXp);
  const progressPercent = Math.min(100, Math.floor((xpIntoRank / span) * 100));

  return {
    current,
    next,
    xpIntoRank,
    xpNeededForNext: Math.max(0, next.minXp - safeXp),
    progressPercent,
  };
}

// ── 2. Forgiving Streak + Weekly Streak Freeze Shield ────────────────────────

export interface StreakState {
  streakDays: number;
  lastActiveDate: string | null;
  streakFreezeAvailable: boolean;
  streakFreezeRefreshedAt: Date | null;
}

export interface NextStreakResult {
  streakDays: number;
  lastActiveDate: string;
  streakFreezeAvailable: boolean;
  streakFreezeRefreshedAt: Date;
  freezeConsumed: boolean;
  streakReset: boolean;
  shieldRefreshed: boolean;
}

function parseIsoCalendarDateUtc(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO calendar date "${isoDate}". Expected YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

function calendarDaysBetween(fromIso: string, toIso: string): number {
  const fromUtc = parseIsoCalendarDateUtc(fromIso);
  const toUtc = parseIsoCalendarDateUtc(toIso);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Pure deterministic streak transition with automatic weekly Streak Freeze Shield.
 * - Same day: preserves streak.
 * - Next day (diff === 1): increments streak by 1.
 * - Missed exactly 1 calendar day (diff === 2): consumes available shield to preserve streakDays,
 *   or gently resets to 1 if no shield is available.
 * - Missed 2+ consecutive days (diff >= 3): gently resets streakDays to 1 without wasting shield.
 * - Shield refreshes automatically when >= 7 full days have elapsed since streakFreezeRefreshedAt.
 */
export function computeNextStreak(
  current: StreakState,
  todayIso: string,
  now: Date,
): NextStreakResult {
  // Validate todayIso upfront
  parseIsoCalendarDateUtc(todayIso);

  let freezeAvailable = current.streakFreezeAvailable;
  let refreshedAt = current.streakFreezeRefreshedAt ?? now;
  let shieldRefreshed = false;

  if (
    !freezeAvailable &&
    current.streakFreezeRefreshedAt !== null &&
    now.getTime() - current.streakFreezeRefreshedAt.getTime() >= STREAK_FREEZE_REFRESH_MS
  ) {
    freezeAvailable = true;
    refreshedAt = now;
    shieldRefreshed = true;
  }

  // First recorded activity ever
  if (!current.lastActiveDate) {
    return {
      streakDays: Math.max(1, current.streakDays || 1),
      lastActiveDate: todayIso,
      streakFreezeAvailable: freezeAvailable,
      streakFreezeRefreshedAt: refreshedAt,
      freezeConsumed: false,
      streakReset: false,
      shieldRefreshed,
    };
  }

  const dayDiff = calendarDaysBetween(current.lastActiveDate, todayIso);

  // Same day (or out-of-order past timestamp): keep current streak
  if (dayDiff <= 0) {
    return {
      streakDays: Math.max(1, current.streakDays),
      lastActiveDate: current.lastActiveDate,
      streakFreezeAvailable: freezeAvailable,
      streakFreezeRefreshedAt: refreshedAt,
      freezeConsumed: false,
      streakReset: false,
      shieldRefreshed,
    };
  }

  // Consecutive calendar day
  if (dayDiff === 1) {
    return {
      streakDays: Math.max(0, current.streakDays) + 1,
      lastActiveDate: todayIso,
      streakFreezeAvailable: freezeAvailable,
      streakFreezeRefreshedAt: refreshedAt,
      freezeConsumed: false,
      streakReset: false,
      shieldRefreshed,
    };
  }

  // Missed exactly 1 calendar day (e.g., Dec 6 -> Dec 8)
  if (dayDiff === 2) {
    if (freezeAvailable && current.streakDays > 0) {
      return {
        streakDays: current.streakDays,
        lastActiveDate: todayIso,
        streakFreezeAvailable: false,
        streakFreezeRefreshedAt: now,
        freezeConsumed: true,
        streakReset: false,
        shieldRefreshed,
      };
    }

    return {
      streakDays: 1,
      lastActiveDate: todayIso,
      streakFreezeAvailable: freezeAvailable,
      streakFreezeRefreshedAt: refreshedAt,
      freezeConsumed: false,
      streakReset: true,
      shieldRefreshed,
    };
  }

  // Missed 2+ consecutive calendar days -> gentle reset to 1, preserve shield
  return {
    streakDays: 1,
    lastActiveDate: todayIso,
    streakFreezeAvailable: freezeAvailable,
    streakFreezeRefreshedAt: refreshedAt,
    freezeConsumed: false,
    streakReset: true,
    shieldRefreshed,
  };
}

// ── 3. Certificate Eligibility Evaluator (Spec §5) ───────────────────────────

export interface CertificateRequirement {
  key: 'grammar' | 'vocab' | 'reading' | 'speaking' | 'a1_prerequisite';
  labelEn: string;
  labelTr: string;
  current: number;
  target: number;
  remaining: number;
  met: boolean;
}

export interface CertificateStatus {
  level: CefrLevel;
  unlocked: boolean;
  grammarRemaining: number;
  vocabRemaining: number;
  readingRemaining: number;
  speakingRemaining: number;
  requiresA1Unlock: boolean;
  requirements: CertificateRequirement[];
  overallPercent: number;
}

export interface CertificateEvaluation {
  a1: CertificateStatus;
  a2: CertificateStatus;
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function computeRequirementsPercent(requirements: readonly CertificateRequirement[]): number {
  if (requirements.length === 0) return 0;
  const ratios = requirements.map((req) =>
    req.target <= 0 ? 1 : Math.min(1, req.current / req.target),
  );
  const average = ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length;
  return Math.round(average * 100);
}

export function evaluateCertificates(
  snapshot: StudentProgressSnapshot,
  thresholds: CourseCertificateThresholds = { a1: A1_CERTIFICATE_THRESHOLDS, a2: A2_CERTIFICATE_THRESHOLDS },
): CertificateEvaluation {
  const grammarA1 = clampNonNegative(snapshot.grammarA1Completed);
  const vocabA1 = clampNonNegative(snapshot.vocabA1Mastered);
  const readingA1 = clampNonNegative(snapshot.readingA1Completed);
  const speakingLadders = clampNonNegative(snapshot.speakingLaddersWithRecordings);

  const a1GrammarRemaining = Math.max(0, thresholds.a1.grammarA1 - grammarA1);
  const a1VocabRemaining = Math.max(0, thresholds.a1.vocabA1 - vocabA1);
  const a1ReadingRemaining = Math.max(0, thresholds.a1.readingA1 - readingA1);
  const a1SpeakingRemaining = Math.max(
    0,
    thresholds.a1.speakingLadders - speakingLadders,
  );

  const a1Requirements: CertificateRequirement[] = [
    {
      key: 'grammar',
      labelEn: 'A1 Grammar Units (≥1 Crown)',
      labelTr: 'A1 Dilbilgisi Üniteleri (≥1 Taç)',
      current: grammarA1,
      target: thresholds.a1.grammarA1,
      remaining: a1GrammarRemaining,
      met: a1GrammarRemaining === 0,
    },
    {
      key: 'vocab',
      labelEn: 'A1 Words Mastered (Box ≥3)',
      labelTr: 'Ustalaşılan A1 Kelimeler (Kutu ≥3)',
      current: vocabA1,
      target: thresholds.a1.vocabA1,
      remaining: a1VocabRemaining,
      met: a1VocabRemaining === 0,
    },
    {
      key: 'reading',
      labelEn: 'A1 Reading Passages Completed',
      labelTr: 'Tamamlanan A1 Okuma Parçaları',
      current: readingA1,
      target: thresholds.a1.readingA1,
      remaining: a1ReadingRemaining,
      met: a1ReadingRemaining === 0,
    },
    {
      key: 'speaking',
      labelEn: 'Speaking Ladders Recorded',
      labelTr: 'Kayıt Yapılan Konuşma Merdivenleri',
      current: speakingLadders,
      target: thresholds.a1.speakingLadders,
      remaining: a1SpeakingRemaining,
      met: a1SpeakingRemaining === 0,
    },
  ];

  const a1Unlocked = a1Requirements.every((req) => req.met);

  const a1: CertificateStatus = {
    level: 'A1',
    unlocked: a1Unlocked,
    grammarRemaining: a1GrammarRemaining,
    vocabRemaining: a1VocabRemaining,
    readingRemaining: a1ReadingRemaining,
    speakingRemaining: a1SpeakingRemaining,
    requiresA1Unlock: false,
    requirements: a1Requirements,
    overallPercent: computeRequirementsPercent(a1Requirements),
  };

  const grammarA2 = clampNonNegative(snapshot.grammarA2Completed);
  const vocabTotal = clampNonNegative(snapshot.vocabTotalMastered);
  const readingA2 = clampNonNegative(snapshot.readingA2Completed);

  const a2GrammarRemaining = Math.max(0, thresholds.a2.grammarA2 - grammarA2);
  const a2VocabRemaining = Math.max(0, thresholds.a2.vocabTotal - vocabTotal);
  const a2ReadingRemaining = Math.max(0, thresholds.a2.readingA2 - readingA2);
  const a2SpeakingRemaining = Math.max(
    0,
    thresholds.a2.speakingLadders - speakingLadders,
  );

  const a2Requirements: CertificateRequirement[] = [
    {
      key: 'a1_prerequisite',
      labelEn: 'A1 Mastery Certificate Unlocked',
      labelTr: 'A1 Ustalık Sertifikası Tamamlandı',
      current: a1Unlocked ? 1 : 0,
      target: 1,
      remaining: a1Unlocked ? 0 : 1,
      met: a1Unlocked,
    },
    {
      key: 'grammar',
      labelEn: 'A2 Grammar Units (≥1 Crown)',
      labelTr: 'A2 Dilbilgisi Üniteleri (≥1 Taç)',
      current: grammarA2,
      target: thresholds.a2.grammarA2,
      remaining: a2GrammarRemaining,
      met: a2GrammarRemaining === 0,
    },
    {
      key: 'vocab',
      labelEn: 'Total Words Mastered (Box ≥3)',
      labelTr: 'Toplam Ustalaşılan Kelime (Kutu ≥3)',
      current: vocabTotal,
      target: thresholds.a2.vocabTotal,
      remaining: a2VocabRemaining,
      met: a2VocabRemaining === 0,
    },
    {
      key: 'reading',
      labelEn: 'A2 Reading Passages Completed',
      labelTr: 'Tamamlanan A2 Okuma Parçaları',
      current: readingA2,
      target: thresholds.a2.readingA2,
      remaining: a2ReadingRemaining,
      met: a2ReadingRemaining === 0,
    },
    {
      key: 'speaking',
      labelEn: 'Speaking Ladders Recorded',
      labelTr: 'Kayıt Yapılan Konuşma Merdivenleri',
      current: speakingLadders,
      target: thresholds.a2.speakingLadders,
      remaining: a2SpeakingRemaining,
      met: a2SpeakingRemaining === 0,
    },
  ];

  const a2Unlocked = a2Requirements.every((req) => req.met);

  const a2: CertificateStatus = {
    level: 'A2',
    unlocked: a2Unlocked,
    grammarRemaining: a2GrammarRemaining,
    vocabRemaining: a2VocabRemaining,
    readingRemaining: a2ReadingRemaining,
    speakingRemaining: a2SpeakingRemaining,
    requiresA1Unlock: !a1Unlocked,
    requirements: a2Requirements,
    overallPercent: computeRequirementsPercent(a2Requirements),
  };

  return { a1, a2 };
}

// ── 4. Sticker Auto-Unlock Evaluator ─────────────────────────────────────────

function isStickerRuleMet(
  rule: StickerUnlockRule,
  snapshot: StudentProgressSnapshot,
  certs: CertificateEvaluation,
): boolean {
  switch (rule.type) {
    case 'grammar_world_complete':
      return snapshot.grammarCompletedWorlds.includes(rule.world);
    case 'grammar_units_completed':
      return snapshot.grammarA1Completed + snapshot.grammarA2Completed >= rule.count;
    case 'grammar_crowns':
      return snapshot.grammarTotalCrowns >= rule.count;
    case 'vocab_mastered':
      return snapshot.vocabTotalMastered >= rule.count;
    case 'vocab_sets_started':
      return snapshot.vocabSetsStarted >= rule.count;
    case 'reading_completed':
      return snapshot.readingA1Completed + snapshot.readingA2Completed >= rule.count;
    case 'reading_theme_complete':
      return snapshot.readingCompletedThemes.includes(rule.theme);
    case 'speaking_rungs_saved':
      return snapshot.speakingRungsSaved >= rule.count;
    case 'speaking_ladders_started':
      return snapshot.speakingLaddersWithRecordings >= rule.count;
    case 'streak_days':
      return snapshot.streakDays >= rule.days;
    case 'stars_earned':
      return snapshot.totalStarsEarned >= rule.count;
    case 'certificate':
      return rule.level === 'A1' ? certs.a1.unlocked : certs.a2.unlocked;
  }
}

export function evaluateUnlockedStickers(
  snapshot: StudentProgressSnapshot,
  existingIds: ReadonlySet<string>,
  catalog: readonly StickerItem[] = STICKER_CATALOG,
  thresholds?: CourseCertificateThresholds,
): string[] {
  const certs = evaluateCertificates(snapshot, thresholds);
  const newlyUnlocked: string[] = [];

  for (const sticker of catalog) {
    if (existingIds.has(sticker.id)) {
      continue;
    }
    if (isStickerRuleMet(sticker.unlockRule, snapshot, certs)) {
      newlyUnlocked.push(sticker.id);
    }
  }

  return newlyUnlocked;
}

// ── 5. Today's Adventure Daily Quest Builder ─────────────────────────────────

export type DailyQuestSource = 'focus_assignment' | 'due_vocab' | 'next_lesson';

export interface ActiveAssignment {
  id: string;
  topicType: string;
  topicId: string;
  titleEn?: string;
  titleTr?: string;
  note?: string | null;
  dueDate?: Date | null;
  completedAt?: Date | null;
  createdAt?: Date | null;
}

export interface DailyQuestTask {
  slot: 1 | 2 | 3;
  source: DailyQuestSource;
  topicType: string;
  topicId: string;
  titleEn: string;
  titleTr: string;
  subtitleEn: string;
  subtitleTr: string;
  emoji: string;
  href: string;
  rewardStars: number;
  assignmentId?: string;
}

function buildHrefForTopic(topicType: string, topicId: string): string {
  switch (topicType) {
    case 'grammar':
      return `/learn/grammar/${topicId}`;
    case 'vocab':
    case 'vocab_set':
      return `/learn/vocab/${topicId}`;
    case 'vocab_srs':
      return '/learn/vocab?mode=review';
    case 'reading':
      return `/learn/reading/${topicId}`;
    case 'speaking':
      return `/learn/speaking/${topicId}`;
    default:
      return '/learn';
  }
}

function emojiForTopicType(topicType: string): string {
  switch (topicType) {
    case 'grammar':
      return '📘';
    case 'vocab':
    case 'vocab_set':
    case 'vocab_srs':
      return '🌱';
    case 'reading':
      return '📖';
    case 'speaking':
      return '🎤';
    default:
      return '⭐';
  }
}

function toAssignmentTask(assignment: ActiveAssignment): Omit<DailyQuestTask, 'slot'> {
  return {
    source: 'focus_assignment',
    topicType: assignment.topicType,
    topicId: assignment.topicId,
    titleEn: assignment.titleEn?.trim() || `Focus Topic: ${assignment.topicId}`,
    titleTr: assignment.titleTr?.trim() || `Haftanın Hedefi: ${assignment.topicId}`,
    subtitleEn: assignment.note?.trim() || 'Assigned by your teacher or parent',
    subtitleTr: assignment.note?.trim() || 'Öğretmeninin veya ailenin seçtiği görev',
    emoji: emojiForTopicType(assignment.topicType),
    href: buildHrefForTopic(assignment.topicType, assignment.topicId),
    rewardStars: 20,
    assignmentId: assignment.id,
  };
}

function toDueVocabTask(dueVocabCount: number): Omit<DailyQuestTask, 'slot'> {
  const sessionSize = Math.min(8, dueVocabCount);
  return {
    source: 'due_vocab',
    topicType: 'vocab_srs',
    topicId: 'due-review',
    titleEn: `Review ${sessionSize} Due Words`,
    titleTr: `${sessionSize} Kelimeyi Tekrar Et`,
    subtitleEn: `${dueVocabCount} words in your garden are ready to bloom!`,
    subtitleTr: `Kelime bahçende ${dueVocabCount} kelime tekrar bekliyor!`,
    emoji: '🌸',
    href: '/learn/vocab?mode=review',
    rewardStars: 15,
  };
}

function buildGuidedCandidates(
  snapshot: StudentProgressSnapshot,
): Array<Omit<DailyQuestTask, 'slot'>> {
  const candidates: Array<Omit<DailyQuestTask, 'slot'>> = [];

  if (snapshot.nextGrammarUnit) {
    const unit = snapshot.nextGrammarUnit;
    candidates.push({
      source: 'next_lesson',
      topicType: 'grammar',
      topicId: unit.id,
      titleEn: unit.titleEn,
      titleTr: unit.titleTr,
      subtitleEn: 'Recommended next Grammar unit',
      subtitleTr: 'Sıradaki önerilen Dilbilgisi ünitesi',
      emoji: unit.emoji ?? '📘',
      href: `/learn/grammar/${unit.slug ?? unit.id}`,
      rewardStars: 15,
    });
  }

  if (snapshot.nextReadingPassage) {
    const passage = snapshot.nextReadingPassage;
    candidates.push({
      source: 'next_lesson',
      topicType: 'reading',
      topicId: passage.id,
      titleEn: passage.titleEn,
      titleTr: passage.titleTr,
      subtitleEn: 'Read a story & answer 5 quick questions',
      subtitleTr: 'Bir hikâye oku ve 5 hızlı soruyu yanıtla',
      emoji: passage.emoji ?? '📖',
      href: `/learn/reading/${passage.slug ?? passage.id}`,
      rewardStars: 15,
    });
  }

  if (snapshot.nextSpeakingLadder) {
    const ladder = snapshot.nextSpeakingLadder;
    candidates.push({
      source: 'next_lesson',
      topicType: 'speaking',
      topicId: ladder.id,
      titleEn: ladder.titleEn,
      titleTr: ladder.titleTr,
      subtitleEn: 'Climb one rung & record your voice',
      subtitleTr: 'Bir basamak çık ve sesini kaydet',
      emoji: ladder.emoji ?? '🎤',
      href: `/learn/speaking/${ladder.slug ?? ladder.id}`,
      rewardStars: 15,
    });
  }

  if (snapshot.nextVocabSet) {
    const set = snapshot.nextVocabSet;
    candidates.push({
      source: 'next_lesson',
      topicType: 'vocab',
      topicId: set.id,
      titleEn: set.titleEn,
      titleTr: set.titleTr,
      subtitleEn: 'Grow 5 new words in your Word Garden',
      subtitleTr: 'Kelime Bahçende 5 yeni kelime büyüt',
      emoji: set.emoji ?? '🌱',
      href: `/learn/vocab/${set.slug ?? set.id}`,
      rewardStars: 15,
    });
  }

  // Fallback starter recommendations so Today's Adventure always offers 3 motivating tasks
  candidates.push(
    {
      source: 'next_lesson',
      topicType: 'grammar',
      topicId: 'explore-grammar',
      titleEn: 'Explore Grammar Lab',
      titleTr: 'Dilbilgisi Laboratuvarını Keşfet',
      subtitleEn: 'Earn a crown on any grammar unit',
      subtitleTr: 'İstediğin bir dilbilgisi ünitesinde taç kazan',
      emoji: '📘',
      href: '/learn/grammar',
      rewardStars: 15,
    },
    {
      source: 'next_lesson',
      topicType: 'reading',
      topicId: 'explore-reading',
      titleEn: 'Pick a Story in the Reading Library',
      titleTr: 'Okuma Kütüphanesinden Bir Hikâye Seç',
      subtitleEn: 'Listen along and tap words for Turkish help',
      subtitleTr: 'Sesli dinle ve Türkçe anlamlar için kelimelere dokun',
      emoji: '📖',
      href: '/learn/reading',
      rewardStars: 15,
    },
    {
      source: 'next_lesson',
      topicType: 'speaking',
      topicId: 'explore-speaking',
      titleEn: 'Record a Speaking Rung',
      titleTr: 'Bir Konuşma Basamağı Kaydet',
      subtitleEn: 'Practice speaking aloud with Luna',
      subtitleTr: 'Luna ile sesli konuşma pratiği yap',
      emoji: '🎤',
      href: '/learn/speaking',
      rewardStars: 15,
    },
  );

  return candidates;
}

/**
 * Builds Today's Adventure (3 daily quest tasks) in strict priority order:
 * 1. Active teacher/parent Focus assignments (earliest due date first)
 * 2. Due SRS vocabulary review (when dueVocabCount > 0)
 * 3. Next recommended guided lesson (Grammar → Reading → Speaking → Vocab)
 */
export function buildTodaysAdventure(
  snapshot: StudentProgressSnapshot,
  assignments: readonly ActiveAssignment[],
  dueVocabCount: number,
): DailyQuestTask[] {
  const activeAssignments = assignments
    .filter((assignment) => !assignment.completedAt)
    .slice()
    .sort((a, b) => {
      const aDue = a.dueDate ? a.dueDate.getTime() : Number.POSITIVE_INFINITY;
      const bDue = b.dueDate ? b.dueDate.getTime() : Number.POSITIVE_INFINITY;
      if (aDue !== bDue) return aDue - bDue;
      const aCreated = a.createdAt ? a.createdAt.getTime() : 0;
      const bCreated = b.createdAt ? b.createdAt.getTime() : 0;
      return aCreated - bCreated;
    });

  const selected: Array<Omit<DailyQuestTask, 'slot'>> = [];
  const seenKeys = new Set<string>();

  const pushUnique = (task: Omit<DailyQuestTask, 'slot'>): boolean => {
    const key = `${task.topicType}:${task.topicId}`;
    if (seenKeys.has(key) || selected.length >= 3) {
      return false;
    }
    seenKeys.add(key);
    selected.push(task);
    return true;
  };

  // Priority 1: Top active Focus assignment (Slot 1)
  if (activeAssignments[0]) {
    pushUnique(toAssignmentTask(activeAssignments[0]));
  }

  // Priority 2: Due SRS vocabulary review (Slot 2 when focus exists, or Slot 1 if no focus)
  if (dueVocabCount > 0) {
    pushUnique(toDueVocabTask(dueVocabCount));
  } else if (activeAssignments[1]) {
    // If no due vocab, promote a second Focus assignment into Slot 2
    pushUnique(toAssignmentTask(activeAssignments[1]));
  }

  // Priority 3: Next recommended guided lesson (Slot 3)
  const guidedCandidates = buildGuidedCandidates(snapshot);
  if (guidedCandidates[0]) {
    pushUnique(guidedCandidates[0]);
  }

  // Fill any remaining slots up to 3 from extra Focus assignments, then remaining guided lessons
  for (const extraAssignment of activeAssignments.slice(1)) {
    if (selected.length >= 3) break;
    pushUnique(toAssignmentTask(extraAssignment));
  }

  for (const candidate of guidedCandidates) {
    if (selected.length >= 3) break;
    pushUnique(candidate);
  }

  return selected.slice(0, 3).map((task, index) => ({
    ...task,
    slot: (index + 1) as 1 | 2 | 3,
  }));
}
