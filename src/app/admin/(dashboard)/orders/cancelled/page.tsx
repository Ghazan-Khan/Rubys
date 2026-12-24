import type { Metadata } from 'next';
import Link from 'next/link';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge';
import Pagination from '@/components/ui/Pagination';
import { listAdminOrders } from '@/lib/admin';
import { formatDateTime, formatPKR } from '@/lib/format';

export const metadata: Metadata = { title: 'Cancelled Orders' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminCancelledOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q)?.trim() || '';
  const page = Math.max(1, Number.parseInt(first(params.page) || '1', 10) || 1);
  const result = listAdminOrders({ query: query || undefined, status: 'cancelled', page, pageSize: 20 });
  const plainParams: Record<string, string | undefined> = { q: query || undefined };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Operations</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Cancelled Orders</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          {result.total === 0
            ? 'No cancelled orders found.'
            : `${result.total} cancelled order${result.total === 1 ? '' : 's'}. Stock was restored for each one.`}
        </p>
      </div>

      <form action="/admin/orders/cancelled" className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-[1.6fr_auto]">
          <div className="relative">
            <label htmlFor="cancelled-order-search" className="sr-only">Search cancelled orders</label>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
            <input
              id="cancelled-order-search"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Order number, customer or phone…"
              className="input-field pl-9"
            />
          </div>
          <button type="submit" className="btn-primary px-5 py-2 text-sm">Search</button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {result.orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-4xl">📭</p>
            <h2 className="mt-3 text-sm font-bold text-charcoal-900">Nothing here</h2>
            <p className="mt-1 text-xs text-charcoal-500">Cancelled orders will appear here with their reasons.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-[10px] uppercase tracking-wider text-charcoal-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Reason</th>
                  <th className="px-3 py-3 font-semibold">Cancelled</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {result.orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${order.orderNumber}`}
                        className="font-semibold text-ruby-600 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-charcoal-800">{order.shippingFullName}</p>
                      <p className="text-[11px] text-charcoal-400">{order.shippingPhone}</p>
                    </td>
                    <td className="px-3 py-3"><OrderStatusBadge status={order.status} /></td>
                    <td className="max-w-xs px-3 py-3 text-xs text-charcoal-600">
                      <span className="line-clamp-2">{order.cancellationReason || '—'}</span>
                    </td>
                    <td className="px-3 py-3 text-[11px] text-charcoal-500">
                      {order.cancelledAt ? formatDateTime(order.cancelledAt) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-charcoal-900">
                      {formatPKR(order.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        basePath="/admin/orders/cancelled"
        page={result.page}
        totalPages={result.totalPages}
        searchParams={plainParams}
      />
    </div>
  );
}
