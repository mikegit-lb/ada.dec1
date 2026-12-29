import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import type { DbClient } from '@/db';
import { registerParentAccount } from '@/lib/auth/pairing-service';
import { createStudentForGuardian } from '@/lib/dashboard-service';
import { assertStudentEnrolled, listStudentCourses } from '@/lib/courseware-service';
import { recordStudentAttempts } from '@/lib/progress-service';

describe('courseware workflow with PostgreSQL', () => {
  it('creates a parent and enrolled student, then saves and deduplicates course progress', async () => {
    const client = await PGlite.create();
    try {
      for (const name of ['0000_hard_penance.sql', '0001_courseware_enrollments.sql', '0002_course_scoped_activity.sql']) await client.exec(await readFile(`drizzle/${name}`, 'utf8'));
      const db = drizzle({ client }) as unknown as DbClient;
      const parent = await registerParentAccount(db, { displayName: 'Parent', email: 'parent@example.com', password: 'Password123!' });
      const actor = { kind: 'adult' as const, userId: parent.user.id, role: parent.user.role, displayName: parent.user.displayName, email: parent.user.email };
      const student = await createStudentForGuardian(db, actor, { displayName: 'Ada', pin: '2468' });
      expect((await listStudentCourses(db, student.studentId)).map(row => row.courseId)).toEqual(['luna-a1-a2']);
      await expect(assertStudentEnrolled(db, student.studentId, 'luna-a1-a2')).resolves.toBeUndefined();
      const payload = { courseId: 'luna-a1-a2', events: [{ clientEventId: 'event-1', topicType: 'grammar', topicId: 'g-01-pronouns-to-be', questionId: 'q1', promptText: 'I ... happy', expectedAnswer: 'am', chosenAnswer: 'am', wasCorrect: true }], topicCompletion: { topicType: 'grammar', topicId: 'g-01-pronouns-to-be', score: 1, total: 1 } };
      const first = await recordStudentAttempts(db, student.studentId, payload);
      const replay = await recordStudentAttempts(db, student.studentId, payload);
      expect(first.insertedCount).toBe(1);
      expect(replay.duplicateCount).toBe(1);
      expect(replay.starsAwarded).toBe(0);
      const result = await client.query('SELECT course_id, topic_id, crowns FROM topic_progress');
      expect(result.rows).toEqual([{ course_id: 'luna-a1-a2', topic_id: 'g-01-pronouns-to-be', crowns: 3 }]);
    } finally { await client.close(); }
  }, 30000);
});
