import { describe, it, expect } from 'vitest';
import type { DbClient } from '@/db';
import {
  generateOpaqueToken,
  hashSecret,
  hashToken,
  verifySecret,
} from '@/lib/auth/crypto';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
  requireStudent,
  type AdultAction,
} from '@/lib/auth/rbac';
import {
  resolveActorFromToken,
  type AuthActor,
} from '@/lib/auth/session';

function makeMockGuardianDb(linkedPairs: Array<{ userId: string; studentId: string }>): DbClient {
  let calledCount = 0;
  const mock = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => {
            const pair = linkedPairs[calledCount];
            calledCount += 1;
            return pair ? [pair] : [];
          },
        }),
      }),
    }),
  };
  return mock as unknown as DbClient;
}

describe('auth crypto helpers', () => {
  it('hashes secrets with unique random salts and verifies matches safely', async () => {
    const hash1 = await hashSecret('MySecret123!');
    const hash2 = await hashSecret('MySecret123!');

    expect(hash1).not.toBe(hash2);
    expect(hash1.startsWith('scrypt$')).toBe(true);
    await expect(verifySecret('MySecret123!', hash1)).resolves.toBe(true);
    await expect(verifySecret('MySecret123!', hash2)).resolves.toBe(true);
    await expect(verifySecret('WrongPassword', hash1)).resolves.toBe(false);
    await expect(verifySecret('1234', 'malformed-hash')).resolves.toBe(false);
    await expect(verifySecret('1234', 'scrypt$nothex$zz')).resolves.toBe(false);
    await expect(verifySecret('', hash1)).resolves.toBe(false);
  });

  it('produces deterministic SHA-256 hashes for opaque tokens', () => {
    const raw1 = generateOpaqueToken();
    const raw2 = generateOpaqueToken();

    expect(raw1).not.toBe(raw2);
    expect(raw1.length).toBeGreaterThanOrEqual(40);

    const hashed1a = hashToken(raw1);
    const hashed1b = hashToken(raw1);
    expect(hashed1a).toBe(hashed1b);
    expect(hashed1a).not.toBe(raw1);
    expect(hashed1a).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('session resolution', () => {
  it('returns null when token is missing or expired', async () => {
    const emptyDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    } as unknown as DbClient;

    await expect(resolveActorFromToken(emptyDb, undefined)).resolves.toBeNull();
    await expect(resolveActorFromToken(emptyDb, '')).resolves.toBeNull();
    await expect(resolveActorFromToken(emptyDb, 'nonexistent-token')).resolves.toBeNull();
  });

  it('resolves valid adult session token into adult AuthActor', async () => {
    const now = new Date('2026-12-08T12:00:00Z');
    const future = new Date('2026-12-20T12:00:00Z');
    let selectCall = 0;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              selectCall += 1;
              if (selectCall === 1) {
                return [
                  {
                    id: 'sess-1',
                    actorType: 'adult',
                    userId: 'user-1',
                    studentId: null,
                    expiresAt: future,
                  },
                ];
              }
              return [
                {
                  id: 'user-1',
                  role: 'teacher',
                  displayName: 'Ms. Leyla',
                  email: 'leyla@example.com',
                },
              ];
            },
          }),
        }),
      }),
    } as unknown as DbClient;

    const actor = await resolveActorFromToken(mockDb, 'raw-secret-token', now);
    expect(actor).toEqual({
      kind: 'adult',
      userId: 'user-1',
      role: 'teacher',
      displayName: 'Ms. Leyla',
      email: 'leyla@example.com',
    });
  });
});

describe('cross-family RBAC isolation & Section 7.2 permissions', () => {
  const studentAda: AuthActor = {
    kind: 'student',
    studentId: 'student-ada',
    displayName: 'Ada',
    studentCode: 'ADA-2026',
  };

  const parentA: AuthActor = {
    kind: 'adult',
    userId: 'parent-a',
    role: 'parent',
    displayName: 'Parent A',
    email: 'a@example.com',
  };

  const teacherB: AuthActor = {
    kind: 'adult',
    userId: 'teacher-b',
    role: 'teacher',
    displayName: 'Teacher B',
    email: 'b@example.com',
  };

  it('allows student to access own studentId and blocks another studentId with 403', async () => {
    const db = makeMockGuardianDb([]);
    await expect(assertCanAccessStudent(db, studentAda, 'student-ada')).resolves.toBeUndefined();

    await expect(assertCanAccessStudent(db, studentAda, 'student-other')).rejects.toSatisfy(
      (err: unknown) => err instanceof AuthError && err.status === 403,
    );
  });

  it('allows linked guardian and blocks unlinked parent/teacher with 403', async () => {
    const linkedDb = makeMockGuardianDb([{ userId: 'parent-a', studentId: 'student-ada' }]);
    await expect(assertCanAccessStudent(linkedDb, parentA, 'student-ada')).resolves.toBeUndefined();

    const unlinkedDb = makeMockGuardianDb([]);
    await expect(assertCanAccessStudent(unlinkedDb, teacherB, 'student-ada')).rejects.toSatisfy(
      (err: unknown) => err instanceof AuthError && err.status === 403,
    );
  });

  it('enforces requireAdult and requireStudent role guards', () => {
    expect(() => requireAdult(null)).toThrow(AuthError);
    try {
      requireAdult(null);
    } catch (err) {
      expect((err as AuthError).status).toBe(401);
    }

    try {
      requireAdult(studentAda);
    } catch (err) {
      expect((err as AuthError).status).toBe(403);
    }
    expect(requireAdult(parentA)).toEqual(parentA);

    try {
      requireStudent(parentA);
    } catch (err) {
      expect((err as AuthError).status).toBe(403);
    }
    expect(requireStudent(studentAda)).toEqual(studentAda);
  });

  it('matches Section 7.2 permissions matrix for teacher and parent', () => {
    const allActions: AdultAction[] = [
      'view_overview',
      'view_mistakes',
      'view_vocab_srs',
      'view_readings',
      'play_recording',
      'delete_recording',
      'send_feedback',
      'generate_pairing_link',
      'reset_student_pin',
      'create_student',
      'issue_invite_code',
      'manage_assignments',
      'manage_reward_milestones',
      'export_report',
    ];

    for (const action of allActions) {
      expect(canPerformAction('teacher', action)).toBe(true);
      expect(canPerformAction('parent', action)).toBe(true);
    }
  });
});
