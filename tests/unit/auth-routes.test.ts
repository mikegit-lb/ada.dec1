import { describe, it, expect } from 'vitest';
import type { DbClient } from '@/db';
import { hashSecret, hashToken } from '@/lib/auth/crypto';
import { AuthError } from '@/lib/auth/rbac';
import {
  loginStudentByPin,
  redeemPairingToken,
  registerAdult,
} from '@/lib/auth/pairing-service';

describe('Task 4 auth & device pairing service', () => {
  it('rejects open registration with 403 when users exist and no valid invite code is supplied', async () => {
    const dbWithExistingUser = {
      select: () => ({
        from: () => ({
          limit: async () => [{ id: 'existing-user-1' }],
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as DbClient;

    await expect(
      registerAdult(
        dbWithExistingUser,
        {
          email: 'intruder@example.com',
          password: 'Password123!',
          displayName: 'Intruder',
          role: 'parent',
          bootstrapSecret: 'secret-that-should-not-work-anymore',
        },
        { bootstrapAdminSecret: 'secret-that-should-not-work-anymore' },
      ),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 403);
  });

  it('redeems a 15-minute pairing token once and rejects reuse or expiry with 410 without creating a session', async () => {
    const rawToken = 'pairing-raw-token-abc123';
    const tokenHash = hashToken(rawToken);
    const issuedAt = new Date('2026-12-08T10:00:00Z');
    const expiresAt = new Date(issuedAt.getTime() + 15 * 60 * 1000);

    let storedToken: {
      tokenHash: string;
      studentId: string;
      expiresAt: Date;
      usedAt: Date | null;
    } = {
      tokenHash,
      studentId: 'student-ada-1',
      expiresAt,
      usedAt: null,
    };

    const createdSessions: Array<{ studentId: string }> = [];

    const makePairingDb = (currentNow: Date): DbClient =>
      ({
        update: () => ({
          set: (values: { usedAt: Date }) => ({
            where: () => ({
              returning: async () => {
                if (
                  storedToken.tokenHash === tokenHash &&
                  storedToken.usedAt === null &&
                  storedToken.expiresAt.getTime() > currentNow.getTime()
                ) {
                  storedToken = { ...storedToken, usedAt: values.usedAt };
                  return [{ studentId: storedToken.studentId }];
                }
                return [];
              },
            }),
          }),
        }),
        insert: () => ({
          values: async (row: { studentId?: string | null }) => {
            if (row.studentId) {
              createdSessions.push({ studentId: row.studentId });
            }
          },
        }),
      }) as unknown as DbClient;

    // 1. First redemption within 15 minutes succeeds and creates exactly one session
    const validNow = new Date('2026-12-08T10:05:00Z');
    const result = await redeemPairingToken(makePairingDb(validNow), rawToken, validNow);
    expect(result.studentId).toBe('student-ada-1');
    expect(result.rawToken.length).toBeGreaterThanOrEqual(40);
    expect(storedToken.usedAt).toEqual(validNow);
    expect(createdSessions).toHaveLength(1);

    // 2. Second redemption (reuse) throws AuthError(410) and creates NO new session
    await expect(
      redeemPairingToken(makePairingDb(validNow), rawToken, validNow),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 410);
    expect(createdSessions).toHaveLength(1);

    // 3. Expired token throws AuthError(410) and creates NO new session
    storedToken = { ...storedToken, usedAt: null };
    const expiredNow = new Date('2026-12-08T10:15:01Z');
    await expect(
      redeemPairingToken(makePairingDb(expiredNow), rawToken, expiredNow),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 410);
    expect(createdSessions).toHaveLength(1);
  });

  it('accepts normalized uppercase studentCode + valid 4-digit PIN and rejects non-4-digit or wrong PIN with 401', async () => {
    const pinHash = await hashSecret('2468');
    let sessionsInserted = 0;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [
              {
                id: 'student-ada-1',
                displayName: 'Ada',
                studentCode: 'ADA-2026',
                pinHash,
              },
            ],
          }),
        }),
      }),
      insert: () => ({
        values: async () => {
          sessionsInserted += 1;
        },
      }),
    } as unknown as DbClient;

    // Valid login with lowercase + whitespace code normalizes to uppercase
    const ok = await loginStudentByPin(mockDb, {
      studentCode: '  ada-2026 ',
      pin: '2468',
    });
    expect(ok.student.studentCode).toBe('ADA-2026');
    expect(ok.rawToken.length).toBeGreaterThanOrEqual(40);
    expect(sessionsInserted).toBe(1);

    // Non-4-digit PIN rejected with 401
    await expect(
      loginStudentByPin(mockDb, { studentCode: 'ADA-2026', pin: '12' }),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 401);

    await expect(
      loginStudentByPin(mockDb, { studentCode: 'ADA-2026', pin: 'abcd' }),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 401);

    // Wrong 4-digit PIN rejected with 401
    await expect(
      loginStudentByPin(mockDb, { studentCode: 'ADA-2026', pin: '9999' }),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 401);
    expect(sessionsInserted).toBe(1);
  });
});
