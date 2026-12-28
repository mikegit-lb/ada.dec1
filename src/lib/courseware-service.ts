import { and, eq } from 'drizzle-orm';
import type { DbClient } from '@/db';
import { studentCourseEnrollments } from '@/db/schema';
import { getCourseById } from '@/content/courses/registry';
import { AuthError, assertCanAccessStudent, requireAdult } from '@/lib/auth/rbac';
import type { AuthActor } from '@/lib/auth/session';

export type StudentCourseEnrollment = typeof studentCourseEnrollments.$inferSelect;
type AdultActor = Extract<AuthActor, { kind: 'adult' }>;

export async function assertStudentEnrolled(db: DbClient, studentId: string, courseId: string): Promise<void> {
  if (!getCourseById(courseId)) throw new AuthError(404, 'Course not found');
  const [row] = await db.select({ studentId: studentCourseEnrollments.studentId }).from(studentCourseEnrollments)
    .where(and(eq(studentCourseEnrollments.studentId, studentId), eq(studentCourseEnrollments.courseId, courseId))).limit(1);
  if (!row) throw new AuthError(403, 'Student is not enrolled in this course');
}

export async function listStudentCourses(db: DbClient, studentId: string): Promise<StudentCourseEnrollment[]> {
  const rows = await db.select().from(studentCourseEnrollments).where(eq(studentCourseEnrollments.studentId, studentId));
  return rows.filter(row => getCourseById(row.courseId));
}

export async function enrollStudentInCourse(db: DbClient, actor: AdultActor, studentId: string, courseId: string, now = new Date()): Promise<StudentCourseEnrollment> {
  const adult = requireAdult(actor);
  if (!getCourseById(courseId)) throw new AuthError(404, 'Course not found');
  await assertCanAccessStudent(db, adult, studentId);
  const [created] = await db.insert(studentCourseEnrollments).values({ studentId, courseId, enrolledByUserId: adult.userId, enrolledAt: now })
    .onConflictDoNothing().returning();
  if (created) return created;
  const [existing] = await db.select().from(studentCourseEnrollments).where(and(
    eq(studentCourseEnrollments.studentId, studentId), eq(studentCourseEnrollments.courseId, courseId),
  )).limit(1);
  if (!existing) throw new AuthError(500, 'Could not find enrollment');
  return existing;
}
