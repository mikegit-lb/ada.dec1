import { StudentTopBar } from '@/components/student/StudentTopBar';
import { HomeHub } from '@/components/student/HomeHub';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#fffbeb]">
      <StudentTopBar
        stars={0}
        streakDays={0}
        streakFreezeAvailable={true}
        isDemo={true}
      />
      <HomeHub isDemo={true} stars={0} streakDays={0} unreadCheerCount={0} />
    </div>
  );
}
