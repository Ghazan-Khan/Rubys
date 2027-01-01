import Link from 'next/link';
import type { Category } from '@/types';

/** Collections with the deepest real inventory, ordered by product count. */
export default function TrendingCollections({ collections }: { collections: Category[] }) {
  if (collections.length === 0) return null;

  return (
    <section className="bg-blush/25 py-14 sm:py-20" aria-labelledby="trending-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Most stocked right now</p>
            <h2 id="trending-heading" className="section-title mt-2">
              Trending collections
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              The collections our shoppers browse most, based on the products we actually stock.
            </p>
          </div>
          <Link href="/shop" className="btn-secondary hidden sm:inline-flex">
            Browse all
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={collection.path ?? `/${collection.slug}`}
              className="group flex items-center gap-4 rounded-3xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-ruby-300 hover:shadow-lift sm:p-5"
            >
              <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-blush/60">
                {collection.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={collection.imageUrl}
                    alt={`${collection.name} collection at Ruby's.pk`}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-2xl" aria-hidden="true">
                    {collection.emoji ?? '✦'}
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-editorial text-base font-semibold leading-tight text-ink group-hover:text-ruby-700 sm:text-lg">
                  {collection.name}
                </span>
                <span className="mt-1 block text-xs text-muted">{collection.productCount ?? 0} products</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
