import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { PastelBackdrop } from '@/components/student/PastelBackdrop';
import './globals.css';

export const metadata: Metadata = {
  title: "Luna's English Adventure — A1–A2 ESL Hub",
  description:
    'Joyful A1–A2 English adventure for young learners: 40 grammar quests, 500 everyday words, 24 read-aloud stories, 20 speaking ladders, and rewards.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@500;600;700&family=Space+Mono:wght@400;700&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-light-surface-container text-light-on-surface font-body min-h-screen antialiased selection:bg-light-secondary-container selection:text-light-on-secondary-container"
      >
        <PastelBackdrop />
        <StudentPreferencesProvider>
          <div className="relative z-10 flex min-h-screen flex-col">
            {children}
          </div>
        </StudentPreferencesProvider>
      </body>
    </html>
  );
}
