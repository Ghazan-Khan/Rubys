import Link from 'next/link';
import ProductArtwork from '@/components/product/ProductArtwork';
import RatingStars from '@/components/product/RatingStars';
import AddToCartButton from '@/components/product/AddToCartButton';
import WishlistButton from '@/components/product/WishlistButton';
import QuickViewButton from '@/components/product/QuickViewButton';
import type { Product } from '@/types';
import { cn, discountPercent, effectivePrice, formatPKR } from '@/lib/format';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export default function ProductCard({ product, className }: ProductCardProps) {
  const price = effectivePrice(product.price, product.salePrice);
  const percent = discountPercent(product.price, product.salePrice);
  const categoryHref = product.categoryHref || (product.categorySlug ? `/${product.categorySlug}` : '/shop');
  const created = new Date(product.createdAt);
  const isNew =
    Number.isFinite(created.getTime()) && Date.now() - created.getTime() < 14 * 24 * 60 * 60 * 1000;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-ruby-300 hover:shadow-lift',
        className
      )}
    >
      <div className="relative overflow-hidden bg-[#FFF9F5]">
        <Link href={`/product/${product.slug}`} aria-label={product.name} className="block overflow-hidden">
          <ProductArtwork
            emoji={product.emoji}
            name={product.name}
            categoryName={product.categoryName}
            imageUrl={product.imageUrl}
            className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.badge && (
            <span className="rounded-full bg-ruby-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
              {product.badge}
            </span>
          )}
          {isNew && !product.badge && (
            <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
              New
            </span>
          )}
          {percent != null && (
            <span className="w-fit rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-ruby-800 shadow-sm ring-1 ring-line">
              -{percent}%
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <WishlistButton product={product} />
          <QuickViewButton product={product} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <Link
          href={categoryHref}
          className="inline-flex min-h-6 w-fit items-center text-[10px] font-bold uppercase tracking-[0.16em] text-ruby-700 hover:text-ruby-800"
        >
          {product.categoryName ?? "Ruby's Select"}
        </Link>
        <Link href={`/product/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-ink transition-colors group-hover:text-ruby-700">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 min-h-[1rem]">
          {product.reviewCount > 0 && (
            <RatingStars rating={product.rating} count={product.reviewCount} showValue />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-base font-semibold text-ink">{formatPKR(price)}</span>
          {product.salePrice && product.salePrice < product.price && (
            <span className="text-xs text-muted line-through">{formatPKR(product.price)}</span>
          )}
        </div>

        <div className="mt-3 flex-1" />
        {product.stockQuantity > 0 && product.stockQuantity <= 5 && (
          <p className="mb-2 text-[11px] font-medium text-amber-700">Only {product.stockQuantity} left</p>
        )}
        <AddToCartButton product={product} compact className="w-full" />
      </div>
    </article>
  );
}
