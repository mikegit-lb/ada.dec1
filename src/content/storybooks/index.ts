import type { Storybook, StorybookCategory } from '@/content/types';
import { A1_STORYBOOKS } from './books-a1';
import { A2_STORYBOOKS } from './books-a2';

export const STORYBOOKS: readonly Storybook[] = [
  ...A1_STORYBOOKS,
  ...A2_STORYBOOKS,
];

export const STORYBOOK_CATEGORY_META: Readonly<
  Record<StorybookCategory, { labelEn: string; labelTr: string; emoji: string }>
> = {
  pets_poodles: {
    labelEn: 'Köpük & Pets',
    labelTr: 'Köpük ve Evcil Hayvanlar',
    emoji: '🐩',
  },
  adventure_mystery: {
    labelEn: 'Adventure & Mystery',
    labelTr: 'Macera ve Gizem',
    emoji: '🧭',
  },
  turkey_culture: {
    labelEn: 'Turkey & Culture',
    labelTr: 'Türkiye ve Kültür',
    emoji: '🇹🇷',
  },
  magic_imagination: {
    labelEn: 'Magic & Imagination',
    labelTr: 'Sihir ve Hayal Gücü',
    emoji: '✨',
  },
  nature_science: {
    labelEn: 'Nature & Science',
    labelTr: 'Doğa ve Bilim',
    emoji: '🌿',
  },
  friendship_school: {
    labelEn: 'Friendship & School',
    labelTr: 'Arkadaşlık ve Okul',
    emoji: '💛',
  },
};

export function getStorybookBySlug(slug: string): Storybook | undefined {
  return STORYBOOKS.find((book) => book.slug === slug);
}

export function getStorybookById(id: string): Storybook | undefined {
  return STORYBOOKS.find((book) => book.id === id);
}

export function getNextStorybook(currentSlug: string): Storybook | undefined {
  const idx = STORYBOOKS.findIndex((book) => book.slug === currentSlug);
  if (idx === -1) return undefined;
  return STORYBOOKS[(idx + 1) % STORYBOOKS.length];
}
