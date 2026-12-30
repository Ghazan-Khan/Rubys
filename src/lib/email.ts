import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import { all, get, run } from '@/lib/db';
import { SITE } from '@/lib/constants';
import { formatPKR } from '@/lib/format';
import type { CustomerMessage, EmailLog, Order } from '@/types';

const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@rubys.pk';

export type EmailResult =
  | { status: 'sent' | 'unavailable' | 'failed'; message: string; logId: string | null };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass || !Number.isFinite(port)) return null;
  return { host, port, secure: port === 465, auth: { user, pass } };
}

export function isEmailConfigured(): boolean {
  return smtpConfig() !== null;
}

function logEmail(input: {
  eventKey?: string | null;
  toEmail: string;
  subject: string;
  template: string;
  relatedOrderId?: string | null;
  relatedUserId?: string | null;
}): string {
  const id = randomUUID();
  run(
    `INSERT INTO email_logs
       (id, event_key, to_email, subject, template, status, related_order_id, related_user_id)
     VALUES (?, ?, ?, ?, ?, 'queued', ?, ?)`,
    [
      id,
      input.eventKey ?? null,
      input.toEmail,
      input.subject,
      input.template,
      input.relatedOrderId ?? null,
      input.relatedUserId ?? null,
    ]
  );
  return id;
}

function markEmail(id: string, status: 'sent' | 'failed', error: string | null, messageId?: string) {
  run(
    `UPDATE email_logs
     SET status = ?, error = ?, provider_message_id = ?, attempts = attempts + 1,
         sent_at = CASE WHEN ? = 'sent' THEN datetime('now') ELSE NULL END,
         updated_at = datetime('now')
     WHERE id = ?`,
    [status, error, messageId ?? null, status, id]
  );
}

