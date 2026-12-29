import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ actor: vi.fn(), enrolled: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getCurrentActor: mocks.actor }));
vi.mock('@/db', () => ({ getDb: () => ({}) }));
vi.mock('@/lib/courseware-service', () => ({ assertStudentEnrolled: mocks.enrolled }));
import { AuthError } from '@/lib/auth/rbac';
import { getLearnerCourse } from '@/lib/learner-course';

describe('learner course access', () => {
  beforeEach(() => vi.resetAllMocks());
  it('allows the initial course as demo for a signed-out visitor', async () => {
    mocks.actor.mockResolvedValue(null);
    expect(await getLearnerCourse()).toMatchObject({ isDemo: true, course: { manifest: { id: 'luna-a1-a2' } } });
    expect(mocks.enrolled).not.toHaveBeenCalled();
  });
  it('checks the signed-in student enrollment before opening a course', async () => {
    mocks.actor.mockResolvedValue({ kind: 'student', studentId: 's1' });
    mocks.enrolled.mockRejectedValue(new AuthError(403, 'Not enrolled'));
    await expect(getLearnerCourse('luna-a1-a2')).rejects.toMatchObject({ status: 403 });
    expect(mocks.enrolled).toHaveBeenCalledWith(expect.anything(), 's1', 'luna-a1-a2');
  });
  it('rejects unknown courses', async () => {
    await expect(getLearnerCourse('unknown')).rejects.toMatchObject({ status: 404 });
  });
});
