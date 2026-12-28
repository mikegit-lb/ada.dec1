import { describe, expect, it } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { DbClient } from '@/db';
import { studentCourseEnrollments, studentGuardians, users, students } from '@/db/schema';
import { seedInitialAccounts } from '@/db/seed';
import { assertStudentEnrolled, enrollStudentInCourse, listStudentCourses } from '@/lib/courseware-service';

const adult = { kind: 'adult', userId: 'adult-1', role: 'parent', displayName: 'Parent', email: 'parent@example.com' } as const;
const now = new Date('2026-12-29T12:00:00Z');
const dialect = new PgDialect();

describe('course enrollment', () => {
  it('lists only registered course packages for a student', async () => {
    const db = { select: () => ({ from: (table: unknown) => ({ where: async (where: Parameters<PgDialect['sqlToQuery']>[0]) => {
      expect(table).toBe(studentCourseEnrollments);
      expect(dialect.sqlToQuery(where).params).toContain('student-1');
      return [ { studentId: 'student-1', courseId: 'luna-a1-a2', enrolledByUserId: null, enrolledAt: now }, { studentId: 'student-1', courseId: 'removed', enrolledByUserId: null, enrolledAt: now } ];
    } }) }) } as unknown as DbClient;
    expect(await listStudentCourses(db, 'student-1')).toMatchObject([{ courseId: 'luna-a1-a2' }]);
    expect(await listStudentCourses(db, 'student-1')).toHaveLength(1);
  });
  it('allows an adult to enroll only a linked student', async () => {
    const inserted: Record<string, unknown>[] = [];
    let linked = false;
    const db = {
      select: () => ({ from: (table: unknown) => ({ where: () => ({ limit: async () => table === studentGuardians && linked ? [{ userId: adult.userId, studentId: 'student-1' }] : [] }) }) }),
      insert: () => ({ values: (value: Record<string, unknown>) => ({ onConflictDoNothing: () => ({ returning: async () => { inserted.push(value); return [value]; } }) }) }),
    } as unknown as DbClient;
    await expect(enrollStudentInCourse(db, adult, 'student-1', 'luna-a1-a2', now)).rejects.toMatchObject({ status: 403 });
    expect(inserted).toHaveLength(0);
    linked = true;
    expect(await enrollStudentInCourse(db, adult, 'student-1', 'luna-a1-a2', now)).toMatchObject({ studentId: 'student-1', courseId: 'luna-a1-a2', enrolledByUserId: 'adult-1', enrolledAt: now });
  });
  it('rejects an unknown course ID', async () => {
    await expect(enrollStudentInCourse({} as DbClient, adult, 'student-1', 'unknown', now)).rejects.toMatchObject({ status: 404 });
  });
  it('rejects access to an unenrolled or unknown course', async () => {
    const db = { select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }) } as unknown as DbClient;
    await expect(assertStudentEnrolled(db, 'student-1', 'luna-a1-a2')).rejects.toMatchObject({ status: 403 });
    await expect(assertStudentEnrolled(db, 'student-1', 'unknown')).rejects.toMatchObject({ status: 404 });
  });
  it('enrolls a seeded student in the default course idempotently', async () => {
    const records: Record<string, unknown>[] = [];
    const db = {
      select: () => ({ from: (table: unknown) => ({ where: () => ({ limit: async () => table === users ? [{ id: 'adult-1' }] : table === students ? [{ id: 'student-1' }] : [] }) }) }),
      insert: (table: unknown) => ({ values: (row: Record<string, unknown>) => ({ onConflictDoNothing: async () => { if (table === studentCourseEnrollments && !records.length) records.push(row); } }) }),
    } as unknown as DbClient;
    const options = { adultEmail: 'p@example.com', adultPassword: 'Password1', adultRole: 'parent' as const, adultName: 'Parent', studentName: 'Ada', studentCode: 'ADA-2026', studentPin: '1234' };
    await seedInitialAccounts(db, options); await seedInitialAccounts(db, options);
    expect(records).toEqual([{ studentId: 'student-1', courseId: 'luna-a1-a2', enrolledByUserId: 'adult-1' }]);
  });
});
