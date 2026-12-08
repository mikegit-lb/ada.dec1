import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await getCurrentActor();

  if (actor === null) {
    redirect('/login');
  }

  if (actor.kind === 'student') {
    redirect('/');
  }

  return <>{children}</>;
}
