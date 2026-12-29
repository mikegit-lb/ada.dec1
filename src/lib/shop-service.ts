import { and, desc, eq, gte, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getShopItemById } from '@/content/gamification/catalog';
import type { DbClient } from '@/db';
import {
  assignments,
  rewardMilestones,
  speakingRecordings,
  studentUnlocks,
  students,
  topicProgress,
  vocabSrs,
} from '@/db/schema';
import { AuthError } from '@/lib/auth/rbac';
import {
  buildTodaysAdventure,
  evaluateCertificates,
  getExplorerRankProgress,
  type ActiveAssignment,
} from '@/lib/gamification';
import { buildStudentSnapshotFromRows } from '@/lib/progress-service';
import { DEFAULT_COURSE_ID, getCoursePackage } from '@/content/courses/registry';

const roomConfigPatchSchema = z
  .object({
    avatarConfig: z.record(z.string(), z.string().nullable()).optional(),
    roomConfig: z.record(z.string(), z.string().nullable()).optional(),
  })
  .refine(
    (data) => data.avatarConfig !== undefined || data.roomConfig !== undefined,
    { message: 'At least one of avatarConfig or roomConfig must be provided' },
  );

const markMailboxSeenSchema = z.object({
  recordingIds: z.array(z.string().uuid()).max(100).optional(),
});

/**
 * Atomically unlocks a shop item and deducts `priceStars` from `students.stars_balance`
 * using `WHERE id = studentId AND stars_balance >= priceStars` inside a single DB
 * transaction so concurrent buys never double-charge or drive balance negative.
 */
export async function purchaseShopItem(
  db: DbClient,
  studentId: string,
  rawItemId: unknown,
  now: Date = new Date(),
): Promise<{ itemId: string; starsBalance: number; priceStars: number }> {
  const itemId = typeof rawItemId === 'string' ? rawItemId.trim() : '';
  if (!itemId) {
    throw new AuthError(400, 'itemId is required');
  }

  const shopItem = getShopItemById(itemId);
  if (!shopItem) {
    throw new AuthError(404, `Unknown shop item "${itemId}"`);
  }

  return db.transaction(async (tx) => {
    const insertedUnlock = await tx
      .insert(studentUnlocks)
      .values({
        studentId,
        itemType: 'shop_item',
        itemId: shopItem.id,
        unlockedAt: now,
      })
      .onConflictDoNothing({
        target: [
          studentUnlocks.studentId,
          studentUnlocks.itemType,
          studentUnlocks.itemId,
        ],
      })
      .returning({ itemId: studentUnlocks.itemId });

    if (insertedUnlock.length === 0) {
      throw new AuthError(409, 'You already own this item');
    }

    const updatedStudent = await tx
      .update(students)
      .set({
        starsBalance: sql`${students.starsBalance} - ${shopItem.priceStars}`,
      })
      .where(
        and(
          eq(students.id, studentId),
          gte(students.starsBalance, shopItem.priceStars),
        ),
      )
      .returning({ starsBalance: students.starsBalance });

    const updated = updatedStudent[0];
    if (!updated) {
      throw new AuthError(400, 'Not enough stars to buy this item');
    }

    return {
      itemId: shopItem.id,
      starsBalance: updated.starsBalance,
      priceStars: shopItem.priceStars,
    };
  });
}

