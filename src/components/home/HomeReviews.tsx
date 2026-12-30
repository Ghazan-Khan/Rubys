import Link from 'next/link';
import { StarIcon } from '@heroicons/react/24/solid';
import type { RecentReview } from '@/lib/products';
import { formatDate } from '@/lib/format';

export default function HomeReviews({ reviews }: { reviews: RecentReview[] }) {
  if (reviews.length === 0) return null;

  return (
    <section className="py-14 sm:py-20" aria-labelledby="reviews-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From verified reviews</p>
            <h2 id="reviews-heading" className="section-title mt-2">
              What customers say
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Approved reviews left by signed-in customers on the products they bought.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {reviews.map((review) => (
            <figure key={review.id} className="flex flex-col rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="flex items-center gap-0.5" role="img" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <StarIcon
                    key={index}
                    className={`h-4 w-4 ${index < review.rating ? 'text-gold-light' : 'text-line'}`}
                  />
                ))}
              </div>
              {review.title && (
                <p className="mt-4 font-editorial text-lg font-semibold leading-snug text-ink">{review.title}</p>
              )}
              {review.comment && (
                <blockquote className="mt-2 flex-1 text-sm leading-6 text-muted">“{review.comment}”</blockquote>
              )}
              <figcaption className="mt-5 border-t border-line pt-4 text-xs text-muted">
                <span className="font-semibold text-ink">{review.authorName}</span> · {formatDate(review.createdAt)}
                <Link
                  href={`/product/${review.productSlug}`}
                  className="mt-1 block truncate text-ruby-700 hover:underline"
                >
                  {review.productName}
                </Link>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
