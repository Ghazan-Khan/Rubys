import { NextResponse } from 'next/server';
import { createPasswordResetToken } from '@/lib/auth';
import { isEmailConfigured, sendPasswordResetEmail } from '@/lib/email';
import { isValidEmail } from '@/lib/format';
import { guardPublicPost } from '@/lib/security';

export async function POST(request: Request) {
  const blocked = guardPublicPost(request, 'auth-forgot', 5, 900);
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!isValidEmail(email)) {
    return NextResponse.json({ success: false, message: 'Please enter a valid email address.' }, { status: 400 });
  }

  // Without SMTP we cannot send a reset link. Say so plainly instead of pretending.
  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        success: false,
        message:
          'Password reset by email is not set up right now. Please contact us at shop@rubys.pk or on WhatsApp and we will help you recover your account.',
      },
      { status: 503 }
    );
  }

  const reset = createPasswordResetToken(email);
  if (reset) {
    try {
      await sendPasswordResetEmail(reset.user, reset.token);
    } catch (error) {
      console.error('Password reset email failed', error);
    }
  }

  // Same reply whether or not the email exists, so accounts cannot be guessed.
  return NextResponse.json({
    success: true,
    message: 'If an account exists for that email, we have sent a reset link. Check your inbox and spam folder.',
  });
}
