import { describe, expect, it } from 'vitest';
import { getCourseById, listCourses, resolveCourseTopic } from '@/content/courses/registry';

describe('courseware registry', () => {
  it('registers luna-a1-a2 version 1 with all current catalog modules', () => {
    const course = getCourseById('luna-a1-a2');
    expect(listCourses()).toHaveLength(1);
    expect(course).toMatchObject({ id: 'luna-a1-a2', version: 1, levels: ['A1', 'A2'] });
    expect(course?.modules.map(module => module.topicType)).toEqual(['grammar', 'vocab', 'reading', 'speaking', 'books']);
    expect(course?.modules.map(module => module.topicIds.length)).toEqual([40, 25, 24, 20, 15]);
  });
  it('resolves each declared topic by course and stable ID', () => {
    const course = getCourseById('luna-a1-a2')!;
    for (const module of course.modules) for (const id of module.topicIds) {
      const topic = resolveCourseTopic(course.id, module.topicType, id);
      expect(topic).toMatchObject({ courseId: 'luna-a1-a2', topicType: module.topicType, topicId: id });
      expect(topic?.titleEn).toBeTruthy(); expect(topic?.titleTr).toBeTruthy();
    }
    expect(resolveCourseTopic('luna-a1-a2', 'grammar', 'pronouns-to-be')?.titleEn).toBeTruthy();
  });
  it('returns undefined for unknown course and undeclared topic IDs', () => {
    expect(resolveCourseTopic('missing-course', 'grammar', 'pronouns-to-be')).toBeUndefined();
    expect(resolveCourseTopic('luna-a1-a2', 'grammar', 'missing-topic')).toBeUndefined();
    expect(getCourseById('missing-course')).toBeUndefined();
  });
});
