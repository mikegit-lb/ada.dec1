import { timingSafeEqual } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { z } from 'zod';
import type { DbClient } from '@/db';
import {
  devicePairingTokens,
  inviteCodes,
  studentGuardians,
  students,
  users,
} from '@/db/schema';
import {
  generateOpaqueToken,
  hashSecret,
  hashToken,
  verifySecret,
} from './crypto';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from './rbac';
import {
  createAdultSession,
  createStudentSession,
  type AdultRole,
  type AuthActor,
} from './session';

export const PAIRING_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const registerAdultSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().trim().min(1, 'Display name is required').max(100),
  role: z.enum(['teacher', 'parent']),
  bootstrapSecret: z.string().optional(),
  inviteCode: z.string().trim().min(1).optional(),
});

export const loginAdultSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const issuePairingSchema = z.object({
  studentId: z.string().uuid('Valid studentId UUID is required'),
});

export type RegisterAdultInput = z.infer<typeof registerAdultSchema>;
export type LoginAdultInput = z.infer<typeof loginAdultSchema>;

export interface AdultRegistrationResult {
  user: { id: string; email: string; role: AdultRole; displayName: string };
  rawToken: string;
  expiresAt: Date;
}

const parentRegistrationSchema = registerAdultSchema.pick({
  email: true, password: true, displayName: true,
});
const teacherRegistrationSchema = parentRegistrationSchema.extend({
  inviteCode: z.string().trim().min(1),
});

