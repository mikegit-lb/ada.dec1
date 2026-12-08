import { describe, it, expect } from 'vitest';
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
  getStudentMailbox,
  getStudentToday,
  markMailboxSeen,
  purchaseShopItem,
  updateStudentRoomAndAvatar,
} from '@/lib/shop-service';

interface ShopTestState {
  starsBalance: number;
  totalStarsEarned: number;
  xp: number;
  streakDays: number;
  avatarConfigJson: Record<string, unknown>;
  roomConfigJson: Record<string, unknown>;
  unlocks: Set<string>;
  recordings: Array<{
    id: string;
    studentId: string;
    ladderId: string;
    rungIndex: number;
    promptText: string;
    adultFeedbackNote: string | null;
    adultSticker: string | null;
    bonusStarsAwarded: number;
    feedbackSeenByStudent: boolean;
    reviewedAt: Date | null;
    createdAt: Date;
  }>;
  assignments: Array<{
    id: string;
    studentId: string;
    topicType: string;
    topicId: string;
    note: string | null;
    dueDate: Date | null;
    completedAt: Date | null;
    createdAt: Date;
  }>;
  milestones: Array<{
    id: string;
    studentId: string;
    title: string;
    targetStars: number;
    claimedAt: Date | null;
    createdAt: Date;
  }>;
  vocabSrs: Array<{
    studentId: string;
    wordId: string;
    box: number;
    nextReviewAt: Date;
  }>;
}

function createShopTestDb(state: ShopTestState): DbClient {
  const makeTx = (working: ShopTestState) => ({
    select: () => ({
      from: (table: unknown) => ({
        where: () => ({
          limit: async () => {
            if (table === students) {
              return [
                {
                  id: 'student-ada-1',
                  displayName: 'Ada',
                  studentCode: 'ADA-2026',
                  starsBalance: working.starsBalance,
                  totalStarsEarned: working.totalStarsEarned,
                  xp: working.xp,
                  streakDays: working.streakDays,
                  streakFreezeAvailable: true,
                  streakFreezeRefreshedAt: null,
                  lastActiveDate: '2026-12-08',
                  avatarConfigJson: working.avatarConfigJson,
                  roomConfigJson: working.roomConfigJson,
                },
              ];
            }
            return [];
          },
          orderBy: () => ({
            limit: async () => {
              if (table === speakingRecordings) {
                return working.recordings.filter(
                  (r) =>
                    r.adultFeedbackNote !== null ||
                    r.adultSticker !== null ||
                    r.bonusStarsAwarded > 0,
                );
              }
              return [];
            },
          }),
          then: (resolve: (val: unknown) => void) => {
            if (table === studentUnlocks) {
              resolve(
                Array.from(working.unlocks).map((k) => {
                  const [itemType, itemId] = k.split(':');
                  return { itemType, itemId };
                }),
              );
              return;
            }
            if (table === topicProgress) {
              resolve([]);
              return;
            }
            if (table === vocabSrs) {
              resolve(working.vocabSrs);
              return;
            }
            if (table === speakingRecordings) {
              resolve(working.recordings);
              return;
            }
            if (table === assignments) {
              resolve(working.assignments);
              return;
            }
            if (table === rewardMilestones) {
              resolve(working.milestones);
              return;
            }
            resolve([]);
          },
        }),
      }),
    }),
    insert: (table: unknown) => ({
      values: (val: Record<string, unknown>) => ({
        onConflictDoNothing: () => ({
          returning: async () => {
            if (table === studentUnlocks) {
              const key = `${String(val.itemType)}:${String(val.itemId)}`;
              if (working.unlocks.has(key)) {
                return [];
              }
              working.unlocks.add(key);
              return [{ itemId: String(val.itemId) }];
            }
            return [];
          },
        }),
      }),
    }),
    update: (table: unknown) => ({
      set: (patch: Record<string, unknown>) => ({
        where: () => ({
          returning: async () => {
            if (table === students) {
              if ('starsBalance' in patch) {
                // Atomic conditional deduction tested with item price passed via state
                const pendingPrice = lastAttemptedPrice;
                if (working.starsBalance < pendingPrice) {
                  return [];
                }
                working.starsBalance -= pendingPrice;
                return [{ starsBalance: working.starsBalance }];
              }
              if (patch.avatarConfigJson) {
                working.avatarConfigJson = patch.avatarConfigJson as Record<string, unknown>;
              }
              if (patch.roomConfigJson) {
                working.roomConfigJson = patch.roomConfigJson as Record<string, unknown>;
              }
              return [
                {
                  avatarConfigJson: working.avatarConfigJson,
                  roomConfigJson: working.roomConfigJson,
                },
              ];
            }
            if (table === speakingRecordings) {
              const updated: Array<{ id: string }> = [];
              for (const rec of working.recordings) {
                if (!rec.feedbackSeenByStudent) {
                  rec.feedbackSeenByStudent = true;
                  updated.push({ id: rec.id });
                }
              }
              return updated;
            }
            return [];
          },
        }),
      }),
    }),
  });

  // Real transactional rollback semantics for unit testing atomic shop spend
  const db = {
    ...makeTx(state),
    transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const snapshot: ShopTestState = {
        ...state,
        unlocks: new Set(state.unlocks),
        avatarConfigJson: { ...state.avatarConfigJson },
        roomConfigJson: { ...state.roomConfigJson },
      };
      try {
        const res = await fn(makeTx(snapshot));
        state.starsBalance = snapshot.starsBalance;
        state.unlocks = snapshot.unlocks;
        state.avatarConfigJson = snapshot.avatarConfigJson;
        state.roomConfigJson = snapshot.roomConfigJson;
        return res;
      } catch (err) {
        // Transaction rolled back: original state untouched
        throw err;
      }
    },
  };

  return db as unknown as DbClient;
}

