import { NextResponse } from 'next/server';
import { getClientIp, requireAdminApi } from '@/lib/admin-auth';
import { cancelOrder } from '@/lib/order-management';
import { OrderError } from '@/lib/orders';
import { sendOrderStatusEmail } from '@/lib/email';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ orderNumber: string }> };
const noStore = { 'Cache-Control': 'no-store' };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  const { orderNumber } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid request body.' },
      { status: 400, headers: noStore }
    );
  }

  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length < 3) {
    return NextResponse.json(
      { success: false, message: 'A cancellation reason is required.' },
      { status: 400, headers: noStore }
    );
  }

  try {
    const order = cancelOrder(orderNumber, reason, auth.user, getClientIp(request));
    try {
      await sendOrderStatusEmail(order, 'cancelled', reason);
    } catch (emailError) {
      console.error('Cancellation email failed', emailError);
    }
    return NextResponse.json(
      { success: true, message: 'Order cancelled. Stock has been restored.', order },
      { headers: noStore }
    );
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status, headers: noStore }
      );
    }
    console.error('Failed to cancel order', error);
    return NextResponse.json(
      { success: false, message: 'Failed to cancel order.' },
      { status: 500, headers: noStore }
    );
  }
}
