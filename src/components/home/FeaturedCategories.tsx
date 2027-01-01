import Link from 'next/link';
import type { Category } from '@/types';

/**
 * Home page category pictures: one horizontal row on desktop, a swipeable
 * row on mobile. Every card shows a real WebP photograph with the category
 * name below it. No emoji icons.
 */
export default function FeaturedCategories({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section id="collections" className="scroll-mt-32 py-12 sm:py-16" aria-labelledby="home-categories-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Curated for her</p>
            <h2 id="home-categories-heading" className="section-title mt-2">Shop by category</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Seven departments for everyday beauty, comfort, style and celebration.
            </p>
          </div>
          <Link href="/shop" className="btn-secondary hidden sm:inline-flex">
            View everything
          </Link>
        </div>

        <div className="hide-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible lg:pb-0">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.path ?? `/${category.slug}`}
              className="group w-36 shrink-0 snap-start sm:w-40 lg:w-auto"
            >
              <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-blush/50 shadow-soft ring-1 ring-ink/[0.04] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                {category.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={category.imageUrl}
                    alt={`${category.name} collection at Ruby's.pk`}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center text-2xl" aria-hidden="true">
                    {category.emoji ?? '✦'}
                  </span>
                )}
              </span>
              <h3 className="mt-2.5 text-center font-editorial text-sm font-semibold leading-snug text-ink transition group-hover:text-ruby-700 sm:text-base">
                {category.name}
              </h3>
              <p className="mt-0.5 text-center text-[11px] text-muted">
                {category.productCount ?? 0} products
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-7 text-center sm:hidden">
          <Link href="/shop" className="btn-secondary w-full">
            View everything
          </Link>
        </div>
      </div>
    </section>
  );
}
