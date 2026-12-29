import { readFile } from 'node:fs/promises';
import { describe, it, expect, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import type { DbClient } from '@/db';
import * as dbModule from '@/db';
import * as session from '@/lib/auth/session';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { POST } from '@/app/api/recordings/route';

describe('recording replay', () => {
  it('stores one recording when the first response was lost and the same upload is retried', async () => {
    const client = await PGlite.create();
    try {
      for (const name of ['0000_hard_penance.sql', '0001_courseware_enrollments.sql', '0002_course_scoped_activity.sql', '0003_recording_replay.sql']) await client.exec(await readFile(`drizzle/${name}`, 'utf8'));
      const id = '00000000-0000-4000-8000-000000000001';
      await client.query("INSERT INTO students (id,display_name,student_code,pin_hash) VALUES ($1,'Ada','ADA-1','hash')", [id]);
      await client.query("INSERT INTO student_course_enrollments (student_id,course_id) VALUES ($1,'luna-a1-a2')", [id]);
      vi.spyOn(dbModule, 'getDb').mockReturnValue(drizzle({ client }) as unknown as DbClient);
      vi.spyOn(session, 'getCurrentActor').mockResolvedValue({ kind: 'student', studentId: id, displayName: 'Ada', studentCode: 'ADA-1' });
      const upload = () => {
        const data = new FormData();
        data.set('clientRecordingId', 'draft-123'); data.set('courseId', 'luna-a1-a2'); data.set('ladderId', SPEAKING_LADDERS[0]!.id); data.set('rungIndex', '1'); data.set('promptText', 'Hello'); data.set('durationMs', '1000');
        data.set('audio', new File([new Uint8Array([1, 2, 3])], 'voice.webm', { type: 'audio/webm' }));
        return POST(new Request('http://localhost/api/recordings', { method: 'POST', body: data }));
      };
      expect((await upload()).status).toBe(201);
      expect((await upload()).status).toBe(201);
      expect((await client.query('SELECT count(*)::int AS count FROM speaking_recordings')).rows).toEqual([{ count: 1 }]);
      expect((await client.query('SELECT count(*)::int AS count FROM speaking_audio_blobs')).rows).toEqual([{ count: 1 }]);
    } finally { vi.restoreAllMocks(); await client.close(); }
  }, 30000);
});
