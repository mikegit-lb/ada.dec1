import { STORYBOOKS } from '@/content/storybooks';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ResourceBankBrowser } from '@/components/books/ResourceBankBrowser';

export default function ResourceBankPage() {
  return (
    <SkillWorkspaceShell
      activeSkill="books"
      badgeText="RESOURCE BANK · 15 A1–A2 STORYBOOKS · READ-ALOUD AUDIO"
      title="Storybook Resource Bank"
      subtitle="Flip through 15 illustrated multi-page A1–A2 storybooks starring Köpük and friends, with neural read-aloud audio and tap-to-translate Turkish words."
      tintClass="bg-tint-reading"
    >
      <ResourceBankBrowser books={STORYBOOKS} />
    </SkillWorkspaceShell>
  );
}
