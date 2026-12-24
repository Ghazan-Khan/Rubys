import type { Metadata } from 'next';
import Link from 'next/link';
import OrderStatusBadge from '@/components/orders/OrderStatusBadge';
import { listAdminOrders } from '@/lib/admin';
import { formatDateTime, formatPKR } from '@/lib/format';
import type { OrderStatus } from '@/types';

export const metadata: Metadata = { title: 'Order Fulfillment' };

const OPEN_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'dispatched',
  'out_for_delivery',
];

export default async function AdminFulfillmentPage() {
  const results = await Promise.all(
    OPEN_STATUSES.map((status) => listAdminOrders({ status, page: 1, pageSize: 100 }))
  );
  const orders = results
    .flatMap((result) => result.orders)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Operations</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Order Fulfillment</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          {orders.length === 0
            ? 'There are no open orders to process.'
            : `${orders.length} open order${orders.length === 1 ? '' : 's'} awaiting fulfillment.`}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-4xl">✅</p>
            <h2 className="mt-3 text-sm font-bold text-charcoal-900">All caught up</h2>
            <p className="mt-1 text-xs text-charcoal-500">New orders will appear here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-[10px] uppercase tracking-wider text-charcoal-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Courier / tracking</th>
                  <th className="px-3 py-3 font-semibold">Placed</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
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
                    <td className="px-3 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs text-charcoal-700">{order.courierName || '—'}</p>
                      <p className="text-[10px] text-charcoal-400">{order.trackingNumber || 'No tracking yet'}</p>
                    </td>
                    <td className="px-3 py-3 text-[11px] text-charcoal-500">{formatDateTime(order.createdAt)}</td>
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
    </div>
  );
}
