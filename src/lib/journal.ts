export interface JournalCategory {
  name: string;
  slug: string;
  emoji: string;
  description: string;
}

/** Editorial sections of the Ruby's.pk journal. Names match blog_posts.category. */
export const JOURNAL_CATEGORIES: JournalCategory[] = [
  {
    name: 'Beauty Guides',
    slug: 'beauty-guides',
    emoji: '🧴',
    description: 'Skincare routines, makeup picks and personal care advice for Pakistani weather and real budgets.',
  },
  {
    name: 'Jewellery Guides',
    slug: 'jewellery-guides',
    emoji: '💍',
    description: 'How to choose, wear, clean and store everyday and occasion jewellery.',
  },
  {
    name: 'Hair Care Guides',
    slug: 'hair-care-guides',
    emoji: '🎀',
    description: 'Gentle hair habits, silk and satin accessories, and how to choose styling tools.',
  },
  {
    name: 'Wellness Guides',
    slug: 'wellness-guides',
    emoji: '🕯️',
    description: 'Practical comfort, rest and everyday movement ideas for home and work.',
  },
  {
    name: 'Shopping Guides',
    slug: 'shopping-guides',
    emoji: '🛍️',
    description: 'Accessories, travel essentials and smart ways to shop online in Pakistan.',
  },
  {
    name: 'Gift Guides',
    slug: 'gift-guides',
    emoji: '🎁',
    description: 'Thoughtful gift ideas for Eid, weddings, birthdays and thank-you moments.',
  },
];

export const JOURNAL_CATEGORY_NAMES = JOURNAL_CATEGORIES.map((category) => category.name);

/** Returns the canonical category name when the input matches a known section. */
export function findJournalCategory(value: string | null | undefined): JournalCategory | null {
  if (!value) return null;
  const needle = value.trim().toLowerCase();
  return (
    JOURNAL_CATEGORIES.find(
      (category) => category.slug === needle || category.name.toLowerCase() === needle
    ) ?? null
  );
}

export function journalCategoryHref(categoryName: string): string {
  return `/blog?category=${encodeURIComponent(categoryName)}`;
}

/** Rough reading time from the article word count. */
export function readingMinutes(content: string): number {
  return Math.max(2, Math.round(content.trim().split(/\s+/).length / 200));
}
