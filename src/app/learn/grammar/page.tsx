import { GRAMMAR_UNITS, GRAMMAR_WORLDS } from '@/content/grammar';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { GrammarMapBrowser } from '@/components/grammar/GrammarMapBrowser';

export default function GrammarMapPage() {
  return (
    <SkillWorkspaceShell
      activeSkill="grammar"
      badgeText="SKILL: GRAMMAR · 40 A1–A2 UNITS · 7 WORLDS"
      title="Grammar Adventure Map"
      subtitle="Every A1 and A2 grammar topic with visual rule cards, Turkish trap tips, exercises, and mini-games."
      tintClass="bg-tint-grammar"
    >
      <GrammarMapBrowser worlds={GRAMMAR_WORLDS} units={GRAMMAR_UNITS} />
    </SkillWorkspaceShell>
  );
}
