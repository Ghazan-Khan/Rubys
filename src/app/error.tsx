'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log only the generic message and digest. Never log customer data.
    console.error('Page error', error.digest ?? '');
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8" role="alert">
      <p className="text-5xl" aria-hidden="true">
        🛠️
      </p>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.22em] text-ruby-700">
        Something went wrong
      </p>
      <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        We could not load this page
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
        Please try again in a moment. Your cart is safe. If the problem continues, contact our team and we will help you right away.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Back to home
        </Link>
        <Link href="/contact-us" className="btn-secondary">
          Contact us
        </Link>
      </div>
    </div>
  );
}
