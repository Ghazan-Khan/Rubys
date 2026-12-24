'use client';

import Link from 'next/link';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <p className="text-6xl">🛠️</p>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.22em] text-ruby-600">
        Something went wrong
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 sm:text-4xl">
        We could not load this page
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-charcoal-500">
        Please try again in a moment. If the problem continues, contact our team and we will help you right away.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Back to home
        </Link>
      </div>
    </div>
  );
}
