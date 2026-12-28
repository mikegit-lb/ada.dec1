import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { getDb, type DbClient } from './index';
import { studentCourseEnrollments, studentGuardians, students, users } from './schema';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

function hashSecretForSeed(plain: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16).toString('hex');
    scryptCb(
      plain,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
      },
    );
  });
}

export interface SeedInitialAccountsOptions {
  adultEmail: string;
  adultPassword: string;
  adultRole: 'teacher' | 'parent';
  adultName: string;
  studentName: string;
  studentCode: string;
  studentPin: string;
}

export async function seedInitialAccounts(
  db: DbClient,
  opts: SeedInitialAccountsOptions,
): Promise<{ userId: string; studentId: string }> {
  const normalizedEmail = opts.adultEmail.trim().toLowerCase();
  const normalizedStudentCode = opts.studentCode.trim().toUpperCase();

  if (!normalizedEmail) {
    throw new Error('adultEmail is required');
  }
  if (!opts.adultPassword || opts.adultPassword.length < 8) {
    throw new Error('adultPassword must be at least 8 characters');
  }
  if (!/^\d{4}$/.test(opts.studentPin)) {
    throw new Error('studentPin must be a 4-digit numeric string');
  }

  let userId: string;
  const existingUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingUsers[0]) {
    userId = existingUsers[0].id;
  } else {
    const passwordHash = await hashSecretForSeed(opts.adultPassword);
    const [insertedUser] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        passwordHash,
        role: opts.adultRole,
        displayName: opts.adultName.trim(),
      })
      .returning({ id: users.id });
    if (!insertedUser) {
      throw new Error('Failed to insert initial adult user');
    }
    userId = insertedUser.id;
  }

  let studentId: string;
  const existingStudents = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.studentCode, normalizedStudentCode))
    .limit(1);

  if (existingStudents[0]) {
    studentId = existingStudents[0].id;
  } else {
    const pinHash = await hashSecretForSeed(opts.studentPin);
    const [insertedStudent] = await db
      .insert(students)
      .values({
        displayName: opts.studentName.trim(),
        studentCode: normalizedStudentCode,
        pinHash,
      })
      .returning({ id: students.id });
    if (!insertedStudent) {
      throw new Error('Failed to insert initial student');
    }
    studentId = insertedStudent.id;
  }

  await db
    .insert(studentGuardians)
    .values({
      userId,
      studentId,
      relationship: opts.adultRole,
    })
    .onConflictDoNothing();

  await db.insert(studentCourseEnrollments).values({
    studentId, courseId: DEFAULT_COURSE_ID, enrolledByUserId: userId,
  }).onConflictDoNothing();

  return { userId, studentId };
}

async function runCli(): Promise<void> {
  const roleEnv = process.env.SEED_ADULT_ROLE ?? 'teacher';
  if (roleEnv !== 'teacher' && roleEnv !== 'parent') {
    throw new Error(`Invalid SEED_ADULT_ROLE "${roleEnv}": expected "teacher" or "parent"`);
  }

  const db = getDb();
  const result = await seedInitialAccounts(db, {
    adultEmail: process.env.SEED_ADULT_EMAIL ?? 'teacher@example.com',
    adultPassword: process.env.SEED_ADULT_PASSWORD ?? 'ChangeMe123!',
    adultRole: roleEnv,
    adultName: process.env.SEED_ADULT_NAME ?? 'Teacher',
    studentName: process.env.SEED_STUDENT_NAME ?? 'Ada',
    studentCode: process.env.SEED_STUDENT_CODE ?? 'ADA-2026',
    studentPin: process.env.SEED_STUDENT_PIN ?? '1234',
  });

  console.log(
    `Seeded initial accounts cleanly: userId=${result.userId}, studentId=${result.studentId}`,
  );
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  runCli()
    .then(() => process.exit(0))
    .catch((error: unknown) => {
      console.error('Seed failed:', error);
      process.exit(1);
    });
}
