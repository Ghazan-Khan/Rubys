import { randomUUID } from 'node:crypto';
import { all, get, run } from '@/lib/db';
import { sendCustomerMessage } from '@/lib/email';
import type { CustomerMessage, User } from '@/types';

type Row = Record<string, unknown>;

function mapMessage(row: Row): CustomerMessage {
  return {
    id: String(row.id),
    userId: (row.user_id as string) ?? null,
    orderId: (row.order_id as string) ?? null,
    toEmail: String(row.to_email),
    subject: String(row.subject),
    body: String(row.body),
    status: String(row.status) as CustomerMessage['status'],
    error: (row.error as string) ?? null,
    sentAt: (row.sent_at as string) ?? null,
    createdAt: String(row.created_at),
  };
}

export function listCustomerMessages(filters: { email?: string; orderNumber?: string; limit?: number } = {}): CustomerMessage[] {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters.email) {
    conditions.push('m.to_email = ? COLLATE NOCASE');
    params.push(filters.email);
  }
  if (filters.orderNumber) {
    conditions.push('o.order_number = ? COLLATE NOCASE');
  }
  // Order numbers are resolved in SQL below; add param after joining.
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Math.min(Math.max(filters.limit ?? 100, 1), 500);

  return all<Row>(
    `SELECT m.* FROM customer_messages m
     LEFT JOIN orders o ON o.id = m.order_id
     ${where}
     ORDER BY m.created_at DESC
     LIMIT ?`,
    [...params, ...(filters.orderNumber ? [filters.orderNumber] : []), limit]
  ).map(mapMessage);
}

export async function sendMessageToCustomer(input: {
  toEmail: string;
  subject: string;
  body: string;
  orderNumber?: string;
  admin: User;
}): Promise<{ message: CustomerMessage; delivery: string }> {
  const order = input.orderNumber
    ? get<{ id: string; user_id: string | null }>('SELECT id, user_id FROM orders WHERE order_number = ? COLLATE NOCASE', [input.orderNumber])
    : undefined;
  const user = get<{ id: string }>('SELECT id FROM users WHERE email = ? COLLATE NOCASE', [input.toEmail]);

  const id = randomUUID();
  run(
    `INSERT INTO customer_messages (id, user_id, order_id, to_email, subject, body, status, sent_by)
     VALUES (?, ?, ?, ?, ?, ?, 'queued', ?)`,
    [id, user?.id ?? order?.user_id ?? null, order?.id ?? null, input.toEmail, input.subject, input.body, input.admin.id]
  );

  const record = get<Row>('SELECT * FROM customer_messages WHERE id = ?', [id])!;
  const result = await sendCustomerMessage(mapMessage(record));
  // Delivery can report "unavailable" when SMTP is not configured; the
  // persisted message status only allows queued/sent/failed, so an
  // undelivered attempt is recorded as a failed attempt with the reason.
  const messageStatus = result.status === 'sent' ? 'sent' : 'failed';

  run(
    `UPDATE customer_messages
     SET status = ?, error = ?, sent_at = CASE WHEN ? = 'sent' THEN datetime('now') ELSE NULL END
     WHERE id = ?`,
    [messageStatus, result.status === 'sent' ? null : result.message, messageStatus, id]
  );

  return { message: mapMessage(get<Row>('SELECT * FROM customer_messages WHERE id = ?', [id])!), delivery: result.message };
}