export async function updateStudentRoomAndAvatar(
  db: DbClient,
  studentId: string,
  rawInput: unknown,
): Promise<{
  avatarConfig: Record<string, unknown>;
  roomConfig: Record<string, unknown>;
}> {
  const parsed = roomConfigPatchSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AuthError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid avatar/room update payload',
    );
  }

  const referencedIds = new Set<string>();
  for (const config of [parsed.data.avatarConfig, parsed.data.roomConfig]) {
    if (!config) continue;
    for (const val of Object.values(config)) {
      if (typeof val === 'string' && val.trim().length > 0) {
        referencedIds.add(val.trim());
      }
    }
  }

  if (referencedIds.size > 0) {
    for (const itemId of referencedIds) {
      if (!getShopItemById(itemId)) {
        throw new AuthError(403, `Item "${itemId}" is not in the Prize Shop catalog`);
      }
    }

    const unlockRows = await db
      .select({
        itemType: studentUnlocks.itemType,
        itemId: studentUnlocks.itemId,
      })
      .from(studentUnlocks)
      .where(
        and(
          eq(studentUnlocks.studentId, studentId),
          eq(studentUnlocks.itemType, 'shop_item'),
        ),
      );

    const ownedIds = new Set(
      unlockRows
        .filter((row) => row.itemType === 'shop_item')
        .map((row) => row.itemId),
    );

    for (const itemId of referencedIds) {
      if (!ownedIds.has(itemId)) {
        throw new AuthError(403, `Cannot equip unowned item "${itemId}"`);
      }
    }
  }

  const patch: {
    avatarConfigJson?: Record<string, unknown>;
    roomConfigJson?: Record<string, unknown>;
  } = {};

  if (parsed.data.avatarConfig !== undefined) {
    patch.avatarConfigJson = parsed.data.avatarConfig;
  }
  if (parsed.data.roomConfig !== undefined) {
    patch.roomConfigJson = parsed.data.roomConfig;
  }

  const updatedRows = await db
    .update(students)
    .set(patch)
    .where(eq(students.id, studentId))
    .returning({
      avatarConfigJson: students.avatarConfigJson,
      roomConfigJson: students.roomConfigJson,
    });

  const updated = updatedRows[0];
  if (!updated) {
    throw new AuthError(404, 'Student not found');
  }

  return {
    avatarConfig: updated.avatarConfigJson,
    roomConfig: updated.roomConfigJson,
  };
}

export async function getStudentToday(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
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

  const [topicRows, vocabRows, recordingRows, assignmentRows, milestoneRows] =
    await Promise.all([
      db
        .select({
          topicType: topicProgress.topicType,
          topicId: topicProgress.topicId,
          status: topicProgress.status,
          crowns: topicProgress.crowns,
        })
        .from(topicProgress)
        .where(and(eq(topicProgress.studentId, studentId), eq(topicProgress.courseId, courseId))),
      db
        .select({
          wordId: vocabSrs.wordId,
          box: vocabSrs.box,
          nextReviewAt: vocabSrs.nextReviewAt,
        })
        .from(vocabSrs)
        .where(and(eq(vocabSrs.studentId, studentId), eq(vocabSrs.courseId, courseId))),
      db
        .select({
          id: speakingRecordings.id,
          ladderId: speakingRecordings.ladderId,
          rungIndex: speakingRecordings.rungIndex,
          adultFeedbackNote: speakingRecordings.adultFeedbackNote,
          adultSticker: speakingRecordings.adultSticker,
          bonusStarsAwarded: speakingRecordings.bonusStarsAwarded,
          feedbackSeenByStudent: speakingRecordings.feedbackSeenByStudent,
        })
        .from(speakingRecordings)
        .where(and(eq(speakingRecordings.studentId, studentId), eq(speakingRecordings.courseId, courseId))),
      db
        .select()
        .from(assignments)
        .where(and(eq(assignments.studentId, studentId), eq(assignments.courseId, courseId))),
      db
        .select()
        .from(rewardMilestones)
        .where(eq(rewardMilestones.studentId, studentId)),
    ]);

  const snapshot = buildStudentSnapshotFromRows({
    streakDays: student.streakDays,
    totalStarsEarned: student.totalStarsEarned,
    xp: student.xp,
    topicProgressRows: topicRows,
    vocabSrsRows: vocabRows,
    speakingRecordingRows: recordingRows,
  }, courseId);

  const dueVocabCount = vocabRows.filter(
    (row) => row.nextReviewAt.getTime() <= now.getTime(),
  ).length;

  const activeAssignments: ActiveAssignment[] = assignmentRows.map((a) => ({
    id: a.id,
    topicType: a.topicType,
    topicId: a.topicId,
    note: a.note,
    dueDate: a.dueDate,
    completedAt: a.completedAt,
    createdAt: a.createdAt,
  }));

  const tasks = buildTodaysAdventure(snapshot, activeAssignments, dueVocabCount);

  const unreadMailboxCount = recordingRows.filter(
    (rec) =>
      !rec.feedbackSeenByStudent &&
      (rec.adultFeedbackNote !== null ||
        rec.adultSticker !== null ||
        rec.bonusStarsAwarded > 0),
  ).length;

  const activeMilestones = milestoneRows.filter((m) => m.claimedAt === null);

  return {
    tasks,
    streak: {
      streakDays: student.streakDays,
      streakFreezeAvailable: student.streakFreezeAvailable,
      lastActiveDate: student.lastActiveDate,
    },
    unreadMailboxCount,
    rewardMilestones: activeMilestones,
    avatarConfig: student.avatarConfigJson,
    roomConfig: student.roomConfigJson,
    starsBalance: student.starsBalance,
    totalStarsEarned: student.totalStarsEarned,
    xp: student.xp,
    dueVocabCount,
    rank: getExplorerRankProgress(student.xp),
    certificates: evaluateCertificates(snapshot, getCoursePackage(courseId)?.certificateThresholds),
  };
}

