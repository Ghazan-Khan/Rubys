'use client';

import { useState } from 'react';
import Link from 'next/link';
import { KeyIcon } from '@heroicons/react/24/outline';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { success?: boolean; message?: string };
      if (!response.ok || !data.success) {
        setError(data.message || 'Could not send a reset link right now.');
        setLoading(false);
        return;
      }
      setSuccess(data.message || 'Check your email for the reset link.');
      setEmail('');
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} data-clarity-mask="true" className="space-y-4">
      <p className="text-sm leading-6 text-muted">
        Enter the email address linked to your Ruby&apos;s.pk account. We will email you a link to choose a new
        password. The link works once and expires in 60 minutes.
      </p>
      <div>
        <label htmlFor="forgot-email" className="label-field">Email address</label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input-field"
          placeholder="you@example.com"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800" role="status">
          {success}
        </p>
      )}

      <button type="submit" disabled={loading} className="btn-primary w-full py-3">
        <KeyIcon className="h-4 w-4" />
        {loading ? 'Sending link…' : 'Send reset link'}
      </button>

      <p className="text-center text-xs text-charcoal-500">
        Remembered your password?{' '}
        <Link href="/account/login" className="font-semibold text-ruby-600 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
