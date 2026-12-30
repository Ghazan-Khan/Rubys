'use client';

import { useEffect } from 'react';
import { ANALYTICS_CURRENCY, trackEvent } from '@/lib/analytics';

interface ProductViewTrackerProps {
  productId: string;
  name: string;
  category?: string | null;
  price: number;
}

/** Sends a GA4 view_item event once when the product page opens. */
export default function ProductViewTracker({
  productId,
  name,
  category,
  price,
}: ProductViewTrackerProps) {
  useEffect(() => {
    trackEvent('view_item', {
      currency: ANALYTICS_CURRENCY,
      value: price,
      items: [
        {
          item_id: productId,
          item_name: name,
          item_category: category ?? undefined,
          price,
          quantity: 1,
        },
      ],
    });
  }, [productId, name, category, price]);

  return null;
}
