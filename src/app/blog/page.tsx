import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import { getBlogPosts } from '@/lib/products';
import { formatDate, truncate } from '@/lib/format';
import {
  JOURNAL_CATEGORIES,
  findJournalCategory,
  journalCategoryHref,
  readingMinutes,
} from '@/lib/journal';

type SearchParams = Promise<{ category?: string | string[] }>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const raw = firstValue((await searchParams).category);
  const category = findJournalCategory(raw);
  if (category) {
    return {
      title: `${category.name} – Ruby's Journal`,
      description: category.description,
      alternates: { canonical: '/blog' },
      // Filtered views stay out of the index so /blog remains the canonical hub.
      robots: { index: false, follow: true },
    };
  }
  return {
    title: 'Buying Guides & Shopping Journal',
    description:
      "Practical buying guides from Ruby's.pk on beauty, jewellery, hair care, wellness, everyday shopping and gifts for life in Pakistan.",
    alternates: { canonical: '/blog' },
    openGraph: {
      type: 'website',
      title: "Buying Guides & Shopping Journal | Ruby's.pk",
      description:
        "Practical buying guides on beauty, jewellery, hair care, wellness, shopping and gifts for everyday life in Pakistan.",
      url: '/blog',
      siteName: "Ruby's.pk",
    },
  };
}

export default async function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = firstValue((await searchParams).category);
  const activeCategory = findJournalCategory(raw);
  const allPosts = getBlogPosts(100);
  const posts = activeCategory
    ? allPosts.filter((post) => post.category === activeCategory.name)
    : allPosts;

  const countFor = (name: string) => allPosts.filter((post) => post.category === name).length;

  return (
    <>
      <PageHero
        eyebrow="The Ruby's journal"
        title="Shopping guides & practical reads"
        description="Original guides for choosing well — written for real homes, real budgets and everyday life in Pakistan."
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={
            activeCategory
              ? [{ label: 'Journal', href: '/blog' }, { label: activeCategory.name }]
              : [{ label: 'Journal' }]
          }
        />

        <section aria-labelledby="journal-categories" className="mb-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="journal-categories" className="text-sm font-bold uppercase tracking-[0.16em] text-charcoal-500">
              Browse by category
            </h2>
            {activeCategory && (
              <Link href="/blog" className="text-xs font-semibold text-ruby-700 hover:underline">
                View all guides
              </Link>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/blog"
              aria-current={!activeCategory ? 'page' : undefined}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                !activeCategory
                  ? 'border-ruby-600 bg-ruby-600 text-white'
                  : 'border-line bg-white text-ink hover:border-ruby-300 hover:text-ruby-700'
              }`}
            >
              All guides ({allPosts.length})
            </Link>
            {JOURNAL_CATEGORIES.map((category) => {
              const active = activeCategory?.name === category.name;
              return (
                <Link
                  key={category.name}
                  href={journalCategoryHref(category.name)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-ruby-600 bg-ruby-600 text-white'
                      : 'border-line bg-white text-ink hover:border-ruby-300 hover:text-ruby-700'
                  }`}
                >
                  <span aria-hidden="true">{category.emoji}</span>
                  {category.name} ({countFor(category.name)})
                </Link>
              );
            })}
          </div>

          {activeCategory && (
            <div className="mt-5 rounded-2xl border border-line bg-white p-5">
              <h2 className="font-editorial text-xl font-semibold text-ink">
                {activeCategory.emoji} {activeCategory.name}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-muted">{activeCategory.description}</p>
            </div>
          )}
        </section>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
            <p className="text-4xl" aria-hidden="true">📝</p>
            <h2 className="mt-3 text-lg font-bold text-ink">Guides coming soon</h2>
            <p className="mt-1 text-sm text-muted">
              We are preparing helpful articles for this section. In the meantime, browse the collection.
            </p>
            <Link href="/blog" className="btn-secondary mt-5 text-sm">
              View all guides
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-blush/50">
                  {post.featuredImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.featuredImage}
                      alt={`${post.title} — Ruby's.pk buying guide`}
                      width={1200}
                      height={675}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-ivory via-blush/50 to-blush text-5xl" aria-hidden="true">
                      {post.emoji || '📝'}
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-ruby-700">
                    <span>{post.category || 'Buying guide'}</span>
                    <span className="text-gray-300" aria-hidden="true">•</span>
                    <span className="font-medium normal-case tracking-normal text-muted">
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="text-gray-300" aria-hidden="true">•</span>
                    <span className="font-medium normal-case tracking-normal text-muted">
                      {readingMinutes(post.content)} min read
                    </span>
                  </div>
                  <h2 className="mt-2 font-editorial text-lg font-semibold leading-6 text-ink group-hover:text-ruby-700">
                    {post.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                    {truncate(post.excerpt || post.content, 130)}
                  </p>
                  <p className="mt-4 text-[11px] font-semibold text-ruby-700">Read the guide →</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-10 rounded-3xl bg-ink p-7 text-center text-white">
          <h2 className="font-editorial text-2xl font-semibold">Shop with confidence</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ivory/75">
            Every product on Ruby&apos;s.pk is quality checked before dispatch, with Cash on Delivery available where supported across Pakistan.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ivory">
              Browse the collection
            </Link>
            <Link href="/contact-us" className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
              Ask our team
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
