import { NextResponse } from 'next/server';
import { getClientIp, requireAdminApi } from '@/lib/admin-auth';
import { getOrderByNumber, OrderError } from '@/lib/orders';
import { updateOrderFulfillment } from '@/lib/order-management';
import { sendOrderStatusEmail } from '@/lib/email';
import type { FulfillmentInput } from '@/lib/order-management';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ orderNumber: string }> };
const noStore = { 'Cache-Control': 'no-store' };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  const { orderNumber } = await context.params;
  let body: FulfillmentInput;
  try {
    body = (await request.json()) as FulfillmentInput;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid request body.' },
      { status: 400, headers: noStore }
    );
  }

  const allowed = ['status', 'paymentStatus', 'trackingNumber', 'courierName', 'internalNotes', 'note'];
  if (Object.keys(body).some((key) => !allowed.includes(key))) {
    return NextResponse.json(
      { success: false, message: 'Unsupported order update field.' },
      { status: 400, headers: noStore }
    );
  }

  try {
    const previousStatus = getOrderByNumber(orderNumber)?.status;
    const order = updateOrderFulfillment(orderNumber, body, auth.user, getClientIp(request));

    if (order.status !== previousStatus) {
      try {
        await sendOrderStatusEmail(order, order.status, body.note ?? undefined);
      } catch (emailError) {
        console.error('Order status email failed', emailError);
      }
    }

    return NextResponse.json(
      { success: true, message: 'Order fulfillment updated.', order },
      { headers: noStore }
    );
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status, headers: noStore }
      );
    }
    console.error('Failed to update fulfillment', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update order.' },
      { status: 500, headers: noStore }
    );
  }
}
