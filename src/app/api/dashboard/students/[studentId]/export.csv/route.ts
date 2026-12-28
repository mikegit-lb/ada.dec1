import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { serializeProgressCsv } from '@/lib/csv-export';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';
import {
  DashboardError,
  buildCsvReportInput,
  getStudentDashboardOverview,
  getStudentMistakes,
} from '@/lib/dashboard-service';

function sanitizeFilenameSegment(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40) || 'student';
}

export async function GET(
  request: Request,
  context: { params: Promise<{ studentId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'export_report')) {
      throw new AuthError(403, 'Not allowed to export student progress report');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const courseId = new URL(request.url).searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, studentId, courseId);

    const [overview, mistakes] = await Promise.all([
      getStudentDashboardOverview(db, studentId, undefined, undefined, courseId),
      getStudentMistakes(db, studentId, { limit: 200, courseId }),
    ]);

    const csv = serializeProgressCsv(buildCsvReportInput(overview, mistakes));
    const safeCode = sanitizeFilenameSegment(overview.student.studentCode);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="luna-progress-${safeCode}.csv"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/dashboard/students/[studentId]/export.csv failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
