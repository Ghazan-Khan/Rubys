import { NextResponse } from 'next/server';
import { AuthError, resetPasswordWithToken } from '@/lib/auth';
import { guardPublicPost } from '@/lib/security';

export async function POST(request: Request) {
  const blocked = guardPublicPost(request, 'auth-reset', 10, 900);
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400 });
  }

  const token = typeof body.token === 'string' ? body.token.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!token) {
    return NextResponse.json(
      { success: false, message: 'This reset link is incomplete. Please request a new one.' },
      { status: 400 }
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { success: false, message: 'Your new password must be at least 8 characters long.' },
      { status: 400 }
    );
  }

  try {
    resetPasswordWithToken(token, password);
    return NextResponse.json({
      success: true,
      message: 'Your password is updated. You can now sign in with your new password.',
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error('Password reset failed', error);
    return NextResponse.json({ success: false, message: 'Could not reset your password right now.' }, { status: 500 });
  }
}
