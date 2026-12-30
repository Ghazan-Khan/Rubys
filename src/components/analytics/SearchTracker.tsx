'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics';

interface SearchTrackerProps {
  term: string;
  results: number;
}

/** Sends a GA4 search event when a shop search results page opens. */
export default function SearchTracker({ term, results }: SearchTrackerProps) {
  useEffect(() => {
    const query = term.trim();
    if (!query) return;
    trackEvent('search', { search_term: query, results });
  }, [term, results]);

  return null;
}
