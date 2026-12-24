'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ORDER_STATUS_FLOW, ORDER_STATUS_META } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import type { Order, OrderStatus } from '@/types';

interface StatusEntry {
  id: string;
  status: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: string;
}

interface OrderManagementFormProps {
  order: Order;
  history?: StatusEntry[];
}

const PAYMENT_OPTIONS: Array<Order['paymentStatus']> = ['pending', 'paid', 'failed', 'refunded'];

export default function OrderManagementForm({ order, history = [] }: OrderManagementFormProps) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<Order['paymentStatus']>(order.paymentStatus);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '');
  const [courierName, setCourierName] = useState(order.courierName || '');
  const [internalNotes, setInternalNotes] = useState(order.internalNotes || '');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const terminal = ['cancelled', 'returned', 'refunded'].includes(order.status);
  const currentIndex = ORDER_STATUS_FLOW.indexOf(order.status);
  const availableStatuses = ORDER_STATUS_FLOW.filter((_, index) => index >= currentIndex);

  async function submitUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.orderNumber)}/fulfillment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          paymentStatus,
          trackingNumber,
          courierName,
          internalNotes,
          note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update order.');
      setMessage(data.message || 'Order updated.');
      setNote('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order.');
    } finally {
      setBusy(false);
    }
  }

  async function submitCancellation() {
    if (busy) return;
    if (!window.confirm('Cancel this order? Stock will be restored and the customer notified.')) return;
    if (reason.trim().length < 3) {
      setError('Please enter a cancellation reason.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.orderNumber)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to cancel order.');
      setMessage('Order cancelled and stock restored.');
      setReason('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel order.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-bold text-charcoal-900">Fulfillment management</h2>
      <p className="mt-1 text-[11px] text-charcoal-500">
        Status, courier details and internal notes. Status can only move forward.
      </p>

      {message && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p>}
      {error && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}

      {!terminal ? (
        <form onSubmit={submitUpdate} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label-field">Order status</span>
              <select className="input-field mt-1" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
                {availableStatuses.map((value) => (
                  <option key={value} value={value}>{ORDER_STATUS_META[value].label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label-field">Payment status</span>
              <select
                className="input-field mt-1"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as Order['paymentStatus'])}
              >
                {PAYMENT_OPTIONS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label-field">Courier</span>
              <input
                className="input-field mt-1"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="e.g. TCS, Leopards"
                maxLength={80}
              />
            </label>
            <label className="block">
              <span className="label-field">Tracking number</span>
              <input
                className="input-field mt-1"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Courier tracking ID"
                maxLength={80}
              />
            </label>
          </div>
          <label className="block">
            <span className="label-field">Internal notes (staff only)</span>
            <textarea
              className="input-field mt-1 min-h-[72px]"
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              maxLength={2000}
            />
          </label>
          <label className="block">
            <span className="label-field">Status note (sent to customer)</span>
            <textarea
              className="input-field mt-1 min-h-[56px]"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note included in the customer update email"
              maxLength={1000}
            />
          </label>
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? 'Saving…' : 'Save fulfillment details'}
          </button>
        </form>
      ) : (
        <p className="mt-3 rounded-lg bg-gray-50 p-3 text-xs text-charcoal-600">
          This order is closed and cannot enter the fulfillment flow.
        </p>
      )}

      {!terminal && (
        <div className="mt-4 border-t border-gray-100 pt-4">
          <label className="block">
            <span className="label-field">Cancellation reason</span>
            <textarea
              className="input-field mt-1 min-h-[56px]"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Required to cancel this order"
              maxLength={500}
            />
          </label>
          <button
            type="button"
            onClick={submitCancellation}
            disabled={busy}
            className="mt-2 w-full rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
          >
            Cancel order &amp; restore stock
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-5 border-t border-gray-100 pt-4">
          <h3 className="text-xs font-bold text-charcoal-800">Status history</h3>
          <ul className="mt-2 space-y-2">
            {history.map((entry) => (
              <li key={entry.id} className="rounded-lg bg-gray-50 p-2 text-[11px] text-charcoal-600">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-charcoal-900">{ORDER_STATUS_META[entry.status]?.label || entry.status}</span>
                  <span>{formatDateTime(entry.createdAt)}</span>
                </div>
                {entry.note && <p className="mt-1 whitespace-pre-line">{entry.note}</p>}
                {entry.changedBy && <p className="mt-0.5 text-charcoal-400">By {entry.changedBy}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
