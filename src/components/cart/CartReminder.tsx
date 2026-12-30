'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useCart } from '@/context/CartContext';

const SESSION_KEY = 'rubys_cart_reminder_shown';
const HIDDEN_PREFIXES = ['/admin', '/cart', '/checkout', '/order-confirmation'];

/**
 * Gentle on-site cart reminder. When a visitor returns to the store with items
 * saved on their device, one small card points back to the cart. It never
 * blocks checkout or repeats in the same browser session.
 */
export default function CartReminder() {
  const pathname = usePathname();
  const { ready, itemCount, items } = useCart();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ready || itemCount === 0) {
      setVisible(false);
      return;
    }
    if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      setVisible(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Without session storage, show the reminder on this page only.
    }
    setVisible(true);
  }, [ready, itemCount, pathname]);

  if (!visible) return null;

  const firstItem = items[0]?.name;

  return (
    <aside
      aria-label="Cart reminder"
      className="fixed bottom-24 left-4 z-40 w-[calc(100%-2rem)] max-w-xs rounded-2xl border border-line bg-white p-4 shadow-lift sm:bottom-6 sm:left-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Still in your cart</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            {itemCount} item{itemCount === 1 ? '' : 's'} saved on this device
            {firstItem ? `, including ${firstItem}` : ''}. Your cart is ready when you are.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss cart reminder"
          className="rounded-full p-1 text-muted hover:bg-ivory hover:text-ink"
        >
          <XMarkIcon className="h-4 w-4" />
        </button>
      </div>
      <Link
        href="/cart"
        onClick={() => setVisible(false)}
        className="mt-3 inline-flex rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-charcoal-800"
      >
        View cart
      </Link>
    </aside>
  );
}
