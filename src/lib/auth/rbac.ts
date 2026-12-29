import { and, eq } from 'drizzle-orm';
import type { DbClient } from '@/db';
import { studentGuardians } from '@/db/schema';
import type { AdultRole, AuthActor } from './session';

export class AuthError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export type AdultAction =
  | 'view_overview'
  | 'view_mistakes'
  | 'view_vocab_srs'
  | 'view_readings'
  | 'play_recording'
  | 'delete_recording'
  | 'send_feedback'
  | 'generate_pairing_link'
  | 'reset_student_pin'
  | 'create_student'
  | 'issue_invite_code'
  | 'manage_assignments'
  | 'manage_reward_milestones'
  | 'export_report';

const PERMISSIONS_MATRIX: Record<AdultAction, Record<AdultRole, boolean>> = {
  view_overview: { teacher: true, parent: true },
  view_mistakes: { teacher: true, parent: true },
  view_vocab_srs: { teacher: true, parent: true },
  view_readings: { teacher: true, parent: true },
  play_recording: { teacher: true, parent: true },
  delete_recording: { teacher: true, parent: true },
  send_feedback: { teacher: true, parent: true },
  generate_pairing_link: { teacher: true, parent: true },
  reset_student_pin: { teacher: true, parent: true },
  create_student: { teacher: true, parent: true },
  issue_invite_code: { teacher: true, parent: true },
  manage_assignments: { teacher: true, parent: true },
  manage_reward_milestones: { teacher: true, parent: true },
  export_report: { teacher: true, parent: true },
};

export function canPerformAction(role: AdultRole, action: AdultAction): boolean {
  const row = PERMISSIONS_MATRIX[action];
  if (!row) {
    return false;
  }
  return Boolean(row[role]);
}

export function requireAdult(
  actor: AuthActor | null,
): Extract<AuthActor, { kind: 'adult' }> {
  if (!actor) {
    throw new AuthError(401, 'Authentication required');
  }
  if (actor.kind !== 'adult') {
    throw new AuthError(403, 'Adult account required');
  }
  return actor;
}

export function requireStudent(
  actor: AuthActor | null,
): Extract<AuthActor, { kind: 'student' }> {
  if (!actor) {
    throw new AuthError(401, 'Authentication required');
  }
  if (actor.kind !== 'student') {
    throw new AuthError(403, 'Student account required');
  }
  return actor;
}

export function assertOutboxOwner(request: Request, studentId: string): void {
  const owner = request.headers.get('X-Luna-Student-Id');
  if (owner && owner !== studentId) throw new AuthError(403, 'Queued activity belongs to a different student');
}

export async function assertCanAccessStudent(
  db: DbClient,
  actor: AuthActor,
  studentId: string,
): Promise<void> {
  if (actor.kind === 'student') {
    if (actor.studentId !== studentId) {
      throw new AuthError(403, 'Forbidden: cannot access another student');
    }
    return;
  }

  const rows = await db
    .select({
      userId: studentGuardians.userId,
      studentId: studentGuardians.studentId,
    })
    .from(studentGuardians)
    .where(
      and(
        eq(studentGuardians.userId, actor.userId),
        eq(studentGuardians.studentId, studentId),
      ),
    )
    .limit(1);

  if (!rows[0]) {
    throw new AuthError(403, 'Forbidden: student is not linked to your account');
  }
}
