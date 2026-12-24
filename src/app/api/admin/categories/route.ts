import { NextResponse } from 'next/server';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { all, get, run } from '@/lib/db';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;
  const categories = all<Record<string, unknown>>(
    `SELECT c.*, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND p.deleted_at IS NULL
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.name ASC`
  );
  return NextResponse.json({ categories }, { headers: noStore });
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

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!id || !name) {
    return NextResponse.json({ success: false, message: 'Category id and name are required.' }, { status: 400, headers: noStore });
  }

  const current = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
  if (!current) {
    return NextResponse.json({ success: false, message: 'Category not found.' }, { status: 404, headers: noStore });
  }

  const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? body.slug : name;
  const slug = slugify(rawSlug);
  if (!slug) {
    return NextResponse.json({ success: false, message: 'Invalid category slug.' }, { status: 400, headers: noStore });
  }
  if (slug !== current.slug) {
    const conflict = get<{ id: string }>('SELECT id FROM categories WHERE slug = ? AND id <> ?', [slug, id]);
    if (conflict) {
      return NextResponse.json({ success: false, message: 'Another category already uses that URL.' }, { status: 409, headers: noStore });
    }
  }

  const field = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const description = field('description');
  const bannerText = field('bannerText');
  const emoji = field('emoji');
  const metaTitle = field('metaTitle');
  const metaDescription = field('metaDescription');
  const sortOrder = Number(body.sortOrder);
  const isActive = body.isActive ? 1 : 0;

  if (metaTitle.length > 120 || metaDescription.length > 320) {
    return NextResponse.json({ success: false, message: 'Category metadata is too long.' }, { status: 400, headers: noStore });
  }

  run(
    `UPDATE categories
     SET name = ?, slug = ?, description = ?, banner_text = ?, emoji = ?,
         meta_title = ?, meta_description = ?, sort_order = ?, is_active = ?
     WHERE id = ?`,
    [
      name,
      slug,
      description || null,
      bannerText || null,
      emoji || null,
      metaTitle || null,
      metaDescription || null,
      Number.isFinite(sortOrder) ? Math.min(Math.max(sortOrder, 0), 999) : Number(current.sort_order),
      isActive,
      id,
    ]
  );

  if (slug !== current.slug) {
    run(
      `INSERT INTO url_redirects (from_path, to_path) VALUES (?, ?)
       ON CONFLICT(from_path) DO UPDATE SET to_path = excluded.to_path`,
      [`/category/${current.slug}`, `/category/${slug}`]
    );
    if (id === 'cat-lifestyle-personal') {
      run(
        `INSERT INTO url_redirects (from_path, to_path) VALUES (?, ?)
         ON CONFLICT(from_path) DO UPDATE SET to_path = excluded.to_path`,
        ['/category/lifestyle-personal-care', `/category/${slug}`]
      );
    }
  }

  logAdminAction({
    userId: auth.user.id,
    action: 'category.update',
    entityType: 'category',
    entityId: id,
    details: { from: current.slug, to: slug, name },
    ip: getClientIp(request),
  });

  const updated = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
  return NextResponse.json({ success: true, message: 'Category saved.', category: updated }, { headers: noStore });
}
