import { READING_PASSAGES } from '@/content/reading';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { ReadingLibraryBrowser } from '@/components/reading/ReadingLibraryBrowser';

export default function ReadingLibraryPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#f0f9ff] to-[#fdf4ff]">
      <StudentTopBar isDemo={true} stars={0} streakDays={0} />
      <ReadingLibraryBrowser passages={READING_PASSAGES} />
    </div>
  );
}
