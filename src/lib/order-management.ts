import { randomUUID } from 'node:crypto';
import { all, run, transaction } from '@/lib/db';
import { ORDER_STATUS_FLOW } from '@/lib/constants';
import { createOrder, getOrderByNumber, OrderError } from '@/lib/orders';
import { logAdminAction } from '@/lib/admin-auth';
import type { Order, OrderStatus, User } from '@/types';

type Row = Record<string, unknown>;

const PAYMENT_STATUSES: Array<Order['paymentStatus']> = ['pending', 'paid', 'failed', 'refunded'];
const ALL_STATUSES: OrderStatus[] = [
  ...ORDER_STATUS_FLOW,
  'cancelled',
  'returned',
  'refunded',
];
const TERMINAL_STATUSES = new Set<OrderStatus>(['cancelled', 'returned', 'refunded']);

export interface FulfillmentInput {
  status?: OrderStatus;
  paymentStatus?: Order['paymentStatus'];
  trackingNumber?: string | null;
  courierName?: string | null;
  internalNotes?: string | null;
  note?: string | null;
}

function clean(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/**
 * Update fulfillment details for a non-terminal order. Status may only move
 * forward through ORDER_STATUS_FLOW; cancellation uses cancelOrder() so stock
 * is restored exactly once.
 */
export function updateOrderFulfillment(
  orderNumber: string,
  input: FulfillmentInput,
  admin: User,
  ip: string
): Order {
  const current = getOrderByNumber(orderNumber);
  if (!current) throw new OrderError('Order not found.', 404);
  if (TERMINAL_STATUSES.has(current.status)) {
    throw new OrderError('This order is closed and cannot be updated.', 409);
  }

  let nextStatus: OrderStatus = current.status;
  if (input.status !== undefined) {
    if (!ALL_STATUSES.includes(input.status)) {
      throw new OrderError('Invalid order status.', 400);
    }
    if (TERMINAL_STATUSES.has(input.status)) {
      throw new OrderError('Use the cancellation action for terminal statuses.', 400);
    }
    const currentIndex = ORDER_STATUS_FLOW.indexOf(current.status);
    const nextIndex = ORDER_STATUS_FLOW.indexOf(input.status);
    if (currentIndex < 0 || nextIndex < 0 || nextIndex < currentIndex) {
      throw new OrderError('Order status cannot move backwards.', 409);
    }
    nextStatus = input.status;
  }

  if (input.paymentStatus !== undefined && !PAYMENT_STATUSES.includes(input.paymentStatus)) {
    throw new OrderError('Invalid payment status.', 400);
  }

  const paymentStatus = input.paymentStatus ?? current.paymentStatus;
  const trackingNumber = input.trackingNumber !== undefined ? clean(input.trackingNumber) : current.trackingNumber;
  const courierName = input.courierName !== undefined ? clean(input.courierName) : current.courierName;
  const internalNotes =
    input.internalNotes !== undefined ? clean(input.internalNotes) : current.internalNotes;
  const note = clean(input.note);

  transaction(() => {
    run(
      `UPDATE orders
       SET status = ?,
           payment_status = ?,
           tracking_number = ?,
           courier_name = ?,
           internal_notes = ?,
           status_updated_at = datetime('now'),
           dispatched_at = CASE WHEN ? = 'dispatched' AND dispatched_at IS NULL THEN datetime('now') ELSE dispatched_at END,
           delivered_at = CASE WHEN ? = 'delivered' AND delivered_at IS NULL THEN datetime('now') ELSE delivered_at END
       WHERE id = ?`,
      [
        nextStatus,
        paymentStatus,
        trackingNumber,
        courierName,
        internalNotes,
        nextStatus,
        nextStatus,
        current.id,
      ]
    );

    if (nextStatus !== current.status || note) {
      run(
        `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
         VALUES (?, ?, ?, ?, ?)`,
        [randomUUID(), current.id, nextStatus, note, admin.id]
      );
    }

    logAdminAction({
      userId: admin.id,
      action: 'order.fulfillment',
      entityType: 'order',
      entityId: current.id,
      details: { from: current.status, to: nextStatus, paymentStatus, trackingNumber, courierName },
      ip,
    });
  });

  return getOrderByNumber(orderNumber)!;
}

/**
 * Cancel an eligible order, restore stock and reverse coupon usage exactly
 * once. A second cancellation is rejected because the order is already closed.
 */
export function cancelOrder(
  orderNumber: string,
  reason: string,
  admin: User,
  ip: string
): Order {
  const order = getOrderByNumber(orderNumber);
  if (!order) throw new OrderError('Order not found.', 404);
  if (order.status === 'cancelled') {
    throw new OrderError('This order has already been cancelled.', 409);
  }
  if (TERMINAL_STATUSES.has(order.status) || order.status === 'delivered') {
    throw new OrderError('This order is no longer eligible for cancellation.', 409);
  }

  const cancellationReason = clean(reason);
  if (!cancellationReason || cancellationReason.length < 3) {
    throw new OrderError('Please provide a cancellation reason.', 400);
  }

  transaction(() => {
    run(
      `UPDATE orders
       SET status = 'cancelled',
           cancelled_at = datetime('now'),
           cancellation_reason = ?,
           cancelled_by = ?,
           payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
           status_updated_at = datetime('now')
       WHERE id = ?`,
      [cancellationReason, admin.id, order.id]
    );

    // Inverse of createOrder(): restore saleable stock and sold counters.
    // Skipped for deleted products (product_id is NULL on the snapshot).
    for (const item of order.items ?? []) {
      if (!item.productId) continue;
      run(
        `UPDATE products
         SET stock_quantity = stock_quantity + ?,
             sold_count = MAX(0, sold_count - ?)
         WHERE id = ?`,
        [item.quantity, item.quantity, item.productId]
      );
    }

    if (order.couponCode) {
      run(
        'UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE code = ? COLLATE NOCASE',
        [order.couponCode]
      );
    }

    run(
      `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
       VALUES (?, ?, 'cancelled', ?, ?)`,
      [randomUUID(), order.id, cancellationReason, admin.id]
    );

    logAdminAction({
      userId: admin.id,
      action: 'order.cancel',
      entityType: 'order',
      entityId: order.id,
      details: { reason: cancellationReason, restoredItems: (order.items ?? []).length },
      ip,
    });
  });

  return getOrderByNumber(orderNumber)!;
}

export function listOrderStatusHistory(orderNumber: string): Array<{
  id: string;
  status: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: string;
}> {
  const order = getOrderByNumber(orderNumber);
  if (!order) return [];
  return all<Row>(
    `SELECT h.*, u.email AS changed_by_email
     FROM order_status_history h
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.order_id = ?
     ORDER BY h.created_at DESC`,
    [order.id]
  ).map((row) => ({
    id: String(row.id),
    status: String(row.status) as OrderStatus,
    note: (row.note as string) ?? null,
    changedBy: (row.changed_by_email as string) ?? null,
    createdAt: String(row.created_at),
  }));
}

/** Lightweight helper for admin-created orders. */
export function createAdminOrder(input: Parameters<typeof createOrder>[0], admin: User) {
  return createOrder({ ...input, createdBy: admin.id });
}
