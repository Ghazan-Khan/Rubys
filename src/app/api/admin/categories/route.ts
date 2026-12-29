import { NextResponse } from 'next/server';
import { getClientIp, logAdminAction, requireAdminApi } from '@/lib/admin-auth';
import { all, get, run, transaction } from '@/lib/db';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function canonicalPath(row: Record<string, unknown>): string {
  const slug = String(row.slug);
  if (row.parent_id) {
    const parent = get<{ slug: string }>('SELECT slug FROM categories WHERE id = ?', [String(row.parent_id)]);
    if (parent) return `/${parent.slug}/${slug}`;
  }
  return `/${slug}`;
}

function addRedirect(from: string, to: string) {
  if (from === to) return;
  run(
    `INSERT INTO url_redirects (from_path, to_path) VALUES (?, ?)
     ON CONFLICT(from_path) DO UPDATE SET to_path = excluded.to_path`,
    [from, to]
  );
  // Avoid redirect chains when a previously renamed URL points to this path.
  run('UPDATE url_redirects SET to_path = ? WHERE to_path = ? AND from_path <> ?', [to, from, from]);
}

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;
  const categories = all<Record<string, unknown>>(
    `SELECT c.*,
       (SELECT COUNT(*) FROM products p
        WHERE p.category_id = c.id AND p.is_active = 1 AND p.deleted_at IS NULL) AS product_count,
       (SELECT COUNT(*) FROM categories child
        WHERE child.parent_id = c.id AND child.is_active = 1) AS child_count
     FROM categories c
     ORDER BY c.parent_id IS NOT NULL, c.sort_order ASC, c.name ASC`
  );
  return NextResponse.json({ categories }, { headers: noStore });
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

  const field = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const name = field('name');
  if (!name || name.length > 120) {
    return NextResponse.json({ success: false, message: 'A category name (up to 120 characters) is required.' }, { status: 400, headers: noStore });
  }

  const slug = slugify(field('slug') || name);
  if (!slug || slug.length > 120) {
    return NextResponse.json({ success: false, message: 'Invalid URL slug.' }, { status: 400, headers: noStore });
  }
  if (get('SELECT id FROM categories WHERE slug = ?', [slug])) {
    return NextResponse.json({ success: false, message: 'Another category already uses that URL.' }, { status: 409, headers: noStore });
  }

  const parentId = field('parentId') || null;
  if (parentId) {
    const parent = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [parentId]);
    if (!parent || parent.parent_id) {
      return NextResponse.json({ success: false, message: 'Subcategories can only be created inside a main department.' }, { status: 400, headers: noStore });
    }
  }

  const metaTitle = field('metaTitle');
  const metaDescription = field('metaDescription');
  if (metaTitle.length > 120 || metaDescription.length > 320) {
    return NextResponse.json({ success: false, message: 'Category metadata is too long.' }, { status: 400, headers: noStore });
  }

  const sortOrder = Number(body.sortOrder);
  const id = randomUUID();
  run(
    `INSERT INTO categories
       (id, name, slug, parent_id, short_description, description, banner_text, emoji,
        image_url, banner_image_url, meta_title, meta_description, is_featured,
        seasonal_visibility, is_active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      name,
      slug,
      parentId,
      field('shortDescription') || null,
      field('description') || null,
      field('bannerText') || null,
      field('emoji') || null,
      field('imageUrl') || null,
      field('bannerImageUrl') || null,
      metaTitle || null,
      metaDescription || null,
      body.isFeatured ? 1 : 0,
      ['all', 'winter', 'summer', 'eid', 'wedding'].includes(field('seasonalVisibility'))
        ? field('seasonalVisibility')
        : 'all',
      body.isActive === false ? 0 : 1,
      Number.isFinite(sortOrder) ? Math.min(Math.max(sortOrder, 0), 999) : 50,
    ]
  );

  logAdminAction({
    userId: auth.user.id,
    action: 'category.create',
    entityType: 'category',
    entityId: id,
    details: { name, slug, parentId },
    ip: getClientIp(request),
  });

  const created = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
  return NextResponse.json({ success: true, message: 'Category created.', category: created }, { status: 201, headers: noStore });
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

  // Product assignment endpoint: never overwrite category metadata.
  if (Array.isArray(body.assignProductIds) && typeof body.name !== 'string') {
    if (!id) {
      return NextResponse.json({ success: false, message: 'Category id is required.' }, { status: 400, headers: noStore });
    }
    const target = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
    if (!target) {
      return NextResponse.json({ success: false, message: 'Category not found.' }, { status: 404, headers: noStore });
    }
    const productIds = body.assignProductIds
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .map((value) => value.trim())
      .slice(0, 200);
    for (const productId of productIds) {
      run('UPDATE products SET category_id = ? WHERE id = ? AND deleted_at IS NULL', [id, productId]);
    }
    logAdminAction({
      userId: auth.user.id,
      action: 'category.assign_products',
      entityType: 'category',
      entityId: id,
      details: { count: productIds.length },
      ip: getClientIp(request),
    });
    return NextResponse.json({ success: true, message: `${productIds.length} products assigned.` }, { headers: noStore });
  }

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
  const shortDescription = field('shortDescription');
  const bannerText = field('bannerText');
  const emoji = field('emoji');
  const imageUrl = field('imageUrl');
  const bannerImageUrl = field('bannerImageUrl');
  const metaTitle = field('metaTitle');
  const metaDescription = field('metaDescription');
  const seasonalVisibility = field('seasonalVisibility') || 'all';
  const sortOrder = Number(body.sortOrder);
  const isActive = body.isActive ? 1 : 0;
  const isFeatured = body.isFeatured ? 1 : 0;

  if (metaTitle.length > 120 || metaDescription.length > 320) {
    return NextResponse.json({ success: false, message: 'Category metadata is too long.' }, { status: 400, headers: noStore });
  }
  if (!['all', 'winter', 'summer', 'eid', 'wedding'].includes(seasonalVisibility)) {
    return NextResponse.json({ success: false, message: 'Invalid seasonal visibility.' }, { status: 400, headers: noStore });
  }

  let parentId: string | null = current.parent_id ? String(current.parent_id) : null;
  if ('parentId' in body) {
    const requestedParent = field('parentId') || null;
    if (requestedParent === id) {
      return NextResponse.json({ success: false, message: 'A category cannot be its own parent.' }, { status: 400, headers: noStore });
    }
    if (requestedParent) {
      const parent = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [requestedParent]);
      if (!parent || parent.parent_id || (current.parent_id === null && get('SELECT 1 FROM categories WHERE parent_id = ?', [id]))) {
        return NextResponse.json({ success: false, message: 'Only subcategories can move between main departments.' }, { status: 400, headers: noStore });
      }
    }
    parentId = requestedParent;
  }

  const oldPath = canonicalPath(current);
  run(
    `UPDATE categories
     SET name = ?, slug = ?, parent_id = ?, short_description = ?, description = ?,
         banner_text = ?, emoji = ?, image_url = ?, banner_image_url = ?,
         meta_title = ?, meta_description = ?, is_featured = ?, seasonal_visibility = ?,
         sort_order = ?, is_active = ?
     WHERE id = ?`,
    [
      name,
      slug,
      parentId,
      shortDescription || null,
      description || null,
      bannerText || null,
      emoji || null,
      imageUrl || null,
      bannerImageUrl || null,
      metaTitle || null,
      metaDescription || null,
      isFeatured,
      seasonalVisibility,
      Number.isFinite(sortOrder) ? Math.min(Math.max(sortOrder, 0), 999) : Number(current.sort_order),
      isActive,
      id,
    ]
  );

  const updated = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id])!;
  const newPath = canonicalPath(updated);
  if (oldPath !== newPath) {
    addRedirect(oldPath, newPath);
    addRedirect(`/category/${current.slug}`, newPath);
  }

  logAdminAction({
    userId: auth.user.id,
    action: 'category.update',
    entityType: 'category',
    entityId: id,
    details: { from: oldPath, to: newPath, name },
    ip: getClientIp(request),
  });

  return NextResponse.json({ success: true, message: 'Category saved.', category: updated }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request);
  if ('response' in auth) return auth.response;

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // Empty body is allowed when the category has no products or children.
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const current = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
  if (!current) {
    return NextResponse.json({ success: false, message: 'Category not found.' }, { status: 404, headers: noStore });
  }

  const directProducts = Number(
    get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE category_id = ? AND deleted_at IS NULL', [id])?.n ?? 0
  );
  const children = Number(
    get<{ n: number }>('SELECT COUNT(*) AS n FROM categories WHERE parent_id = ?', [id])?.n ?? 0
  );

  const reassignTo = typeof body.reassignTo === 'string' ? body.reassignTo.trim() : '';
  if ((directProducts > 0 || children > 0) && !reassignTo) {
    return NextResponse.json(
      {
        success: false,
        message: 'Choose a replacement category to reassign products and subcategories before deleting.',
        directProducts,
        children,
      },
      { status: 409, headers: noStore }
    );
  }

  let target: Record<string, unknown> | undefined;
  if (reassignTo) {
    if (reassignTo === id) {
      return NextResponse.json({ success: false, message: 'A category cannot replace itself.' }, { status: 400, headers: noStore });
    }
    target = get<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [reassignTo]);
    if (!target) {
      return NextResponse.json({ success: false, message: 'Replacement category not found.' }, { status: 400, headers: noStore });
    }
  }

  const oldPath = canonicalPath(current);
  const newPath = target ? canonicalPath(target) : '/shop';
  const replacementId = target ? String(target.id) : null;
  const replacementParentId = target?.parent_id ? String(target.parent_id) : null;

  transaction(() => {
    if (replacementId) {
      run('UPDATE products SET category_id = ? WHERE category_id = ?', [replacementId, id]);
      // Subcategories can only be nested under a main department.
      run('UPDATE categories SET parent_id = ? WHERE parent_id = ?', [replacementParentId, id]);
    }
    run('DELETE FROM category_faqs WHERE category_id = ?', [id]);
    run('DELETE FROM categories WHERE id = ?', [id]);
    addRedirect(oldPath, newPath);
    addRedirect(`/category/${current.slug}`, newPath);
  });

  logAdminAction({
    userId: auth.user.id,
    action: 'category.delete',
    entityType: 'category',
    entityId: id,
    details: { name: current.name, reassignTo: target?.id ?? null, oldPath, newPath },
    ip: getClientIp(request),
  });

  return NextResponse.json(
    {
      success: true,
      message: 'Category deleted and old URLs redirected.',
      reassignedProducts: target ? directProducts : 0,
    },
    { headers: noStore }
  );
}
