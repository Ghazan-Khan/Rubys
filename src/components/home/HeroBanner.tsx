import Link from 'next/link';
import { ArrowRightIcon, ArrowPathIcon, CheckBadgeIcon, TruckIcon } from '@heroicons/react/24/outline';
import ProductArtwork from '@/components/product/ProductArtwork';
import type { Product } from '@/types';
import { discountPercent, effectivePrice, formatPKR } from '@/lib/format';

interface HeroBannerProps {
  products: Product[];
}

export default function HeroBanner({ products }: HeroBannerProps) {
  const main = products[0];
  const secondary = products.slice(1, 3);

  return (
    <section className="relative overflow-hidden border-b border-line bg-ivory">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blush/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-blush/50 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-16 lg:px-8 lg:py-20">
        <div className="animation-fade-up min-w-0">
          <p className="eyebrow">Women&apos;s lifestyle boutique · Peshawar, Pakistan</p>
          <h1 className="mt-4 max-w-xl font-editorial text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
            Discover Your Everyday <span className="italic text-rose">Elegance</span>
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-muted sm:text-base">
            Explore beautiful beauty, wellness, jewellery and lifestyle essentials curated for modern women.
            Nationwide delivery from Peshawar, with Cash on Delivery where available.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/shop" className="btn-primary">
              Shop Now
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="#collections" className="btn-secondary">
              Explore Collections
            </Link>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-xs font-medium text-ink/75">
            <li className="inline-flex items-center gap-2">
              <TruckIcon className="h-4 w-4 text-ruby-600" />
              Nationwide delivery
            </li>
            <li className="inline-flex items-center gap-2">
              <CheckBadgeIcon className="h-4 w-4 text-ruby-600" />
              Cash on Delivery where available
            </li>
            <li className="inline-flex items-center gap-2">
              <ArrowPathIcon className="h-4 w-4 text-ruby-600" />
              Returns per our published policy
            </li>
          </ul>
        </div>

        {main && (
          <div className="animation-fade-up relative mx-auto min-w-0 w-full max-w-md lg:max-w-none" style={{ animationDelay: '120ms' }}>
            <div className="relative rounded-[2rem] border border-line bg-white p-3 shadow-lift">
              <Link href={`/product/${main.slug}`} className="group block overflow-hidden rounded-[1.5rem]">
                <ProductArtwork
                  emoji={main.emoji}
                  name={main.name}
                  categoryName={main.categoryName}
                  imageUrl={main.imageUrl}
                  className="aspect-[4/3] w-full"
                  emojiClassName="text-8xl sm:text-9xl"
                  priority
                />
              </Link>
              <div className="flex items-center justify-between gap-4 px-2 pb-1 pt-4 sm:px-3">
                <div className="min-w-0">
                  <p className="eyebrow text-gold">{main.categoryName || 'Featured pick'}</p>
                  <Link
                    href={`/product/${main.slug}`}
                    className="mt-1 block truncate font-editorial text-lg font-semibold text-ink transition hover:text-ruby-700"
                  >
                    {main.name}
                  </Link>
                  <div className="mt-1 flex items-center gap-2 text-sm">
                    <span className="font-semibold text-ink">{formatPKR(effectivePrice(main.price, main.salePrice))}</span>
                    {main.salePrice && main.salePrice < main.price && (
                      <span className="text-xs text-muted line-through">{formatPKR(main.price)}</span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/product/${main.slug}`}
                  aria-label={`View ${main.name}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ruby-600 text-white transition hover:bg-ruby-700"
                >
                  <ArrowRightIcon className="h-5 w-5" />
                </Link>
              </div>

              {main.salePrice && main.salePrice < main.price && discountPercent(main.price, main.salePrice) != null && (
                <span className="absolute -right-2 -top-2 rotate-3 rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-white shadow-soft">
                  -{discountPercent(main.price, main.salePrice)}%
                </span>
              )}
            </div>

            {secondary.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {secondary.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    className="group flex items-center gap-3 rounded-2xl border border-line bg-white/80 p-3 transition hover:border-ruby-300 hover:bg-white"
                  >
                    <ProductArtwork
                      emoji={product.emoji}
                      name={product.name}
                      categoryName={product.categoryName}
                      imageUrl={product.imageUrl}
                      compact
                      className="h-14 w-14 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink group-hover:text-ruby-700">{product.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatPKR(effectivePrice(product.price, product.salePrice))}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
