import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import type { DbClient } from '@/db';
import * as dbModule from '@/db';
import * as session from '@/lib/auth/session';
import { registerParentAccount } from '@/lib/auth/pairing-service';
import { createStudentForGuardian } from '@/lib/dashboard-service';
import { GRAMMAR_UNITS } from '@/content/grammar';
import { READING_PASSAGES } from '@/content/reading';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { VOCAB_WORDS } from '@/content/vocabulary';
import { POST as attempts } from '@/app/api/student/attempts/route';
import { POST as review } from '@/app/api/student/vocab-review/route';
import { POST as reflection } from '@/app/api/student/reading-reflection/route';
import { POST as recording } from '@/app/api/recordings/route';
import { POST as assign } from '@/app/api/dashboard/students/[studentId]/assignments/route';
import { GET as overview } from '@/app/api/dashboard/students/[studentId]/overview/route';

// A test-only second package has the same topic IDs as Luna but a distinct course ID.
vi.mock('@/content/courses/registry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/content/courses/registry')>();
  const base = actual.DEFAULT_COURSE_ID;
  const original = (id: string) => id === 'course-two' ? base : id;
  return {
    ...actual,
    getCourseById: (id: string) => { const course = actual.getCourseById(original(id)); return course && { ...course, id }; },
    getCoursePackage: (id: string) => { const course = actual.getCoursePackage(original(id)); return course && { ...course, manifest: { ...course.manifest, id } }; },
    resolveCourseTopic: (id: string, type: Parameters<typeof actual.resolveCourseTopic>[1], topic: string) => { const result = actual.resolveCourseTopic(original(id), type, topic); return result && { ...result, courseId: id }; },
    getCourseTopicAliases: (id: string, type: Parameters<typeof actual.getCourseTopicAliases>[1], topic: string) => actual.getCourseTopicAliases(original(id), type, topic),
    isCourseVocabularyWord: (id: string, word: string) => actual.isCourseVocabularyWord(original(id), word),
  };
});

describe('two course activity isolation', () => {
  it('isolates matching topic IDs in writes, replay and adult overview', async () => {
    const client = await PGlite.create();
    try {
      for (const file of ['0000_hard_penance.sql', '0001_courseware_enrollments.sql', '0002_course_scoped_activity.sql', '0003_recording_replay.sql']) await client.exec(await readFile(`drizzle/${file}`, 'utf8'));
      const db = drizzle({ client }) as unknown as DbClient;
      vi.spyOn(dbModule, 'getDb').mockReturnValue(db);
      const parent = await registerParentAccount(db, { displayName: 'Parent', email: 'parent@example.com', password: 'Password123!' });
      const adult = { kind: 'adult' as const, userId: parent.user.id, role: parent.user.role, displayName: parent.user.displayName, email: parent.user.email };
      const student = await createStudentForGuardian(db, adult, { displayName: 'Ada', pin: '2468' });
      await client.query("INSERT INTO student_course_enrollments (student_id,course_id) VALUES ($1,'course-two')", [student.studentId]);
      const actor = vi.spyOn(session, 'getCurrentActor').mockResolvedValue({ kind: 'student', studentId: student.studentId, displayName: 'Ada', studentCode: 'ADA-1' });
      const json = (data: unknown) => new Request('http://localhost/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const context = { params: Promise.resolve({ studentId: student.studentId }) };
      for (const courseId of ['luna-a1-a2', 'course-two']) {
        const data = { courseId, events: [{ clientEventId: 'same-event', topicType: 'grammar', topicId: GRAMMAR_UNITS[0]!.id, questionId: 'q1', promptText: 'Hi', expectedAnswer: 'a', chosenAnswer: 'a', wasCorrect: true }], topicCompletion: { topicType: 'grammar', topicId: GRAMMAR_UNITS[0]!.id, score: 1, total: 1 } };
        expect((await attempts(json(data))).status).toBe(200);
        expect((await attempts(json(data))).status).toBe(200);
        expect((await review(json({ courseId, reviews: [{ clientEventId: 'same-vocab', wordId: VOCAB_WORDS[0]!.id, wasCorrect: true }] }))).status).toBe(200);
        expect((await reflection(json({ courseId, passageId: READING_PASSAGES[0]!.id, responseText: `Reflection ${courseId}` }))).status).toBe(201);
        const form = new FormData();
        form.set('courseId', courseId); form.set('clientRecordingId', 'same-recording'); form.set('ladderId', SPEAKING_LADDERS[0]!.id); form.set('rungIndex', '1'); form.set('promptText', 'Hi'); form.set('durationMs', '1000'); form.set('audio', new File([new Uint8Array([1, 2])], 'clip.webm', { type: 'audio/webm' }));
        expect((await recording(new Request('http://localhost/api/recordings', { method: 'POST', body: form }))).status).toBe(201);
        actor.mockResolvedValue(adult);
        expect((await assign(json({ courseId, topicType: 'grammar', topicId: GRAMMAR_UNITS[0]!.id, note: `Assignment ${courseId}` }), context)).status).toBe(201);
        actor.mockResolvedValue({ kind: 'student', studentId: student.studentId, displayName: 'Ada', studentCode: 'ADA-1' });
      }
      for (const table of ['topic_progress', 'vocab_srs', 'reading_reflections', 'speaking_recordings', 'assignments']) {
        expect((await client.query(`SELECT course_id FROM ${table} ORDER BY course_id`)).rows).toEqual([{ course_id: 'course-two' }, { course_id: 'luna-a1-a2' }]);
      }
      expect((await client.query("SELECT course_id FROM attempt_events WHERE client_event_id='same-event' ORDER BY course_id")).rows).toEqual([{ course_id: 'course-two' }, { course_id: 'luna-a1-a2' }]);
      actor.mockResolvedValue(adult);
      for (const courseId of ['luna-a1-a2', 'course-two']) {
        const response = await overview(new Request(`http://localhost/api/overview?courseId=${courseId}`), context);
        expect(response.status).toBe(200);
        const data = await response.json();
        expect(data.assignments.map((item: { note: string }) => item.note)).toEqual([`Assignment ${courseId}`]);
        expect(data.recordings).toHaveLength(1);
        expect(data.readings.find((item: { passageId: string }) => item.passageId === READING_PASSAGES[0]!.id).reflections[0].responseText).toBe(`Reflection ${courseId}`);
      }
    } finally { vi.restoreAllMocks(); await client.close(); }
  }, 30000);
});
