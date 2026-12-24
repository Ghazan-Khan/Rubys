'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDateTime } from '@/lib/format';
import type { CustomerMessage } from '@/types';

interface CustomerMessageFormProps {
  orderNumber?: string;
  customerEmail?: string | null;
  customerName?: string;
}

export default function CustomerMessageForm({
  orderNumber = '',
  customerEmail = '',
  customerName,
}: CustomerMessageFormProps) {
  const router = useRouter();
  const [toEmail, setToEmail] = useState(customerEmail || '');
  const [subject, setSubject] = useState(orderNumber ? `Update on order ${orderNumber}` : '');
  const [body, setBody] = useState('');
  const [messages, setMessages] = useState<CustomerMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!customerEmail) return;
    let active = true;
    fetch(`/api/admin/messages?email=${encodeURIComponent(customerEmail)}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.resolve({ messages: [] })))
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [customerEmail]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail, subject, body, orderNumber: orderNumber || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to send message.');
      setMessage(data.message || 'Message recorded.');
      setBody('');
      if (data.messageRecord) setMessages((current) => [data.messageRecord, ...current]);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-bold text-charcoal-900">Message customer</h2>
      {customerName && <p className="mt-1 text-[11px] text-charcoal-500">To {customerName}</p>}

      {message && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p>}
      {error && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}

      <form onSubmit={submit} className="mt-4 space-y-3">
        <label className="block">
          <span className="label-field">Customer email</span>
          <input
            type="email"
            required
            className="input-field mt-1"
            value={toEmail}
            onChange={(e) => setToEmail(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="label-field">Subject</span>
          <input
            required
            className="input-field mt-1"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={150}
          />
        </label>
        <label className="block">
          <span className="label-field">Message</span>
          <textarea
            required
            className="input-field mt-1 min-h-[96px]"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={4000}
          />
        </label>
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
          {busy ? 'Sending…' : 'Send message'}
        </button>
        <p className="text-[10px] leading-4 text-charcoal-400">
          Messages are sent to the customer&apos;s registered email. Delivery requires SMTP configuration.
        </p>
      </form>

      {messages.length > 0 && (
        <div className="mt-5 border-t border-gray-100 pt-4">
          <h3 className="text-xs font-bold text-charcoal-800">Previous messages</h3>
          <ul className="mt-2 space-y-2">
            {messages.map((item) => (
              <li key={item.id} className="rounded-lg bg-gray-50 p-2 text-[11px] text-charcoal-600">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-semibold text-charcoal-900">{item.subject}</span>
                  <span className={item.status === 'sent' ? 'text-emerald-700' : 'text-rose-700'}>
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-line">{item.body}</p>
                <p className="mt-0.5 text-charcoal-400">{formatDateTime(item.createdAt)}</p>
                {item.error && <p className="mt-0.5 text-rose-600">{item.error}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
