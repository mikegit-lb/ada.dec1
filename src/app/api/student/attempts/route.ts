import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, assertOutboxOwner, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { recordAttemptsPayloadSchema, recordStudentAttempts } from '@/lib/progress-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { resolveCourseTopic } from '@/content/courses/registry';
import type { CourseTopicType } from '@/content/courses/types';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);
    assertOutboxOwner(request, student.studentId);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = recordAttemptsPayloadSchema.safeParse(body);
    if (!parsed.success) throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid attempts payload');
    await assertStudentEnrolled(db, student.studentId, parsed.data.courseId);
    const topics = [...parsed.data.events, ...(parsed.data.topicCompletion ? [parsed.data.topicCompletion] : [])];
    if (topics.some(topic => !resolveCourseTopic(parsed.data.courseId, topic.topicType as CourseTopicType, topic.topicId))) {
      throw new AuthError(400, 'Unknown course topic');
    }
    const result = await recordStudentAttempts(db, student.studentId, parsed.data);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/student/attempts failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
