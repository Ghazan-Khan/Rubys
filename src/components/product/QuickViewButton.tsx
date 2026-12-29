'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { EyeIcon, XMarkIcon } from '@heroicons/react/24/outline';
import ProductArtwork from '@/components/product/ProductArtwork';
import AddToCartButton from '@/components/product/AddToCartButton';
import WishlistButton from '@/components/product/WishlistButton';
import type { Product } from '@/types';
import { discountPercent, effectivePrice, formatPKR } from '@/lib/format';
import { parseProductAttributes } from '@/lib/attributes';

export default function QuickViewButton({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const price = effectivePrice(product.price, product.salePrice);
  const percent = discountPercent(product.price, product.salePrice);
  const attributes = Object.entries(parseProductAttributes(product.description))
    .filter(([key]) =>
      ['Material', 'Fabric', 'Color', 'Available Sizes', 'Size', 'Product Type', 'Power Source', 'Base Metal'].includes(key)
    )
    .slice(0, 4);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Quick view ${product.name}`}
        title="Quick view"
        className={
          className ??
          'inline-flex items-center justify-center rounded-full bg-white/90 p-2 text-charcoal-600 shadow-sm backdrop-blur transition hover:bg-white hover:text-ruby-600'
        }
      >
        <EyeIcon className="h-5 w-5" />
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} className="relative z-[70]">
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-charcoal-600 shadow-sm hover:text-ruby-600"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="relative bg-gray-50">
                <ProductArtwork
                  emoji={product.emoji}
                  name={product.name}
                  categoryName={product.categoryName}
                  imageUrl={product.imageUrl}
                  className="aspect-square w-full object-cover"
                />
                {percent != null && (
                  <span className="absolute left-3 top-3 rounded-full bg-ruby-900/90 px-2.5 py-1 text-[10px] font-bold text-white">
                    -{percent}%
                  </span>
                )}
              </div>
              <div className="flex flex-col p-6">
                <DialogTitle className="text-xl font-bold leading-snug text-charcoal-900">
                  {product.name}
                </DialogTitle>
                {product.categoryName && (
                  <Link
                    href={product.categoryHref || (product.categorySlug ? `/${product.categorySlug}` : '/shop')}
                    onClick={() => setOpen(false)}
                    className="mt-2 text-xs font-semibold uppercase tracking-wider text-ruby-600 hover:underline"
                  >
                    {product.categoryName}
                  </Link>
                )}
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-charcoal-900">{formatPKR(price)}</span>
                  {product.salePrice && (
                    <span className="text-sm text-charcoal-400 line-through">{formatPKR(product.price)}</span>
                  )}
                </div>
                <p className="mt-2 text-xs text-charcoal-500">
                  {product.stockQuantity > 0 ? 'In stock' : 'Currently out of stock'}
                </p>
                {product.shortDescription && (
                  <p className="mt-4 text-sm leading-6 text-charcoal-600">{product.shortDescription}</p>
                )}
                {attributes.length > 0 && (
                  <dl className="mt-4 space-y-1.5 border-t border-gray-100 pt-4 text-xs">
                    {attributes.map(([key, value]) => (
                      <div key={key} className="flex gap-2">
                        <dt className="font-semibold text-charcoal-700">{key}:</dt>
                        <dd className="text-charcoal-500">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="mt-auto flex flex-col gap-2 pt-6">
                  <AddToCartButton product={product} className="w-full" />
                  <div className="flex gap-2">
                    <WishlistButton product={product} showLabel className="flex-1" />
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={() => setOpen(false)}
                      className="btn-secondary flex-1 text-center text-sm"
                    >
                      Full details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