async function deliver(input: {
  toEmail: string;
  subject: string;
  html: string;
  text: string;
  logId: string;
}): Promise<EmailResult> {
  const config = smtpConfig();
  if (!config) {
    const message = 'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.';
    markEmail(input.logId, 'failed', message);
    return { status: 'unavailable', message, logId: input.logId };
  }

  try {
    const transporter = nodemailer.createTransport(config);
    const info = await transporter.sendMail({
      from: `"Ruby's.pk" <${FROM_EMAIL}>`,
      to: input.toEmail,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    markEmail(input.logId, 'sent', null, String(info.messageId));
    return { status: 'sent', message: 'Email sent.', logId: input.logId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown email delivery error.';
    markEmail(input.logId, 'failed', message);
    return { status: 'failed', message, logId: input.logId };
  }
}

function emailShell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;background:#fff5f5;font-family:Arial,Helvetica,sans-serif;color:#262626;">
    <div style="max-width:620px;margin:0 auto;padding:24px 12px;">
      <div style="background:linear-gradient(135deg,#7E4C56,#9E5F6C);border-radius:16px 16px 0 0;padding:24px;text-align:center;color:#fff;">
        <div style="font-size:26px;font-weight:900;letter-spacing:-1px;">Ruby's.pk</div>
        <div style="font-size:12px;margin-top:4px;color:#ffe4e6;">Fashion, beauty & jewellery for her</div>
      </div>
      <div style="background:#fff;border-radius:0 0 16px 16px;padding:28px 24px;box-shadow:0 8px 24px rgba(0,0,0,.06);">
        ${body}
      </div>
      <div style="text-align:center;font-size:11px;color:#737373;padding:20px 8px;line-height:1.6;">
        Ruby's.pk · Peshawar, Khyber Pakhtunkhwa, Pakistan<br />
        <a href="${escapeHtml(SITE.url)}" style="color:#9E5F6C;">${escapeHtml(SITE.url)}</a> ·
        <a href="mailto:${escapeHtml(SITE.email)}" style="color:#9E5F6C;">${escapeHtml(SITE.email)}</a>
      </div>
    </div>
  </body>
</html>`;
}

function orderLineRows(order: Order): string {
  return (order.items ?? [])
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:14px;">
          ${escapeHtml(item.productEmoji || '')} ${escapeHtml(item.productName)}
          ${item.variation ? `<div style="color:#737373;font-size:12px;">Variation: ${escapeHtml(item.variation)}</div>` : ''}
          <div style="color:#737373;font-size:12px;">Qty: ${item.quantity} × ${formatPKR(item.unitPrice)}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;text-align:right;font-size:14px;font-weight:700;">
          ${formatPKR(item.totalPrice)}
        </td>
      </tr>`
    )
    .join('');
}

function amountRow(label: string, amount: number, strong = false): string {
  return `<tr>
    <td style="padding:5px 0;color:#525252;font-size:14px;">${escapeHtml(label)}</td>
    <td style="padding:5px 0;text-align:right;font-size:14px;font-weight:${strong ? 800 : 600};">
      ${formatPKR(amount)}
    </td>
  </tr>`;
}

function orderDetails(order: Order): string {
  const date = new Date(order.createdAt).toLocaleString('en-PK', { dateStyle: 'long', timeStyle: 'short' });
  return `
    <h1 style="margin:0 0 8px;font-size:24px;color:#262626;">Thank you for your order!</h1>
    <p style="margin:0 0 24px;color:#525252;font-size:14px;line-height:1.6;">
      We've received your order and will keep you updated as it moves through our team.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;font-size:14px;">
      <tr><td style="padding:4px 0;color:#737373;">Order number</td><td style="padding:4px 0;text-align:right;font-weight:800;">${escapeHtml(order.orderNumber)}</td></tr>
      <tr><td style="padding:4px 0;color:#737373;">Order date</td><td style="padding:4px 0;text-align:right;">${escapeHtml(date)}</td></tr>
      <tr><td style="padding:4px 0;color:#737373;">Payment method</td><td style="padding:4px 0;text-align:right;">${escapeHtml(order.paymentMethod.replace(/_/g, ' '))}</td></tr>
      <tr><td style="padding:4px 0;color:#737373;">Order status</td><td style="padding:4px 0;text-align:right;">${escapeHtml(order.status.replace(/_/g, ' '))}</td></tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${orderLineRows(order)}</table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;padding-top:12px;border-top:2px solid #f3f4f6;">
      ${amountRow('Subtotal', order.subtotal)}
      ${order.discountAmount > 0 ? amountRow('Discount', -order.discountAmount) : ''}
      ${amountRow('Delivery charges', order.shippingAmount)}
      ${order.codFeeAmount > 0 ? amountRow('Cash on Delivery Fee', order.codFeeAmount) : ''}
      <tr><td colspan="2" style="padding-top:10px;border-top:1px solid #e5e7eb;text-align:right;font-size:12px;color:#737373;">Final total</td></tr>
      ${amountRow('Total paid / payable', order.totalAmount, true)}
    </table>
    <div style="margin-top:24px;padding:16px;border-radius:12px;background:#fff7ed;font-size:13px;line-height:1.6;">
      <strong>Shipping address</strong><br />
      ${escapeHtml(order.shippingFullName)}<br />
      ${escapeHtml(order.shippingAddressLine1)}${order.shippingAddressLine2 ? `<br />${escapeHtml(order.shippingAddressLine2)}` : ''}<br />
      ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingProvince)} ${escapeHtml(order.shippingPostalCode || '')}
    </div>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#525252;">
      Need help? Email <a href="mailto:${escapeHtml(SITE.email)}" style="color:#9E5F6C;">${escapeHtml(SITE.email)}</a>
      or message us on WhatsApp from the website. Customer support: ${escapeHtml(SITE.email)}.
    </p>`;
}

function orderText(order: Order): string {
  const lines = (order.items ?? []).map(
    (item) =>
      `${item.productName}${item.variation ? ` (${item.variation})` : ''} × ${item.quantity} — ${formatPKR(item.totalPrice)}`
  );
  return [
    `Thank you for your order, ${order.shippingFullName}!`,
    `Order: ${order.orderNumber}`,
    `Date: ${order.createdAt}`,
    `Payment: ${order.paymentMethod}`,
    `Status: ${order.status}`,
    '',
    ...lines,
    '',
    `Subtotal: ${formatPKR(order.subtotal)}`,
    `Discount: ${formatPKR(order.discountAmount)}`,
    `Delivery: ${formatPKR(order.shippingAmount)}`,
    `Cash on Delivery Fee: ${formatPKR(order.codFeeAmount)}`,
    `Total: ${formatPKR(order.totalAmount)}`,
    '',
    `Shipping: ${order.shippingAddressLine1}, ${order.shippingCity}, ${order.shippingProvince}`,
    `Support: ${SITE.email}`,
  ].join('\n');
}

export async function sendOrderConfirmationEmail(order: Order): Promise<EmailResult> {
  const eventKey = `order-confirmation:${order.id}`;
  const existing = get<{ status: string; id: string }>(
    'SELECT status, id FROM email_logs WHERE event_key = ?',
    [eventKey]
  );
  if (existing) {
    return {
      status: existing.status === 'sent' ? 'sent' : 'failed',
      message: 'Confirmation already logged; duplicate send prevented.',
      logId: existing.id,
    };
  }

  const subject = `Ruby's.pk order ${order.orderNumber} confirmed`;
  const logId = logEmail({
    eventKey,
    toEmail: order.guestEmail || '',
    subject,
    template: 'order-confirmation',
    relatedOrderId: order.id,
    relatedUserId: order.userId,
  });

  if (!order.guestEmail) {
    const message = 'Order has no customer email address.';
    markEmail(logId, 'failed', message);
    return { status: 'failed', message, logId };
  }

  return deliver({
    toEmail: order.guestEmail,
    subject,
    html: emailShell(subject, orderDetails(order)),
    text: orderText(order),
    logId,
  });
}

export async function sendOrderStatusEmail(
  order: Order,
  status: string,
  note?: string
): Promise<EmailResult> {
  if (!order.guestEmail) {
    return { status: 'failed', message: 'Order has no customer email address.', logId: null };
  }
  const subject = `Ruby's.pk order ${order.orderNumber} — ${status.replace(/_/g, ' ')}`;
  const body = `
    <h1 style="margin:0 0 16px;font-size:22px;">Order update</h1>
    <p style="font-size:14px;line-height:1.6;color:#525252;">
      Hello ${escapeHtml(order.shippingFullName)}, your order <strong>${escapeHtml(order.orderNumber)}</strong>
      is now <strong>${escapeHtml(status.replace(/_/g, ' '))}</strong>.
    </p>
    ${note ? `<p style="font-size:14px;line-height:1.6;color:#525252;">${escapeHtml(note)}</p>` : ''}
    <p style="font-size:13px;color:#737373;">Need help? ${escapeHtml(SITE.email)}</p>`;
  const logId = logEmail({
    toEmail: order.guestEmail,
    subject,
    template: 'order-status',
    relatedOrderId: order.id,
    relatedUserId: order.userId,
  });
  return deliver({ toEmail: order.guestEmail, subject, html: emailShell(subject, body), text: subject, logId });
}

export async function sendPasswordResetEmail(
  user: { id: string; firstName: string; email: string },
  token: string
): Promise<EmailResult> {
  const resetUrl = `${SITE.url.replace(/\/$/, '')}/account/reset-password?token=${encodeURIComponent(token)}`;
  const subject = "Reset your Ruby's.pk password";
  const body = `
    <h1 style="margin:0 0 16px;font-size:22px;">Reset your password</h1>
    <p style="font-size:14px;line-height:1.6;color:#525252;">
      Hello ${escapeHtml(user.firstName)}, we received a request to reset the password for your Ruby's.pk account.
      This link works once and expires in 60 minutes.
    </p>
    <p style="margin:20px 0;">
      <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#A25E6A;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:14px;">
        Choose a new password
      </a>
    </p>
    <p style="font-size:13px;line-height:1.6;color:#737373;">
      If you did not ask for this, you can ignore this email. Your current password will stay the same.
      If the button does not open, copy this link into your browser:<br />
      <span style="word-break:break-all;">${escapeHtml(resetUrl)}</span>
    </p>`;
  const logId = logEmail({
    toEmail: user.email,
    subject,
    template: 'password-reset',
    relatedUserId: user.id,
  });
  return deliver({
    toEmail: user.email,
    subject,
    html: emailShell(subject, body),
    text: `Hello ${user.firstName}, reset your Ruby's.pk password with this link (valid for 60 minutes, single use): ${resetUrl}`,
    logId,
  });
}

export async function sendCustomerMessage(message: CustomerMessage): Promise<EmailResult> {
  const subject = message.subject;
  const body = `
    <h1 style="margin:0 0 16px;font-size:22px;">A message from Ruby's.pk</h1>
    <p style="font-size:14px;line-height:1.7;white-space:pre-wrap;color:#525252;">${escapeHtml(message.body)}</p>
    ${message.orderId ? `<p style="font-size:13px;color:#737373;">This message relates to one of your orders.</p>` : ''}
    <p style="font-size:13px;color:#737373;">Replies: ${escapeHtml(SITE.email)}</p>`;
  const logId = logEmail({
    toEmail: message.toEmail,
    subject,
    template: 'customer-message',
    relatedOrderId: message.orderId,
    relatedUserId: message.userId,
  });
  return deliver({
    toEmail: message.toEmail,
    subject,
    html: emailShell(subject, body),
    text: message.body,
    logId,
  });
}

export function listEmailLogs(limit = 100): EmailLog[] {
  const rows = all<Record<string, unknown>>(
    'SELECT * FROM email_logs ORDER BY created_at DESC LIMIT ?',
    [Math.min(Math.max(limit, 1), 500)]
  );
  return rows.map((row) => ({
    id: String(row.id),
    eventKey: (row.event_key as string) ?? null,
    toEmail: String(row.to_email),
    subject: String(row.subject),
    template: (row.template as string) ?? null,
    status: String(row.status) as EmailLog['status'],
    error: (row.error as string) ?? null,
    relatedOrderId: (row.related_order_id as string) ?? null,
    attempts: Number(row.attempts),
    sentAt: (row.sent_at as string) ?? null,
    createdAt: String(row.created_at),
  }));
}