export async function getStudentMailbox(db: DbClient, studentId: string) {
  const rows = await db
    .select({
      id: speakingRecordings.id,
      ladderId: speakingRecordings.ladderId,
      rungIndex: speakingRecordings.rungIndex,
      promptText: speakingRecordings.promptText,
      adultFeedbackNote: speakingRecordings.adultFeedbackNote,
      adultSticker: speakingRecordings.adultSticker,
      bonusStarsAwarded: speakingRecordings.bonusStarsAwarded,
      feedbackSeenByStudent: speakingRecordings.feedbackSeenByStudent,
      reviewedAt: speakingRecordings.reviewedAt,
      createdAt: speakingRecordings.createdAt,
    })
    .from(speakingRecordings)
    .where(
      and(
        eq(speakingRecordings.studentId, studentId),
        or(
          isNotNull(speakingRecordings.adultFeedbackNote),
          isNotNull(speakingRecordings.adultSticker),
          gte(speakingRecordings.bonusStarsAwarded, 1),
        ),
      ),
    )
    .orderBy(desc(speakingRecordings.reviewedAt))
    .limit(50);

  const unreadCount = rows.filter((row) => !row.feedbackSeenByStudent).length;

  return {
    notes: rows,
    unreadCount,
  };
}

export async function markMailboxSeen(
  db: DbClient,
  studentId: string,
  rawInput?: unknown,
): Promise<{ markedCount: number }> {
  let recordingIds: string[] | undefined;
  if (rawInput !== undefined) {
    const parsed = markMailboxSeenSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new AuthError(
        400,
        parsed.error.issues[0]?.message ?? 'Invalid mailbox mark-seen payload',
      );
    }
    recordingIds = parsed.data.recordingIds;
  }

  const condition =
    recordingIds && recordingIds.length > 0
      ? and(
          eq(speakingRecordings.studentId, studentId),
          eq(speakingRecordings.feedbackSeenByStudent, false),
          inArray(speakingRecordings.id, recordingIds),
        )
      : and(
          eq(speakingRecordings.studentId, studentId),
          eq(speakingRecordings.feedbackSeenByStudent, false),
        );

  const updated = await db
    .update(speakingRecordings)
    .set({ feedbackSeenByStudent: true })
    .where(condition)
    .returning({ id: speakingRecordings.id });

  return { markedCount: updated.length };
}