let lastAttemptedPrice = 0;

function makeInitialShopState(starsBalance: number): ShopTestState {
  return {
    starsBalance,
    totalStarsEarned: starsBalance,
    xp: 200,
    streakDays: 4,
    avatarConfigJson: {},
    roomConfigJson: {},
    unlocks: new Set(),
    recordings: [
      {
        id: 'rec-1',
        studentId: 'student-ada-1',
        ladderId: 'hobbies',
        rungIndex: 1,
        promptText: 'Do you like drawing?',
        adultFeedbackNote: 'Awesome voice, Ada!',
        adultSticker: 'star-cat',
        bonusStarsAwarded: 5,
        feedbackSeenByStudent: false,
        reviewedAt: new Date('2026-12-08T09:00:00Z'),
        createdAt: new Date('2026-12-08T08:00:00Z'),
      },
    ],
    assignments: [
      {
        id: 'assign-1',
        studentId: 'student-ada-1',
        topicType: 'grammar',
        topicId: 'a1-u01-to-be',
        note: 'Practice am/is/are!',
        dueDate: new Date('2026-12-10T00:00:00Z'),
        completedAt: null,
        createdAt: new Date('2026-12-07T00:00:00Z'),
      },
    ],
    milestones: [
      {
        id: 'ms-1',
        studentId: 'student-ada-1',
        title: 'Ice cream picnic!',
        targetStars: 100,
        claimedAt: null,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      },
    ],
    vocabSrs: [
      {
        studentId: 'student-ada-1',
        wordId: 'w-1',
        box: 1,
        nextReviewAt: new Date('2026-12-07T00:00:00Z'),
      },
    ],
  };
}

describe('atomic Prize Shop purchase (Phase 3 Review Focus #3)', () => {
  it('deducts stars once on valid purchase, rejects duplicate buy with 409, and rejects insufficient stars with 400 without negative balance', async () => {
    const state = makeInitialShopState(30); // exact price of outfit-lavender-hoodie (30)
    const db = createShopTestDb(state);

    // 1. Purchase 30-star hoodie with 30 stars -> succeeds, balance becomes 0
    lastAttemptedPrice = 30;
    const bought = await purchaseShopItem(db, 'student-ada-1', 'outfit-lavender-hoodie');
    expect(bought.itemId).toBe('outfit-lavender-hoodie');
    expect(bought.starsBalance).toBe(0);
    expect(state.starsBalance).toBe(0);
    expect(state.unlocks.has('shop_item:outfit-lavender-hoodie')).toBe(true);

    // 2. Second/duplicate purchase of same item -> 409, balance stays 0
    lastAttemptedPrice = 30;
    await expect(
      purchaseShopItem(db, 'student-ada-1', 'outfit-lavender-hoodie'),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 409);
    expect(state.starsBalance).toBe(0);

    // 3. Purchasing 75-star astronaut suit with 30 stars -> 400, rolls back unlock & preserves balance 30
    const lowBalanceState = makeInitialShopState(30);
    const lowBalanceDb = createShopTestDb(lowBalanceState);
    lastAttemptedPrice = 75;
    await expect(
      purchaseShopItem(lowBalanceDb, 'student-ada-1', 'outfit-astronaut-suit'),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 400);
    expect(lowBalanceState.starsBalance).toBe(30);
    expect(lowBalanceState.unlocks.has('shop_item:outfit-astronaut-suit')).toBe(false);
  });
});

describe('Luna room/avatar ownership validation & Today/Mailbox APIs', () => {
  it('rejects equipping an unowned shop item with 403 and accepts owned items', async () => {
    const state = makeInitialShopState(50);
    state.unlocks.add('shop_item:outfit-lavender-hoodie');
    const db = createShopTestDb(state);

    // Unowned item -> 403
    await expect(
      updateStudentRoomAndAvatar(db, 'student-ada-1', {
        avatarConfig: { outfit: 'outfit-astronaut-suit' },
      }),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 403);

    // Owned item -> succeeds
    const updated = await updateStudentRoomAndAvatar(db, 'student-ada-1', {
      avatarConfig: { outfit: 'outfit-lavender-hoodie' },
    });
    expect(updated.avatarConfig).toEqual({ outfit: 'outfit-lavender-hoodie' });
  });

  it('builds Today Adventure tasks, unread mailbox count, and marks mailbox feedback seen', async () => {
    const state = makeInitialShopState(50);
    const db = createShopTestDb(state);
    const now = new Date('2026-12-08T12:00:00Z');

    const today = await getStudentToday(db, 'student-ada-1', now);
    expect(today.tasks).toHaveLength(3);
    expect(today.tasks[0]?.source).toBe('focus_assignment');
    expect(today.tasks[1]?.source).toBe('due_vocab');
    expect(today.unreadMailboxCount).toBe(1);
    expect(today.rewardMilestones).toHaveLength(1);

    const mailboxBefore = await getStudentMailbox(db, 'student-ada-1');
    expect(mailboxBefore.unreadCount).toBe(1);
    expect(mailboxBefore.notes[0]?.adultFeedbackNote).toBe('Awesome voice, Ada!');

    const marked = await markMailboxSeen(db, 'student-ada-1');
    expect(marked.markedCount).toBe(1);
    expect(state.recordings[0]?.feedbackSeenByStudent).toBe(true);
  });
});
