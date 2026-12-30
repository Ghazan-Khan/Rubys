'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useCart } from '@/context/CartContext';
import ProductArtwork from '@/components/product/ProductArtwork';
import type { Product } from '@/types';
import { effectivePrice, formatPKR } from '@/lib/format';

/** Shown only when real order history shows these products bought with the current one. */
export default function FrequentlyBoughtTogether({
  current,
  products,
}: {
  current: Product;
  products: Product[];
}) {
  const { addItem } = useCart();
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries([current.id, ...products.map((product) => product.id)].map((id) => [id, true]))
  );
  const [added, setAdded] = useState(false);

  const all = [current, ...products];
  const chosen = all.filter((product) => selected[product.id] && product.stockQuantity > 0);
  const total = chosen.reduce((sum, product) => sum + effectivePrice(product.price, product.salePrice), 0);

  function toggle(id: string) {
    setSelected((currentSelection) => ({ ...currentSelection, [id]: !currentSelection[id] }));
  }

  function handleAdd() {
    const toAdd = chosen.filter((product) => product.id !== current.id);
    if (toAdd.length === 0) return;
    for (const product of toAdd) addItem(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <section className="mt-14 border-t border-line pt-10" aria-labelledby="fbt-heading">
      <p className="eyebrow">Based on real orders</p>
      <h2 id="fbt-heading" className="section-title mt-1 text-2xl">
        Frequently bought together
      </h2>
      <div className="mt-6 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {all.map((product, index) => {
            const isCurrent = index === 0;
            const outOfStock = product.stockQuantity <= 0;
            return (
              <div key={product.id} className="flex items-center gap-3 sm:gap-4">
                {index > 0 && <span className="text-xl font-light text-muted">+</span>}
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(selected[product.id])}
                      disabled={isCurrent || outOfStock}
                      onChange={() => toggle(product.id)}
                      aria-label={`Include ${product.name}`}
                      className="h-4 w-4 rounded border-line text-ruby-600 focus:ring-ruby-500"
                    />
                  </label>
                  <Link href={`/product/${product.slug}`} className="flex items-center gap-3">
                    <ProductArtwork
                      emoji={product.emoji}
                      name={product.name}
                      categoryName={product.categoryName}
                      imageUrl={product.imageUrl}
                      compact
                      className="h-16 w-16 shrink-0 rounded-xl"
                    />
                    <span className="max-w-[150px]">
                      <span className="line-clamp-2 text-xs font-semibold text-ink">{product.name}</span>
                      <span className="mt-1 block text-xs text-muted">
                        {outOfStock ? 'Out of stock' : formatPKR(effectivePrice(product.price, product.salePrice))}
                      </span>
                      {isCurrent && <span className="mt-0.5 block text-[10px] text-ruby-700">This item</span>}
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">
            Total for {chosen.length} item{chosen.length === 1 ? '' : 's'}:{' '}
            <span className="font-semibold text-ink">{formatPKR(total)}</span>
          </p>
          <button
            type="button"
            onClick={handleAdd}
            disabled={chosen.filter((product) => product.id !== current.id).length === 0}
            className="btn-primary py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {added ? (
              <>
                <CheckIcon className="h-4 w-4" /> Added to cart
              </>
            ) : (
              <>
                <ShoppingBagIcon className="h-4 w-4" /> Add selected to cart
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
