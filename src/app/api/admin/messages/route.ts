import { NextResponse } from 'next/server';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { isEmailConfigured } from '@/lib/email';
import { listCustomerMessages, sendMessageToCustomer } from '@/lib/messages';
import { isValidEmail } from '@/lib/format';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  const url = new URL(request.url);
  const messages = listCustomerMessages({
    email: url.searchParams.get('email') || undefined,
    orderNumber: url.searchParams.get('order') || undefined,
  });
  return NextResponse.json({ messages, emailConfigured: isEmailConfigured() }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400, headers: noStore });
  }

  const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';

  if (!isValidEmail(toEmail) || !subject || !text) {
    return NextResponse.json(
      { success: false, message: 'Enter a valid email, subject and message.' },
      { status: 400, headers: noStore }
    );
  }
  if (subject.length > 150 || text.length > 4000) {
    return NextResponse.json({ success: false, message: 'Message is too long.' }, { status: 400, headers: noStore });
  }

  try {
    const { message, delivery } = await sendMessageToCustomer({
      toEmail,
      subject,
      body: text,
      orderNumber: orderNumber || undefined,
      admin: auth.user,
    });
    logAdminAction({
      userId: auth.user.id,
      action: 'customer.message',
      entityType: 'customer_message',
      entityId: message.id,
      details: { toEmail, subject, orderNumber, delivery },
      ip: getClientIp(request),
    });

    const configured = isEmailConfigured();
    return NextResponse.json(
      {
        success: message.status === 'sent',
        message:
          message.status === 'sent'
            ? 'Message sent successfully.'
            : configured
              ? `Message saved but delivery failed: ${delivery}`
              : 'Message saved. Configure SMTP to deliver emails.',
        messageRecord: message,
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error('Customer message failed', error);
    return NextResponse.json({ success: false, message: 'Could not send the message.' }, { status: 500, headers: noStore });
  }
}
