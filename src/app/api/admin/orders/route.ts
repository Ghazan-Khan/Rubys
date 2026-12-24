import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { PAYMENT_METHODS, PROVINCES } from '@/lib/constants';
import { get, run } from '@/lib/db';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { createAdminOrder } from '@/lib/order-management';
import { getOrderByNumber, OrderError } from '@/lib/orders';
import { isValidEmail, isValidPakistaniPhone } from '@/lib/format';
import type { Order, PaymentMethod } from '@/types';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400, headers: noStore });
  }

  const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const firstName = text('firstName');
  const lastName = text('lastName');
  const email = text('email');
  const phone = text('phone');
  const addressLine1 = text('addressLine1');
  const addressLine2 = text('addressLine2');
  const city = text('city');
  const province = text('province');
  const postalCode = text('postalCode');
  const notes = text('notes');
  const couponCode = text('couponCode');
  const paymentMethod = text('paymentMethod') || 'cod';
  const paymentStatus = (text('paymentStatus') || 'pending') as Order['paymentStatus'];
  const customerId = text('customerId');
  const items = Array.isArray(body.items)
    ? (body.items as Array<{ productId?: unknown; quantity?: unknown; variation?: unknown }>).map((item) => ({
        productId: typeof item?.productId === 'string' ? item.productId : '',
        quantity: Number(item?.quantity),
        variation: typeof item?.variation === 'string' ? item.variation : null,
      }))
    : [];

  if (!firstName || !lastName) {
    return NextResponse.json({ success: false, message: 'Enter the customer name.' }, { status: 400, headers: noStore });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ success: false, message: 'Enter a valid customer email.' }, { status: 400, headers: noStore });
  }
  if (!isValidPakistaniPhone(phone)) {
    return NextResponse.json({ success: false, message: 'Enter a valid Pakistani mobile number.' }, { status: 400, headers: noStore });
  }
  if (!addressLine1 || !city || !province || !PROVINCES.includes(province)) {
    return NextResponse.json({ success: false, message: 'Complete the shipping address.' }, { status: 400, headers: noStore });
  }
  if (!PAYMENT_METHODS.some((method) => method.id === paymentMethod)) {
    return NextResponse.json({ success: false, message: 'Choose a valid payment method.' }, { status: 400, headers: noStore });
  }
  if (!['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)) {
    return NextResponse.json({ success: false, message: 'Invalid payment status.' }, { status: 400, headers: noStore });
  }
  if (items.length === 0 || items.some((item) => !item.productId || !Number.isFinite(item.quantity))) {
    return NextResponse.json({ success: false, message: 'Add at least one valid product.' }, { status: 400, headers: noStore });
  }

  let userId: string | null = null;
  if (customerId) {
    const user = get<{ id: string }>('SELECT id FROM users WHERE id = ?', [customerId]);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Selected customer not found.' }, { status: 400, headers: noStore });
    }
    userId = user.id;
  } else {
    // Link to an existing registered customer by email when possible.
    const existing = get<{ id: string }>(
      'SELECT id FROM users WHERE email = ? COLLATE NOCASE',
      [email]
    );
    userId = existing?.id ?? null;
  }

  try {
    const order = createAdminOrder(
      {
        userId,
        items,
        firstName,
        lastName,
        email,
        phone,
        addressLine1,
        addressLine2,
        city,
        province,
        postalCode,
        notes,
        paymentMethod: paymentMethod as PaymentMethod,
        paymentStatus,
        couponCode: couponCode || undefined,
      },
      auth.user
    );

    run(
      `INSERT INTO order_status_history (id, order_id, status, note, changed_by)
       VALUES (?, ?, 'pending', ?, ?)`,
      [randomUUID(), order.id, 'Order created by administrator.', auth.user.id]
    );
    logAdminAction({
      userId: auth.user.id,
      action: 'order.create',
      entityType: 'order',
      entityId: order.id,
      details: { orderNumber: order.orderNumber, totalAmount: order.totalAmount },
      ip: getClientIp(request),
    });

    try {
      const savedOrder = getOrderByNumber(order.orderNumber);
      if (savedOrder) await sendOrderConfirmationEmail(savedOrder);
    } catch (emailError) {
      console.error('Admin order confirmation email failed', emailError);
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Order created successfully.',
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
      },
      { headers: noStore }
    );
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status, headers: noStore });
    }
    console.error('Admin order creation failed', error);
    return NextResponse.json({ success: false, message: 'Could not create the order.' }, { status: 500, headers: noStore });
  }
}
