import { LUNA_A1_A2 } from './luna-a1-a2/manifest';
import type { CourseManifest, CoursePackage, CourseTopicSummary, CourseTopicType } from './types';

export const DEFAULT_COURSE_ID = 'luna-a1-a2';
const packages: readonly CoursePackage[] = [LUNA_A1_A2];

// Fail during startup if a package declares duplicate or missing topic references.
for (const course of packages) {
  const moduleIds = new Set<string>();
  for (const module of course.manifest.modules) {
    if (moduleIds.has(module.id)) throw new Error(`Duplicate course module ${module.id}`);
    moduleIds.add(module.id);
    const available = new Set(course.topics[module.topicType].map(topic => topic.id));
    if (new Set(module.topicIds).size !== module.topicIds.length || module.topicIds.some(id => !available.has(id))) {
      throw new Error(`Invalid topic references in ${course.manifest.id}/${module.id}`);
    }
  }
}
if (new Set(packages.map(item => item.manifest.id)).size !== packages.length) throw new Error('Duplicate course ID');

export function listCourses(): readonly CourseManifest[] { return packages.map(item => item.manifest); }
export function getCoursePackage(courseId: string): CoursePackage | undefined {
  return packages.find(item => item.manifest.id === courseId);
}
export function getCourseById(courseId: string): CourseManifest | undefined {
  return packages.find(item => item.manifest.id === courseId)?.manifest;
}
export function isCourseVocabularyWord(courseId: string, wordId: string): boolean {
  const course = packages.find(item => item.manifest.id === courseId);
  const word = course?.vocabularyWords.find(item => item.id === wordId);
  return !!word && !!course?.manifest.modules.some(module => module.topicType === 'vocab' && module.topicIds.includes(word.setId));
}
export function getCourseTopicAliases(courseId: string, topicType: CourseTopicType, topicId: string): readonly string[] {
  const course = getCoursePackage(courseId);
  if (!course || !Object.hasOwn(course.topics, topicType)) return [];
  const topic = course.topics[topicType].find(item => item.id === topicId || ('slug' in item && item.slug === topicId));
  if (!topic || !course.manifest.modules.some(module => module.topicType === topicType && module.topicIds.includes(topic.id))) return [];
  return 'slug' in topic ? [topic.id, topic.slug] : [topic.id];
}
export function resolveCourseTopic(courseId: string, topicType: CourseTopicType, topicId: string): CourseTopicSummary | undefined {
  const course = packages.find(item => item.manifest.id === courseId);
  if (!course) return undefined;
  if (!Object.hasOwn(course.topics, topicType)) return undefined;
  const topic = course.topics[topicType].find(item => item.id === topicId || ('slug' in item && item.slug === topicId));
  if (!topic || !course.manifest.modules.some(module => module.topicType === topicType && module.topicIds.includes(topic.id))) return undefined;
  return { courseId, topicType, topicId, titleEn: topic.titleEn, titleTr: topic.titleTr };
}
