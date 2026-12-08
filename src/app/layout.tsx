import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import './globals.css';

export const metadata: Metadata = {
  title: "Luna's English Adventure",
  description:
    'Joyful A1–A2 English learning adventure with voice assist, stories, speaking studio, and games.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-purple-200 selection:text-purple-950">
        <StudentPreferencesProvider>{children}</StudentPreferencesProvider>
      </body>
    </html>
  );
}
