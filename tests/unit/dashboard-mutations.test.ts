import { describe, expect, it } from 'vitest';
import type { DbClient } from '@/db';
import {
  assignments,
  inviteCodes,
  rewardMilestones,
  speakingRecordings,
  studentGuardians,
  studentCourseEnrollments,
  students,
} from '@/db/schema';
import { verifySecret } from '@/lib/auth/crypto';
import { AuthError } from '@/lib/auth/rbac';
import type { AuthActor } from '@/lib/auth/session';
import {
  DashboardError,
  claimRewardMilestone,
  createAdultInviteCode,
  createFocusAssignment,
  createStudentForGuardian,
  resetStudentPin,
  submitSpeakingFeedback,
} from '@/lib/dashboard-service';

const PARENT_ACTOR: Extract<AuthActor, { kind: 'adult' }> = {
  kind: 'adult',
  userId: 'parent-1',
  role: 'parent',
  displayName: 'Elif',
  email: 'elif@example.com',
};

describe('Phase 4 Task 2: Dashboard Mutations (Delta-Safe Feedback, Focus, Rewards, PIN, Invites)', () => {
  it('awards delta-safe bonus stars on speaking feedback edits and rejects >20 stars (Review Focus #1)', async () => {
    const recState = {
      id: 'rec-1',
      studentId: 'student-1',
      bonusStarsAwarded: 0,
      adultSticker: null as string | null,
      adultFeedbackNote: null as string | null,
      feedbackSeenByStudent: true,
    };
    let starsCredited = 0;

    const tx = {
      select: () => ({
        from: (table: unknown) => ({
          where: () => ({
            limit: async () => (table === speakingRecordings ? [{ ...recState }] : []),
          }),
        }),
      }),
      update: (table: unknown) => ({
        set: (values: Record<string, unknown>) => ({
          where: async () => {
            if (table === speakingRecordings) {
              recState.adultSticker = values.adultSticker as string;
              recState.adultFeedbackNote = values.adultFeedbackNote as string;
              recState.bonusStarsAwarded = values.bonusStarsAwarded as number;
              recState.feedbackSeenByStudent = values.feedbackSeenByStudent as boolean;
            }
            if (table === students) {
              // Each update on students happens ONLY when delta > 0; track exact increment
              starsCredited += 1;
            }
            return [];
          },
        }),
      }),
    };

    const db = {
      transaction: async <T>(fn: (trx: typeof tx) => Promise<T>): Promise<T> => fn(tx),
    } as unknown as DbClient;

    // 1. Initial feedback with 10 bonus stars -> adds 10 stars
    const first = await submitSpeakingFeedback(db, PARENT_ACTOR, 'student-1', 'rec-1', {
      sticker: '🌟',
      note: 'Great job!',
      bonusStars: 10,
    });
    expect(first.starsAdded).toBe(10);
    expect(first.bonusStarsAwarded).toBe(10);
    expect(recState.feedbackSeenByStudent).toBe(false);
    expect(starsCredited).toBe(1);

    // 2. Editing the note later with the same 10 bonus stars -> adds 0 extra stars
    const second = await submitSpeakingFeedback(db, PARENT_ACTOR, 'student-1', 'rec-1', {
      sticker: '🎉',
      note: 'Great job, loved your pronunciation!',
      bonusStars: 10,
    });
    expect(second.starsAdded).toBe(0);
    expect(second.bonusStarsAwarded).toBe(10);
    expect(starsCredited).toBe(1); // No student star credit update executed!

    // 3. Raising bonus stars to 15 -> adds ONLY the positive delta (5)
    const third = await submitSpeakingFeedback(db, PARENT_ACTOR, 'student-1', 'rec-1', {
      sticker: '🏆',
      note: 'Super star!',
      bonusStars: 15,
    });
    expect(third.starsAdded).toBe(5);
    expect(third.bonusStarsAwarded).toBe(15);
    expect(starsCredited).toBe(2);

    // 4. Attempting to award >20 stars -> rejected with 400
    await expect(
      submitSpeakingFeedback(db, PARENT_ACTOR, 'student-1', 'rec-1', {
        sticker: '🌟',
        note: 'Too many stars',
        bonusStars: 25,
      }),
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof DashboardError && err.status === 400,
    );
  });

  it('validates Focus assignment topicId against actual curriculum catalogs', async () => {
    const insertedAssignments: Array<Record<string, unknown>> = [];
    const db = {
      insert: (table: unknown) => ({
        values: (row: Record<string, unknown>) => ({
          returning: async () => {
            if (table === assignments) {
              const created = {
                id: 'assign-1',
                ...row,
                completedAt: null,
                createdAt: new Date('2026-12-08T12:00:00Z'),
              };
              insertedAssignments.push(created);
              return [created];
            }
            return [];
          },
        }),
      }),
    } as unknown as DbClient;

    // Invalid topicId rejected with 400
    await expect(
      createFocusAssignment(db, PARENT_ACTOR, 'student-1', {
        topicType: 'grammar',
        topicId: 'does-not-exist-999',
      }),
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof DashboardError && err.status === 400,
    );
    expect(insertedAssignments).toHaveLength(0);

    // Valid A2 grammar slug accepted
    const created = await createFocusAssignment(db, PARENT_ACTOR, 'student-1', {
      topicType: 'grammar',
      topicId: 'present-perfect-vs-past-simple',
      note: 'Focus on Turkish -di/-miş guide',
    });
    expect(created.id).toBe('assign-1');
    expect(created.titleEn).toMatch(/Present Perfect/i);
    expect(insertedAssignments).toHaveLength(1);
  });

  it('blocks claiming a Reward Milestone below targetStars unless force=true is passed', async () => {
    const milestoneState = {
      id: 'reward-1',
      studentId: 'student-1',
      createdByUserId: 'parent-1',
      title: 'Ice cream outing',
      targetStars: 200,
      claimedAt: null as Date | null,
      createdAt: new Date('2026-12-01T10:00:00Z'),
    };
    const studentStars = { totalStarsEarned: 120 };

    const tx = {
      select: () => ({
        from: (table: unknown) => ({
          where: () => ({
            limit: async () => {
              if (table === students) return [studentStars];
              if (table === rewardMilestones) return [{ ...milestoneState }];
              return [];
            },
          }),
        }),
      }),
      update: (table: unknown) => ({
        set: (values: Record<string, unknown>) => ({
          where: () => ({
            returning: async () => {
              if (table === rewardMilestones) {
                milestoneState.claimedAt = values.claimedAt as Date;
                return [{ ...milestoneState }];
              }
              return [];
            },
          }),
        }),
      }),
    };

    const db = {
      transaction: async <T>(fn: (trx: typeof tx) => Promise<T>): Promise<T> => fn(tx),
    } as unknown as DbClient;

    // Below targetStars without force -> 400
    await expect(
      claimRewardMilestone(db, PARENT_ACTOR, 'student-1', 'reward-1'),
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof DashboardError && err.status === 400,
    );
    expect(milestoneState.claimedAt).toBeNull();

    // Parent override force: true -> succeeds and stamps claimedAt
    const now = new Date('2026-12-08T15:00:00Z');
    const claimed = await claimRewardMilestone(db, PARENT_ACTOR, 'student-1', 'reward-1', {
      force: true,
      now,
    });
    expect(claimed.claimedAt).toBe(now.toISOString());
    expect(milestoneState.claimedAt).toEqual(now);
  });

  it('creates a student atomically, resets 4-digit PIN with scrypt hash, and issues 7-day guardian-scoped invites', async () => {
    let savedPinHash = '';
    const insertedGuardians: Array<Record<string, unknown>> = [];
    const insertedInvites: Array<Record<string, unknown>> = [];
    const insertedEnrollments: Array<Record<string, unknown>> = [];

    const db = {
      select: () => ({
        from: (table: unknown) => ({
          where: () => ({
            limit: async () => {
              if (table === students) return []; // no studentCode collision
              if (table === studentGuardians) {
                return [{ userId: PARENT_ACTOR.userId, studentId: 'student-new-1' }];
              }
              return [];
            },
          }),
        }),
      }),
      transaction: async <T>(fn: (trx: unknown) => Promise<T>): Promise<T> =>
        fn({
          insert: (table: unknown) => ({
            values: (row: Record<string, unknown>) => {
              if (table === students) {
                savedPinHash = row.pinHash as string;
                return {
                  returning: async () => [
                    {
                      id: 'student-new-1',
                      studentCode: row.studentCode as string,
                      displayName: row.displayName as string,
                    },
                  ],
                };
              }
              if (table === studentGuardians) {
                insertedGuardians.push(row);
                return Promise.resolve([]);
              }
              if (table === studentCourseEnrollments) {
                insertedEnrollments.push(row);
                return Promise.resolve([]);
              }
              return Promise.resolve([]);
            },
          }),
        }),
      update: () => ({
        set: (values: Record<string, unknown>) => ({
          where: () => ({
            returning: async () => {
              savedPinHash = values.pinHash as string;
              return [{ id: 'student-new-1' }];
            },
          }),
        }),
      }),
      insert: (table: unknown) => ({
        values: async (row: Record<string, unknown>) => {
          if (table === inviteCodes) insertedInvites.push(row);
        },
      }),
    } as unknown as DbClient;

    const created = await createStudentForGuardian(db, PARENT_ACTOR, {
      displayName: 'Ada',
      pin: '2468',
    });
    expect(created.studentCode).toMatch(/^ADA-\d{4}$/);
    expect(insertedGuardians).toHaveLength(1);
    expect(insertedEnrollments).toMatchObject([{ studentId: created.studentId, courseId: 'luna-a1-a2', enrolledByUserId: PARENT_ACTOR.userId }]);
    expect(await verifySecret('2468', savedPinHash)).toBe(true);

    // Reset PIN to 9753
    await resetStudentPin(db, PARENT_ACTOR, created.studentId, '9753');
    expect(await verifySecret('9753', savedPinHash)).toBe(true);
    expect(await verifySecret('2468', savedPinHash)).toBe(false);

    // Issue 7-day invite code
    const now = new Date('2026-12-08T12:00:00Z');
    const invite = await createAdultInviteCode(
      db,
      PARENT_ACTOR,
      { studentId: created.studentId, role: 'teacher' },
      now,
    );
    expect(invite.code).toMatch(/^LUNA-[A-F0-9]{6}$/);
    expect(invite.expiresAt.getTime() - now.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
    expect(insertedInvites).toHaveLength(1);

    // Student actor cannot issue invite code -> 403
    await expect(
      createAdultInviteCode(
        db,
        {
          kind: 'student',
          studentId: 'student-new-1',
          displayName: 'Ada',
          studentCode: 'ADA-1234',
        },
        { studentId: 'student-new-1', role: 'parent' },
      ),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 403);
  });
});
