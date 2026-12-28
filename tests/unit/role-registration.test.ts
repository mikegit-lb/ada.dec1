import { describe, expect, it } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { DbClient } from '@/db';
import { inviteCodes, sessions, studentGuardians, users } from '@/db/schema';
import { verifySecret } from '@/lib/auth/crypto';
import { registerParentAccount, registerTeacherFromInvite } from '@/lib/auth/pairing-service';

const now = new Date('2026-12-29T12:00:00Z');
const input = { email: '  PARENT@Example.COM ', password: 'Password123!', displayName: ' Ada ' };

type Invite = { code: string; role: string; studentId: string; expiresAt: Date; usedAt: Date | null };
function database(invites: Invite[] = []) {
  const state = { accounts: [] as Array<Record<string, unknown>>, guardians: [] as Array<Record<string, unknown>>, sessions: [] as Array<Record<string, unknown>>, invites };
  const dialect = new PgDialect();
  const tx = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => state.accounts }) }) }),
    update: (table: unknown) => ({ set: (values: { usedAt: Date }) => ({ where: (condition: Parameters<PgDialect['sqlToQuery']>[0]) => ({ returning: async () => {
      if (table !== inviteCodes) throw new Error('Unexpected update');
      const query = dialect.sqlToQuery(condition);
      const record = state.invites.find((invite) => query.params.includes(invite.code) && query.params.includes(invite.role) && invite.usedAt === null && invite.expiresAt > now);
      if (!record) return [];
      record.usedAt = values.usedAt;
      return [record];
    } }) }) }),
    insert: (table: unknown) => ({ values: (value: Record<string, unknown>) => {
      if (table === users) return { onConflictDoNothing: () => ({ returning: async () => {
        if (state.accounts.some((account) => account.email === value.email)) return [];
        const user = { id: 'user-1', ...value }; state.accounts.push(user); return [user];
      } }) };
      if (table === studentGuardians) { state.guardians.push(value); return { onConflictDoNothing: async () => undefined }; }
      if (table === sessions) { state.sessions.push(value); return Promise.resolve(); }
      throw new Error('Unexpected insert');
    } }),
  };
  return { db: { ...tx, transaction: async <T>(fn: (tx: unknown) => Promise<T>) => {
    const snapshot = structuredClone(state);
    try { return await fn(tx); } catch (error) {
      state.accounts.splice(0, state.accounts.length, ...snapshot.accounts);
      state.guardians.splice(0, state.guardians.length, ...snapshot.guardians);
      state.sessions.splice(0, state.sessions.length, ...snapshot.sessions);
      state.invites.forEach((invite, index) => { invite.usedAt = snapshot.invites[index].usedAt; });
      throw error;
    }
  } } as unknown as DbClient, state };
}

describe('role-specific registration', () => {
  it('creates a normalized parent account with a server-assigned parent role', async () => {
    const { db, state } = database();
    const result = await registerParentAccount(db, { ...input, role: 'teacher' }, now);
    expect(result.user).toMatchObject({ email: 'parent@example.com', role: 'parent', displayName: 'Ada' });
    expect(await verifySecret(input.password, state.accounts[0].passwordHash as string)).toBe(true);
    expect(state.sessions).toHaveLength(1);
    expect(result.rawToken).toBeTruthy();
  });
  it('rejects a duplicate parent email with 409', async () => {
    const { db, state } = database();
    await registerParentAccount(db, input, now);
    await expect(registerParentAccount(db, input, now)).rejects.toMatchObject({ status: 409 });
    expect(state.accounts).toHaveLength(1); expect(state.sessions).toHaveLength(1);
  });
  it('creates a teacher only from a matching single-use invite', async () => {
    const invite = { code: 'teacher-code', role: 'teacher', studentId: 'student-1', expiresAt: new Date('2026-12-30T12:00:00Z'), usedAt: null };
    const { db, state } = database([invite]);
    const result = await registerTeacherFromInvite(db, { ...input, inviteCode: invite.code }, now);
    expect(result.user.role).toBe('teacher'); expect(invite.usedAt).toEqual(now);
    expect(state.guardians).toMatchObject([{ userId: 'user-1', studentId: 'student-1', relationship: 'teacher' }]);
    expect(state.sessions).toHaveLength(1);
    await expect(registerTeacherFromInvite(db, { ...input, email: 'other@example.com', inviteCode: invite.code }, now)).rejects.toMatchObject({ status: 403 });
  });
  it('rejects a parent invite without consuming it', async () => {
    const invite = { code: 'parent-code', role: 'parent', studentId: 'student-1', expiresAt: new Date('2026-12-30T12:00:00Z'), usedAt: null };
    const { db, state } = database([invite]);
    await expect(registerTeacherFromInvite(db, { ...input, inviteCode: invite.code }, now)).rejects.toMatchObject({ status: 403 });
    expect(invite.usedAt).toBeNull(); expect(state.accounts).toHaveLength(0); expect(state.sessions).toHaveLength(0);
  });
  it('rejects an expired invite without creating an account or session', async () => {
    const invite = { code: 'expired', role: 'teacher', studentId: 'student-1', expiresAt: new Date('2026-12-29T12:00:00Z'), usedAt: null };
    const { db, state } = database([invite]);
    await expect(registerTeacherFromInvite(db, { ...input, inviteCode: invite.code }, now)).rejects.toMatchObject({ status: 403 });
    expect(invite.usedAt).toBeNull(); expect(state.accounts).toHaveLength(0); expect(state.sessions).toHaveLength(0);
  });
  it('rolls back invite use when the email is already registered', async () => {
    const invite = { code: 'teacher-code', role: 'teacher', studentId: 'student-1', expiresAt: new Date('2026-12-30T12:00:00Z'), usedAt: null };
    const { db, state } = database([invite]);
    await registerParentAccount(db, input, now);
    await expect(registerTeacherFromInvite(db, { ...input, inviteCode: invite.code }, now)).rejects.toMatchObject({ status: 409 });
    expect(invite.usedAt).toBeNull(); expect(state.accounts).toHaveLength(1); expect(state.sessions).toHaveLength(1);
  });
});
