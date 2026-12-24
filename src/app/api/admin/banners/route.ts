import { NextResponse } from 'next/server';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { listBanners, saveBanner } from '@/lib/site-content';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };
const SLOTS = ['home-top', 'home-second'];

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;
  return NextResponse.json({ banners: listBanners() }, { headers: noStore });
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

  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  if (!SLOTS.includes(slot)) {
    return NextResponse.json({ success: false, message: 'Invalid banner slot.' }, { status: 400, headers: noStore });
  }

  const field = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const banner = saveBanner({
    slot,
    title: field('title'),
    subtitle: field('subtitle'),
    ctaLabel: field('ctaLabel'),
    destinationUrl: field('destinationUrl'),
    imageUrl: field('imageUrl'),
    mobileImageUrl: field('mobileImageUrl'),
    altText: field('altText'),
    isActive: Boolean(body.isActive),
  });

  logAdminAction({
    userId: auth.user.id,
    action: 'banner.update',
    entityType: 'banner',
    entityId: banner.id,
    details: { slot, isActive: banner.isActive },
    ip: getClientIp(request),
  });

  return NextResponse.json({ success: true, message: 'Banner saved.', banner }, { headers: noStore });
}
