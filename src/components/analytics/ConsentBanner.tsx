'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ANALYTICS_CONSENT_EVENT,
  type ConsentValue,
  getAnalyticsConsent,
  isAnalyticsConfigured,
  setAnalyticsConsent,
} from '@/lib/analytics';

/**
 * Small consent bar for optional analytics. It only appears when analytics IDs
 * are configured and the visitor has not made a choice yet. Declining keeps
 * the store fully usable and loads no analytics scripts.
 */
export default function ConsentBanner() {
  const [consent, setConsent] = useState<ConsentValue | null>(null);
  const [mounted, setMounted] = useState(false);
  const configured = isAnalyticsConfigured();

  useEffect(() => {
    setMounted(true);
    const sync = () => setConsent(getAnalyticsConsent());
    sync();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, sync);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, sync);
  }, []);

  if (!configured || !mounted || consent !== null) return null;

  return (
    <section
      aria-label="Analytics consent"
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-2xl rounded-2xl border border-line bg-white p-4 shadow-lift sm:inset-x-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-charcoal-600">
          We use optional analytics to understand which pages are useful. Analytics loads only if you
          accept. The store works the same if you decline. Read our{' '}
          <Link href="/cookie-policy" className="font-semibold text-ruby-700 underline">
            cookie policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setAnalyticsConsent('denied')}
            className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink hover:bg-ivory"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => setAnalyticsConsent('granted')}
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-charcoal-800"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </section>
  );
}
