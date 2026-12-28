import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const student = '00000000-0000-4000-8000-000000000001';
const adult = '00000000-0000-4000-8000-000000000002';
const migration = (file: string) => readFile(`drizzle/${file}`, 'utf8');

describe('courseware migrations', () => {
  it('backfills existing enrollments and course activity without losing rows', async () => {
    const db = await PGlite.create();
    try {
      await db.exec(await migration('0000_hard_penance.sql'));
      await db.exec(`
        INSERT INTO users (id,email,password_hash,role,display_name) VALUES ('${adult}','p@example.com','hash','parent','P');
        INSERT INTO students (id,display_name,student_code,pin_hash,stars_balance,xp) VALUES ('${student}','Ada','ADA-1','hash',12,55);
        INSERT INTO topic_progress (student_id,topic_type,topic_id,crowns) VALUES ('${student}','grammar','same',2);
        INSERT INTO attempt_events (student_id,client_event_id,topic_type,topic_id,question_id,prompt_text,expected_answer,chosen_answer,was_correct) VALUES ('${student}','event-1','grammar','same','q','p','a','a',true);
        INSERT INTO vocab_srs (student_id,word_id,box) VALUES ('${student}','word-1',3);
        INSERT INTO reading_reflections (student_id,passage_id,response_text) VALUES ('${student}','reading-1','remember me');
        INSERT INTO speaking_recordings (student_id,ladder_id,rung_index,prompt_text,mime_type,duration_ms,size_bytes,expires_at) VALUES ('${student}','ladder-1',1,'p','audio/webm',1000,5,now());
        INSERT INTO assignments (student_id,assigned_by_user_id,topic_type,topic_id,note) VALUES ('${student}','${adult}','grammar','same','practice');
      `);
      await db.exec(await migration('0001_courseware_enrollments.sql'));
      await db.exec(await migration('0002_course_scoped_activity.sql'));
      const enrollment = await db.query('SELECT student_id, course_id FROM student_course_enrollments');
      expect(enrollment.rows).toEqual([{ student_id: student, course_id: 'luna-a1-a2' }]);
      for (const table of ['topic_progress', 'attempt_events', 'vocab_srs', 'reading_reflections', 'speaking_recordings', 'assignments']) {
        const rows = await db.query(`SELECT course_id FROM ${table}`);
        expect(rows.rows).toEqual([{ course_id: 'luna-a1-a2' }]);
      }
      expect((await db.query('SELECT crowns FROM topic_progress')).rows).toEqual([{ crowns: 2 }]);
      expect((await db.query('SELECT stars_balance, xp FROM students')).rows).toEqual([{ stars_balance: 12, xp: 55 }]);
      await db.exec(`
        INSERT INTO topic_progress (student_id,course_id,topic_type,topic_id,crowns) VALUES ('${student}','course-two','grammar','same',1);
        INSERT INTO vocab_srs (student_id,course_id,word_id,box) VALUES ('${student}','course-two','word-1',1);
        INSERT INTO attempt_events (student_id,course_id,client_event_id,topic_type,topic_id,question_id,prompt_text,expected_answer,chosen_answer,was_correct) VALUES ('${student}','course-two','event-1','grammar','same','q','p','a','a',true);
      `);
      expect((await db.query('SELECT count(*)::int AS count FROM attempt_events')).rows).toEqual([{ count: 2 }]);
      await expect(db.exec(`INSERT INTO attempt_events (student_id,course_id,client_event_id,topic_type,topic_id,question_id,prompt_text,expected_answer,chosen_answer,was_correct) VALUES ('${student}','course-two','event-1','grammar','same','q','p','a','a',true)`)).rejects.toThrow();
    } finally { await db.close(); }
  }, 30000);
});
