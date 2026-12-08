import { and, eq, gt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb, type DbClient } from '@/db';
import { sessions, students, users } from '@/db/schema';
import { generateOpaqueToken, hashToken } from './crypto';

export const SESSION_COOKIE_NAME = 'luna_session';
export const ADULT_SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const STUDENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days sliding
const STUDENT_SLIDE_THRESHOLD_MS = 29 * 24 * 60 * 60 * 1000;

export type AdultRole = 'teacher' | 'parent';

export type AuthActor =
  | {
      kind: 'adult';
      userId: string;
      role: AdultRole;
      displayName: string;
      email: string;
    }
  | {
      kind: 'student';
      studentId: string;
      displayName: string;
      studentCode: string;
    };

export async function createAdultSession(
  db: DbClient,
  userId: string,
  now: Date = new Date(),
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(now.getTime() + ADULT_SESSION_TTL_MS);

  await db.insert(sessions).values({
    tokenHash,
    userId,
    studentId: null,
    actorType: 'adult',
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function createStudentSession(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(now.getTime() + STUDENT_SESSION_TTL_MS);

  await db.insert(sessions).values({
    tokenHash,
    userId: null,
    studentId,
    actorType: 'student',
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function resolveActorFromToken(
  db: DbClient,
  rawToken: string | undefined,
  now: Date = new Date(),
): Promise<AuthActor | null> {
  if (!rawToken) {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const sessionRows = await db
    .select({
      id: sessions.id,
      actorType: sessions.actorType,
      userId: sessions.userId,
      studentId: sessions.studentId,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  const session = sessionRows[0];
  if (!session) {
    return null;
  }

  if (session.actorType === 'adult' && session.userId) {
    const userRows = await db
      .select({
        id: users.id,
        role: users.role,
        displayName: users.displayName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    const user = userRows[0];
    if (!user) {
      return null;
    }

    return {
      kind: 'adult',
      userId: user.id,
      role: user.role,
      displayName: user.displayName,
      email: user.email,
    };
  }

  if (session.actorType === 'student' && session.studentId) {
    const studentRows = await db
      .select({
        id: students.id,
        displayName: students.displayName,
        studentCode: students.studentCode,
      })
      .from(students)
      .where(eq(students.id, session.studentId))
      .limit(1);

    const student = studentRows[0];
    if (!student) {
      return null;
    }

    const remainingMs = session.expiresAt.getTime() - now.getTime();
    if (remainingMs < STUDENT_SLIDE_THRESHOLD_MS) {
      const nextExpiresAt = new Date(now.getTime() + STUDENT_SESSION_TTL_MS);
      await db
        .update(sessions)
        .set({ expiresAt: nextExpiresAt })
        .where(eq(sessions.id, session.id));
    }

    return {
      kind: 'student',
      studentId: student.id,
      displayName: student.displayName,
      studentCode: student.studentCode,
    };
  }

  return null;
}

export async function destroySessionByToken(
  db: DbClient,
  rawToken: string | undefined,
): Promise<void> {
  if (!rawToken) {
    return;
  }
  const tokenHash = hashToken(rawToken);
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(0),
    maxAge: 0,
  });
}

export async function getCurrentActor(db?: DbClient): Promise<AuthActor | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }
  return resolveActorFromToken(db ?? getDb(), rawToken);
}

export async function destroySession(db?: DbClient): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await destroySessionByToken(db ?? getDb(), rawToken);
  }
  await clearSessionCookie();
}
