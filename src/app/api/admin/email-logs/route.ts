import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { isEmailConfigured, listEmailLogs } from '@/lib/email';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;
  const url = new URL(request.url);
  const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
  return NextResponse.json(
    {
      logs: listEmailLogs(Number.isFinite(limit) ? limit : 100),
      emailConfigured: isEmailConfigured(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
