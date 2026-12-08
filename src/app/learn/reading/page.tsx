import { READING_PASSAGES } from '@/content/reading';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ReadingLibraryBrowser } from '@/components/reading/ReadingLibraryBrowser';

export default function ReadingLibraryPage() {
  return (
    <SkillWorkspaceShell
      activeSkill="reading"
      badgeText="SKILL: READING · 24 A1–A2 STORIES · READ-ALOUD AUDIO"
      title="Story Library"
      subtitle="Read and listen sentence-by-sentence, tap highlighted words for instant Turkish help, and solve story quizzes."
      tintClass="bg-tint-reading"
    >
      <ReadingLibraryBrowser passages={READING_PASSAGES} />
    </SkillWorkspaceShell>
  );
}
