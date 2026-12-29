import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ actor: vi.fn(), list: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getCurrentActor: mocks.actor }));
vi.mock('@/db', () => ({ getDb: () => ({}) }));
vi.mock('@/lib/courseware-service', () => ({ listStudentCourses: mocks.list }));
vi.mock('@/content/courses/registry', () => ({ DEFAULT_COURSE_ID: 'luna-a1-a2', listCourses: () => [ { id: 'luna-a1-a2', titleEn: 'Luna' }, { id: 'other', titleEn: 'Other' } ] }));
import CoursesPage from '@/app/courses/page';

describe('course listing', () => {
  beforeEach(() => vi.resetAllMocks());
  it('shows only the signed-in student’s enrollments', async () => {
    mocks.actor.mockResolvedValue({ kind: 'student', studentId: 'student-one' });
    mocks.list.mockResolvedValue([{ studentId: 'student-one', courseId: 'other' }]);
    const page = await CoursesPage();
    expect(mocks.list).toHaveBeenCalledWith(expect.anything(), 'student-one');
    expect(page.props.courses).toEqual([{ id: 'other', titleEn: 'Other' }]);
    expect(page.props.isDemo).toBe(false);
  });
  it('shows only the initial package to a signed-out visitor', async () => {
    mocks.actor.mockResolvedValue(null);
    const page = await CoursesPage();
    expect(page.props.courses).toEqual([{ id: 'luna-a1-a2', titleEn: 'Luna' }]);
    expect(page.props.isDemo).toBe(true);
    expect(mocks.list).not.toHaveBeenCalled();
  });
});