async function createRoleAccount(
  db: DbClient,
  rawInput: unknown,
  role: AdultRole,
  now: Date,
): Promise<AdultRegistrationResult> {
  const parsed = (role === 'teacher' ? teacherRegistrationSchema : parentRegistrationSchema).safeParse(rawInput);
  if (!parsed.success) {
    throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid registration payload');
  }
  const { email, displayName, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const passwordHash = await hashSecret(password);

  return db.transaction(async (tx) => {
    let studentId: string | null = null;
    if (role === 'teacher') {
      const inviteCode = 'inviteCode' in parsed.data && typeof parsed.data.inviteCode === 'string'
        ? parsed.data.inviteCode : '';
      const [invite] = await tx.update(inviteCodes).set({ usedAt: now }).where(and(
        eq(inviteCodes.code, inviteCode),
        eq(inviteCodes.role, 'teacher'),
        isNull(inviteCodes.usedAt),
        gt(inviteCodes.expiresAt, now),
      )).returning({ role: inviteCodes.role, studentId: inviteCodes.studentId });
      if (!invite) throw new AuthError(403, 'Invalid, expired, or already used teacher invite');
      studentId = invite.studentId;
    }

    const [user] = await tx.insert(users).values({
      email: normalizedEmail, passwordHash, displayName, role,
    }).onConflictDoNothing({ target: users.email }).returning({
      id: users.id, email: users.email, role: users.role, displayName: users.displayName,
    });
    if (!user) throw new AuthError(409, 'An account with this email already exists');
    if (studentId) {
      await tx.insert(studentGuardians).values({ userId: user.id, studentId, relationship: user.role }).onConflictDoNothing();
    }
    const session = await createAdultSession(tx, user.id, now);
    return { user, ...session };
  });
}

export function registerParentAccount(db: DbClient, rawInput: unknown, now = new Date()): Promise<AdultRegistrationResult> {
  return createRoleAccount(db, rawInput, 'parent', now);
}

export function registerTeacherFromInvite(db: DbClient, rawInput: unknown, now = new Date()): Promise<AdultRegistrationResult> {
  return createRoleAccount(db, rawInput, 'teacher', now);
}
export interface StudentLoginInput {
  studentCode: string;
  pin: string;
}

function secretsMatch(provided: string | undefined, expected: string | undefined): boolean {
  if (!provided || !expected) {
    return false;
  }
  const providedDigest = Buffer.from(hashToken(provided), 'hex');
  const expectedDigest = Buffer.from(hashToken(expected), 'hex');
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function registerAdult(
  db: DbClient,
  rawInput: unknown,
  opts?: { bootstrapAdminSecret?: string; now?: Date },
): Promise<{
  user: { id: string; email: string; role: AdultRole; displayName: string };
  rawToken: string;
  expiresAt: Date;
}> {
  const parsed = registerAdultSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid registration payload');
  }

  const now = opts?.now ?? new Date();
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const existingAnyUser = await db.select({ id: users.id }).from(users).limit(1);

  let assignedRole: AdultRole = parsed.data.role;
  let linkedStudentId: string | null = null;

  if (existingAnyUser.length === 0) {
    const expectedBootstrap =
      opts?.bootstrapAdminSecret ?? process.env.BOOTSTRAP_ADMIN_SECRET;
    if (!secretsMatch(parsed.data.bootstrapSecret, expectedBootstrap)) {
      throw new AuthError(403, 'Valid bootstrap secret is required for initial registration');
    }
  } else {
    if (!parsed.data.inviteCode) {
      throw new AuthError(403, 'Invite code is required to register an additional adult account');
    }

    const emailConflict = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (emailConflict[0]) {
      throw new AuthError(409, 'An account with this email already exists');
    }

    const consumedInvites = await db
      .update(inviteCodes)
      .set({ usedAt: now })
      .where(
        and(
          eq(inviteCodes.code, parsed.data.inviteCode),
          isNull(inviteCodes.usedAt),
          gt(inviteCodes.expiresAt, now),
        ),
      )
      .returning({
        code: inviteCodes.code,
        role: inviteCodes.role,
        studentId: inviteCodes.studentId,
      });

    const consumedInvite = consumedInvites[0];
    if (!consumedInvite) {
      throw new AuthError(403, 'Invalid, expired, or already used invite code');
    }

    assignedRole = consumedInvite.role;
    linkedStudentId = consumedInvite.studentId;
  }

  const passwordHash = await hashSecret(parsed.data.password);
  const insertedUsers = await db
    .insert(users)
    .values({
      email: normalizedEmail,
      passwordHash,
      role: assignedRole,
      displayName: parsed.data.displayName.trim(),
    })
    .returning({
      id: users.id,
      email: users.email,
      role: users.role,
      displayName: users.displayName,
    });

  const user = insertedUsers[0];
  if (!user) {
    throw new AuthError(500, 'Failed to create adult user account');
  }

  if (linkedStudentId) {
    await db
      .insert(studentGuardians)
      .values({
        userId: user.id,
        studentId: linkedStudentId,
        relationship: user.role,
      })
      .onConflictDoNothing();
  }

  const session = await createAdultSession(db, user.id, now);
  return {
    user,
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}

export async function loginAdult(
  db: DbClient,
  rawInput: unknown,
  now: Date = new Date(),
): Promise<{
  user: { id: string; email: string; role: AdultRole; displayName: string };
  rawToken: string;
  expiresAt: Date;
}> {
  const parsed = loginAdultSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid login payload');
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      displayName: users.displayName,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  const user = rows[0];
  if (!user) {
    throw new AuthError(401, 'Invalid email or password');
  }

  const valid = await verifySecret(parsed.data.password, user.passwordHash);
  if (!valid) {
    throw new AuthError(401, 'Invalid email or password');
  }

  const session = await createAdultSession(db, user.id, now);
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    },
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}

export async function loginStudentByPin(
  db: DbClient,
  input: StudentLoginInput,
  now: Date = new Date(),
): Promise<{
  student: { id: string; displayName: string; studentCode: string };
  rawToken: string;
  expiresAt: Date;
}> {
  const normalizedCode =
    typeof input?.studentCode === 'string' ? input.studentCode.trim().toUpperCase() : '';
  const pin = typeof input?.pin === 'string' ? input.pin.trim() : '';

  if (!normalizedCode || !/^\d{4}$/.test(pin)) {
    throw new AuthError(401, 'Invalid student code or 4-digit PIN');
  }

  const rows = await db
    .select({
      id: students.id,
      displayName: students.displayName,
      studentCode: students.studentCode,
      pinHash: students.pinHash,
    })
    .from(students)
    .where(eq(students.studentCode, normalizedCode))
    .limit(1);

  const student = rows[0];
  if (!student) {
    throw new AuthError(401, 'Invalid student code or 4-digit PIN');
  }

  const validPin = await verifySecret(pin, student.pinHash);
  if (!validPin) {
    throw new AuthError(401, 'Invalid student code or 4-digit PIN');
  }

  const session = await createStudentSession(db, student.id, now);
  return {
    student: {
      id: student.id,
      displayName: student.displayName,
      studentCode: student.studentCode,
    },
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}

export async function issuePairingToken(
  db: DbClient,
  actor: AuthActor | null,
  rawStudentId: unknown,
  opts?: { origin?: string; now?: Date },
): Promise<{ rawToken: string; pairUrl: string; expiresAt: string }> {
  const adult = requireAdult(actor);
  if (!canPerformAction(adult.role, 'generate_pairing_link')) {
    throw new AuthError(403, 'Not allowed to generate device pairing links');
  }

  const parsed = issuePairingSchema.safeParse({ studentId: rawStudentId });
  if (!parsed.success) {
    throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid studentId');
  }

  await assertCanAccessStudent(db, adult, parsed.data.studentId);

  const now = opts?.now ?? new Date();
  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(now.getTime() + PAIRING_TOKEN_TTL_MS);

  await db.insert(devicePairingTokens).values({
    tokenHash,
    studentId: parsed.data.studentId,
    createdByUserId: adult.userId,
    expiresAt,
  });

  const base = opts?.origin ? opts.origin.replace(/\/$/, '') : '';
  return {
    rawToken,
    pairUrl: `${base}/pair/${rawToken}`,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function redeemPairingToken(
  db: DbClient,
  rawToken: string,
  now: Date = new Date(),
): Promise<{ studentId: string; rawToken: string; expiresAt: Date }> {
  if (!rawToken || !rawToken.trim()) {
    throw new AuthError(400, 'Missing pairing token');
  }

  const tokenHash = hashToken(rawToken.trim());
  const consumedRows = await db
    .update(devicePairingTokens)
    .set({ usedAt: now })
    .where(
      and(
        eq(devicePairingTokens.tokenHash, tokenHash),
        isNull(devicePairingTokens.usedAt),
        gt(devicePairingTokens.expiresAt, now),
      ),
    )
    .returning({ studentId: devicePairingTokens.studentId });

  const consumed = consumedRows[0];
  if (!consumed) {
    throw new AuthError(410, 'Pairing link is expired or has already been used');
  }

  const session = await createStudentSession(db, consumed.studentId, now);
  return {
    studentId: consumed.studentId,
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}
