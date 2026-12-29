import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { GrammarMapBrowser } from '@/components/grammar/GrammarMapBrowser';

export default async function GrammarMapPage({ searchParams }: { searchParams?: Promise<{ courseId?: string }> }) {
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const units = course.topics.grammar.filter(unit => resolveCourseTopic(courseId, 'grammar', unit.id));
  const worlds = course.grammarWorlds.filter(world => units.some(unit => unit.world === world.world));
  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="grammar"
      badgeText={`SKILL: GRAMMAR · ${units.length} UNITS · ${worlds.length} WORLDS`}
      title="Grammar Adventure Map"
      subtitle="Every A1 and A2 grammar topic with visual rule cards, Turkish trap tips, exercises, and mini-games."
      tintClass="bg-tint-grammar"
    >
      <GrammarMapBrowser worlds={worlds} units={units} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
