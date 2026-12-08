import { GRAMMAR_UNITS, GRAMMAR_WORLDS } from '@/content/grammar';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { GrammarMapBrowser } from '@/components/grammar/GrammarMapBrowser';

export default function GrammarMapPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#faf5ff] to-[#fffbeb]">
      <StudentTopBar isDemo={true} stars={0} streakDays={0} />
      <GrammarMapBrowser worlds={GRAMMAR_WORLDS} units={GRAMMAR_UNITS} />
    </div>
  );
}
