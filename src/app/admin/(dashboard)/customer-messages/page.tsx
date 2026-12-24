import type { Metadata } from 'next';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import CustomerMessageForm from '@/components/admin/CustomerMessageForm';
import { formatDateTime } from '@/lib/format';
import { listCustomerMessages } from '@/lib/messages';

export const metadata: Metadata = { title: 'Customer Messaging' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminCustomerMessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const email = first(params.email)?.trim() || '';
  const order = first(params.order)?.trim() || '';
  const messages = listCustomerMessages({ email: email || undefined, orderNumber: order || undefined, limit: 200 });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Customer care</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Customer Messaging</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Send direct emails to customers and review previous delivery attempts.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-5">
          <form action="/admin/customer-messages" className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="relative">
                <label htmlFor="message-email" className="sr-only">Filter by email</label>
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                <input
                  id="message-email"
                  name="email"
                  type="email"
                  defaultValue={email}
                  placeholder="Customer email"
                  className="input-field pl-9"
                />
              </div>
              <input
                name="order"
                defaultValue={order}
                placeholder="Order number (optional)"
                className="input-field"
              />
              <button type="submit" className="btn-primary px-5 py-2 text-sm">Filter</button>
            </div>
          </form>

          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            {messages.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-4xl">✉️</p>
                <h2 className="mt-3 text-sm font-bold text-charcoal-900">No messages yet</h2>
                <p className="mt-1 text-xs text-charcoal-500">Messages sent from the admin area will appear here.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {messages.map((message) => (
                  <article key={message.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-charcoal-900">{message.subject}</p>
                      <span
                        className={
                          message.status === 'sent'
                            ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700'
                            : 'rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700'
                        }
                      >
                        {message.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-charcoal-400">
                      To {message.toEmail} · {formatDateTime(message.createdAt)}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-xs leading-5 text-charcoal-600">{message.body}</p>
                    {message.error && <p className="mt-1 text-[11px] text-rose-600">{message.error}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <CustomerMessageForm
          customerEmail={email}
          orderNumber={order}
          customerName={email || undefined}
        />
      </div>
    </div>
  );
}
