'use client';

import { useEffect } from 'react';
import { ANALYTICS_CURRENCY, trackEvent } from '@/lib/analytics';

export interface PurchaseItem {
  itemId: string;
  itemName: string;
  quantity: number;
  price: number;
}

interface PurchaseTrackerProps {
  transactionId: string;
  value: number;
  shipping: number;
  tax: number;
  coupon?: string | null;
  paymentMethod: string;
  items: PurchaseItem[];
}

const STORAGE_PREFIX = 'rubys_purchase_tracked_v1:';

/**
 * Sends one GA4 purchase event per order number. The order number is saved in
 * local storage after a successful send, so reloads and repeat visits to the
 * confirmation page never create duplicate purchase events.
 */
export default function PurchaseTracker({
  transactionId,
  value,
  shipping,
  tax,
  coupon,
  paymentMethod,
  items,
}: PurchaseTrackerProps) {
  useEffect(() => {
    if (!transactionId) return;
    const storageKey = `${STORAGE_PREFIX}${transactionId}`;
    try {
      if (window.localStorage.getItem(storageKey)) return;
    } catch {
      // If storage is blocked, send once per page view. Reloads are rare here.
    }

    const sent = trackEvent('purchase', {
      transaction_id: transactionId,
      currency: ANALYTICS_CURRENCY,
      value,
      shipping,
      tax,
      coupon: coupon ?? undefined,
      payment_type: paymentMethod,
      items: items.map((item) => ({
        item_id: item.itemId,
        item_name: item.itemName,
        price: item.price,
        quantity: item.quantity,
      })),
    });

    if (sent) {
      try {
        window.localStorage.setItem(storageKey, new Date().toISOString());
      } catch {
        // Ignore storage errors.
      }
    }
  }, [transactionId, value, shipping, tax, coupon, paymentMethod, items]);

  return null;
}
