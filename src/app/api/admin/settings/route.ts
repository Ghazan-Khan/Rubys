import { NextResponse } from 'next/server';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { getSiteSettings, listBanners, upsertSetting } from '@/lib/site-content';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  return NextResponse.json(
    { settings: getSiteSettings(), banners: listBanners() },
    { headers: noStore }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400, headers: noStore });
  }

  const allowed = [
    'metaTitle',
    'metaDescription',
    'featuredLimit',
    'featuredProductIds',
    'newArrivalsEnabled',
    'newArrivalsMode',
    'newArrivalsLimit',
    'newArrivalProductIds',
  ];
  if (Object.keys(body).some((key) => !allowed.includes(key))) {
    return NextResponse.json({ success: false, message: 'Unsupported setting.' }, { status: 400, headers: noStore });
  }

  const metaTitle = typeof body.metaTitle === 'string' ? body.metaTitle.trim() : '';
  const metaDescription = typeof body.metaDescription === 'string' ? body.metaDescription.trim() : '';
  if (body.metaTitle !== undefined && (metaTitle.length < 10 || metaTitle.length > 120)) {
    return NextResponse.json({ success: false, message: 'Meta title must be 10–120 characters.' }, { status: 400, headers: noStore });
  }
  if (body.metaDescription !== undefined && (metaDescription.length < 30 || metaDescription.length > 320)) {
    return NextResponse.json({ success: false, message: 'Meta description must be 30–320 characters.' }, { status: 400, headers: noStore });
  }

  const checked: Array<[string, string]> = [];
  if (body.metaTitle !== undefined) checked.push(['meta_title', metaTitle]);
  if (body.metaDescription !== undefined) checked.push(['meta_description', metaDescription]);

  for (const [key, max] of [['featured_limit', 16], ['new_arrivals_limit', 12]] as const) {
    const field = key === 'featured_limit' ? 'featuredLimit' : 'newArrivalsLimit';
    if (body[field] !== undefined) {
      const value = Number(body[field]);
      if (!Number.isInteger(value) || value < 1 || value > max) {
        return NextResponse.json(
          { success: false, message: `${field} must be between 1 and ${max}.` },
          { status: 400, headers: noStore }
        );
      }
      checked.push([key, String(value)]);
    }
  }

  for (const [field, key] of [['featuredProductIds', 'featured_product_ids'], ['newArrivalProductIds', 'new_arrival_product_ids']] as const) {
    if (body[field] !== undefined) {
      if (!Array.isArray(body[field]) || (body[field] as unknown[]).some((id) => typeof id !== 'string')) {
        return NextResponse.json({ success: false, message: `${field} must be a list of product IDs.` }, { status: 400, headers: noStore });
      }
      checked.push([key, JSON.stringify([...new Set(body[field] as string[])])]);
    }
  }

  if (body.newArrivalsEnabled !== undefined) {
    checked.push(['new_arrivals_enabled', body.newArrivalsEnabled ? '1' : '0']);
  }
  if (body.newArrivalsMode !== undefined) {
    if (!['automatic', 'manual'].includes(String(body.newArrivalsMode))) {
      return NextResponse.json({ success: false, message: 'Invalid new arrivals mode.' }, { status: 400, headers: noStore });
    }
    checked.push(['new_arrivals_mode', String(body.newArrivalsMode)]);
  }

  for (const [key, value] of checked) upsertSetting(key, value);
  logAdminAction({
    userId: auth.user.id,
    action: 'settings.update',
    entityType: 'settings',
    details: Object.fromEntries(checked),
    ip: getClientIp(request),
  });

  return NextResponse.json(
    { success: true, message: 'Settings saved.', settings: getSiteSettings() },
    { headers: noStore }
  );
}
