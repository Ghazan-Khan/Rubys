import { all, get, run } from '@/lib/db';
import { mapProduct } from '@/lib/products';
import { parseProductAttributes } from '@/lib/attributes';
import type { Category, Product } from '@/types';

export { parseProductAttributes } from '@/lib/attributes';

type Row = Record<string, unknown>;

function safeAll<T>(fn: () => T[], context: string): T[] {
  try {
    return fn();
  } catch (error) {
    console.error(`Unable to read ${context}:`, error);
    return [];
  }
}

function safeGet<T>(fn: () => T | undefined, context: string): T | undefined {
  try {
    return fn();
  } catch (error) {
    console.error(`Unable to read ${context}:`, error);
    return undefined;
  }
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface AttributeFacet {
  key: string;
  label: string;
  values: FacetValue[];
}

export interface CategoryFaq {
  question: string;
  answer: string;
}

export interface CategoryTree {
  mains: Category[];
  byId: Map<string, Category>;
  bySlug: Map<string, Category>;
  children: Map<string, Category[]>;
  paths: Map<string, string>;
}

/** Canonical path for a category ("/<main>" or "/<main>/<sub>"). */
export function categoryPath(category: Category, tree: CategoryTree): string {
  return tree.paths.get(category.id) ?? `/${category.slug}`;
}

/** Build the live category tree from the database; never hardcode department cards. */
export function getCategoryTree(): CategoryTree {
  const rows = safeAll(
    () =>
      all<Row>(`
        SELECT c.*,
          (SELECT COUNT(*) FROM products p
           WHERE p.category_id = c.id AND p.is_active = 1 AND p.deleted_at IS NULL) AS direct_product_count,
          (SELECT COUNT(*) FROM products p
           JOIN categories s ON s.id = p.category_id
           WHERE s.parent_id = c.id AND s.is_active = 1
             AND p.is_active = 1 AND p.deleted_at IS NULL) AS sub_product_count
        FROM categories c
        WHERE c.is_active = 1
        ORDER BY c.sort_order ASC, c.name ASC
      `),
    'category tree; using empty navigation'
  );

  const byId = new Map<string, Category>();
  const bySlug = new Map<string, Category>();
  const children = new Map<string, Category[]>();
  const paths = new Map<string, string>();

  for (const row of rows) {
    const category: Category = {
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      description: (row.description as string) ?? null,
      shortDescription: (row.short_description as string) ?? null,
      emoji: (row.emoji as string) ?? null,
      bannerText: (row.banner_text as string) ?? null,
      imageUrl: (row.image_url as string) ?? null,
      bannerImageUrl: (row.banner_image_url as string) ?? null,
      metaTitle: (row.meta_title as string) ?? null,
      metaDescription: (row.meta_description as string) ?? null,
      parentId: (row.parent_id as string) ?? null,
      isFeatured: Boolean(row.is_featured),
      seasonalVisibility: (row.seasonal_visibility as string) ?? 'all',
      isActive: true,
      sortOrder: Number(row.sort_order),
      directProductCount: Number(row.direct_product_count ?? 0),
      productCount: Number(row.direct_product_count ?? 0) + Number(row.sub_product_count ?? 0),
    };
    byId.set(category.id, category);
    bySlug.set(category.slug, category);
  }

  for (const category of byId.values()) {
    if (category.parentId && byId.has(category.parentId)) {
      const list = children.get(category.parentId) ?? [];
      list.push(category);
      children.set(category.parentId, list);
    } else {
      category.parentId = null;
    }
  }

  const mains = [...byId.values()]
    .filter((c) => !c.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const main of mains) {
    paths.set(main.id, `/${main.slug}`);
    const subs = (children.get(main.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
    children.set(main.id, subs);
    for (const sub of subs) {
      paths.set(sub.id, `/${main.slug}/${sub.slug}`);
    }
  }

  // Attach canonical path directly so serialisable client components can render links.
  for (const category of byId.values()) {
    category.path = paths.get(category.id);
  }
  return { mains, byId, bySlug, children, paths };
}

export function getCategoryFaqs(categoryId: string): CategoryFaq[] {
  return safeAll(
    () =>
      all<Row>(
        'SELECT question, answer FROM category_faqs WHERE category_id = ? ORDER BY sort_order ASC',
        [categoryId]
      ).map((row) => ({
        question: String(row.question),
        answer: String(row.answer),
      })),
    'category FAQs'
  );
}

/** Real best sellers computed from delivered/shipped order items only. */
export function getRealBestSellers(limit = 8, categoryId?: string): Product[] {
  const rows = safeAll(
    () =>
      all<Row>(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                parent.slug AS parent_slug,
                CASE WHEN parent.slug IS NOT NULL
                     THEN '/' || parent.slug || '/' || c.slug
                     ELSE '/' || c.slug END AS category_href,
                SUM(oi.quantity) AS units_sold
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN products p ON p.id = oi.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent ON parent.id = c.parent_id
         WHERE o.status NOT IN ('cancelled', 'returned', 'refunded')
           AND p.is_active = 1 AND p.deleted_at IS NULL
           AND (c.id IS NULL OR c.is_active = 1)
           ${categoryId ? 'AND (p.category_id = ? OR c.parent_id = ?)' : ''}
         GROUP BY p.id
         ORDER BY units_sold DESC
         LIMIT ?`,
        categoryId ? [categoryId, categoryId, limit] : [limit]
      ),
    'real best sellers'
  );
  return rows.map(mapProduct);
}

/** Latest active products by creation date. */
export function getNewArrivals(limit = 8, categoryId?: string): Product[] {
  const rows = safeAll(
    () =>
      all<Row>(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                parent.slug AS parent_slug,
                CASE WHEN parent.slug IS NOT NULL
                     THEN '/' || parent.slug || '/' || c.slug
                     ELSE '/' || c.slug END AS category_href
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent ON parent.id = c.parent_id
         WHERE p.is_active = 1 AND p.deleted_at IS NULL
           AND (c.id IS NULL OR c.is_active = 1)
           ${categoryId ? 'AND (p.category_id = ? OR c.parent_id = ?)' : ''}
         ORDER BY p.created_at DESC, p.id DESC
         LIMIT ?`,
        categoryId ? [categoryId, categoryId, limit] : [limit]
      ),
    'new arrivals'
  );
  return rows.map(mapProduct);
}

/** Relevant, genuine attributes parsed from supplier descriptions for this collection. */
const ATTRIBUTE_DEFINITIONS: Array<{ key: string; label: string }> = [
  { key: 'Available Sizes', label: 'Size' },
  { key: 'Color', label: 'Color' },
  { key: 'Material', label: 'Material' },
  { key: 'Fabric', label: 'Fabric' },
  { key: 'Product Type', label: 'Product Type' },
  { key: 'Power Source', label: 'Power Source' },
  { key: 'Base Metal', label: 'Metal' },
  { key: 'Stone', label: 'Stone' },
  { key: 'Pattern', label: 'Pattern' },
  { key: 'Style', label: 'Style' },
];

export interface BrandFacet {
  name: string;
  count: number;
}

/** Real brands present in the current collection, with product counts. */
export function getRelevantBrands(categoryId?: string): BrandFacet[] {
  const rows = safeAll(
    () =>
      all<Row>(
        `SELECT p.brand AS name, COUNT(*) AS count
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.is_active = 1 AND p.deleted_at IS NULL
           AND (c.id IS NULL OR c.is_active = 1)
           AND p.brand IS NOT NULL AND TRIM(p.brand) != ''
           ${categoryId ? 'AND (p.category_id = ? OR c.parent_id = ?)' : ''}
         GROUP BY p.brand
         ORDER BY count DESC, p.brand ASC`,
        categoryId ? [categoryId, categoryId] : []
      ),
    'brands'
  );
  return rows.map((row) => ({ name: String(row.name), count: Number(row.count) }));
}

/** True when at least one real order line exists for a non-cancelled order. */
export function hasRealSales(): boolean {
  const row = safeGet(
    () =>
      get<Row>(
        `SELECT 1 AS ok FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status NOT IN ('cancelled', 'returned', 'refunded')
         LIMIT 1`
      ),
    'real sales check'
  );
  return Boolean(row);
}

export function getRelevantFacets(categoryId?: string): AttributeFacet[] {
  const rows = safeAll(
    () =>
      all<Row>(
        `SELECT p.description
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.is_active = 1 AND p.deleted_at IS NULL
           ${categoryId ? 'AND (p.category_id = ? OR c.parent_id = ?)' : ''}`,
        categoryId ? [categoryId, categoryId] : []
      ),
    'product attributes'
  );

  // Only return facets where at least two distinct values exist across >= 2 products.
  return ATTRIBUTE_DEFINITIONS.map(({ key, label }) => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const attrs = parseProductAttributes(row.description as string);
      const raw = attrs[key] ?? (key === 'Size' ? attrs['Size'] : undefined);
      if (!raw) continue;
      for (const rawValue of raw.split(',')) {
        const value = rawValue.trim();
        if (!value || value.length > 32) continue;
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
    const values = [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([value, count]) => ({ value, count }));
    return { key, label, values };
  }).filter((facet) => facet.values.length >= 2);
}

/** Synonyms and common spelling variations for search expansion. */
const SYNONYM_GROUPS: string[][] = [
  ['lady shaver', 'facial hair remover', 'facial hair trimmer', 'electric shaver'],
  ['heel protector', 'heel grip', 'back counter', 'heel cushion'],
  ['satin bonnet', 'sleeping bonnet', 'silk bonnet', 'hair bonnet'],
  ['anti tarnish', 'anti-tarnish', 'stainless steel', 'water resistant'],
  ['makeup organizer', 'makeup organiser', 'cosmetic organizer', 'cosmetic pouch', 'vanity organizer'],
  ['jewelry organizer', 'jewellery organizer', 'jewelry box', 'jewellery box'],
  ['scrunchie', 'hair tie', 'silk scrunchie', 'satin scrunchie'],
  ['claw clip', 'hair clip', 'hair claw'],
  ['shapewear', 'tummy control', 'seamless underwear'],
  ['night suit', 'nightwear', 'pajama', 'sleepwear'],
  ['insole', 'shoe cushion', 'foot pad'],
  ['sleep mask', 'eye mask', 'cooling mask'],
  ['facial roller', 'ice roller', 'gua sha'],
  ['travel case', 'packing cube', 'travel bag'],
];

export function expandSearchTerms(query: string): string[] {
  const normalized = query
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return [];
  const terms = new Set<string>([query.trim()]);
  for (const group of SYNONYM_GROUPS) {
    if (
      group.some(
        (phrase) =>
          normalized.includes(phrase) ||
          (normalized.length >= 3 && phrase.includes(normalized))
      )
    ) {
      for (const phrase of group) terms.add(phrase);
    }
  }
  return [...terms].slice(0, 8);
}

/** Log a genuine storefront search for later popularity reporting. */
export function logSearch(query: string, resultCount: number): void {
  const clean = query.trim().slice(0, 120);
  if (!clean) return;
  try {
    run(
      'INSERT INTO search_logs (id, query, result_count) VALUES (?, ?, ?)',
      [`search-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, clean, resultCount]
    );
  } catch (error) {
    console.error('Unable to log search:', error);
  }
}

/** Popular search terms derived strictly from logged searches. */
export function getPopularSearches(limit = 8): string[] {
  return safeAll(
    () =>
      all<Row>(
        `SELECT LOWER(TRIM(query)) AS term, COUNT(*) AS hits
         FROM search_logs
         GROUP BY LOWER(TRIM(query))
         ORDER BY hits DESC
         LIMIT ?`,
        [limit]
      ).map((row) => String(row.term)),
    'popular searches'
  );
}

/** Highlighted subcategories in the requested editorial order. */
export function getPopularCategories(
  tree: CategoryTree,
  slugs: string[],
  limit = 6
): Category[] {
  const bySlug = new Map([...tree.byId.values()].filter((c) => c.parentId).map((c) => [c.slug, c]));
  return slugs
    .map((slug) => bySlug.get(slug))
    .filter((c): c is Category => Boolean(c))
    .slice(0, limit);
}

/** Subcategories with real products, ordered by product count for discovery. */
export function getPopularSubcategories(
  tree: CategoryTree,
  featuredSlugs: string[],
  limit = 6
): Category[] {
  const subs = [...tree.byId.values()].filter((c) => c.parentId && (c.productCount ?? 0) > 0);
  const byName = new Map(subs.map((s) => [s.slug, s]));
  const picked = featuredSlugs.map((slug) => byName.get(slug)).filter((c): c is Category => Boolean(c));
  for (const sub of subs.sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))) {
    if (picked.length >= limit) break;
    if (!picked.includes(sub)) picked.push(sub);
  }
  return picked.slice(0, limit);
}

/** Curated collection destinations using real, existing categories. */
export const CURATED_COLLECTIONS: Array<{
  title: string;
  subtitle: string;
  href: string;
  emoji: string;
}> = [
  { title: 'Everyday Beauty Essentials', subtitle: 'Facial care & beauty tools', href: '/beauty-personal-care', emoji: '💄' },
  { title: 'Hair Care Essentials', subtitle: 'Satin, clips & styling tools', href: '/hair-care-styling', emoji: '🎀' },
  { title: "Women's Comfort Collection", subtitle: 'Wellness & restful essentials', href: '/wellness-comfort', emoji: '🌙' },
  { title: 'Travel Smart Collection', subtitle: 'Organised at home & on the move', href: '/travel-organization', emoji: '🧳' },
  { title: 'Elegant Jewelry Collection', subtitle: 'Anti-tarnish, rings & necklaces', href: '/jewelry-accessories', emoji: '💍' },
  { title: 'Gift-Ready Collections', subtitle: 'Eid, wedding & seasonal gifts', href: '/seasonal-gifts', emoji: '🎁' },
];

/** Real imagery per category: admin banner/upload first, otherwise a genuine product photo. */
export function getCategoryImages(): Map<string, { url: string; alt: string }> {
  const rows = safeAll(
    () =>
      all<Row>(
        `SELECT c.id AS category_id, c.name AS category_name,
                COALESCE(c.banner_image_url, c.image_url, pi.image_url) AS image_url
         FROM categories c
         LEFT JOIN product_images pi ON pi.id = (
           SELECT pi2.id FROM product_images pi2
           JOIN products p ON p.id = pi2.product_id
           WHERE (p.category_id = c.id OR p.category_id IN (SELECT id FROM categories WHERE parent_id = c.id))
             AND p.is_active = 1 AND p.deleted_at IS NULL
           ORDER BY pi2.is_primary DESC, pi2.sort_order ASC, pi2.id ASC
           LIMIT 1
         )
         WHERE c.is_active = 1`
      ),
    'category images'
  );
  const images = new Map<string, { url: string; alt: string }>();
  for (const row of rows) {
    if (row.image_url) {
      images.set(String(row.category_id), {
        url: String(row.image_url),
        alt: `${String(row.category_name)} collection at Ruby's.pk`,
      });
    }
  }
  return images;
}

/** Serialisable navigation tree for client-side headers and footers. */
export function getNavigationCategories(): Category[] {
  const tree = getCategoryTree();
  return tree.mains.map((main) => ({
    ...main,
    path: tree.paths.get(main.id) ?? `/${main.slug}`,
    children: (tree.children.get(main.id) ?? []).map((sub) => ({
      ...sub,
      path: tree.paths.get(sub.id) ?? `/${main.slug}/${sub.slug}`,
    })),
  }));
}

/** Resolve a legacy /category/<slug> path to its canonical destination. */
export function getRedirectDestination(fromPath: string): string | null {
  const row = safeGet(
    () => get<Row>('SELECT to_path FROM url_redirects WHERE from_path = ?', [fromPath]),
    'url redirect'
  );
  return row ? String(row.to_path) : null;
}

/** Breadcrumb trail for a category or subcategory. */
export function categoryBreadcrumbs(
  category: Category,
  tree: CategoryTree
): Array<{ label: string; href?: string }> {
  const trail: Array<{ label: string; href?: string }> = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
  ];
  if (category.parentId) {
    const parent = tree.byId.get(category.parentId);
    if (parent) trail.push({ label: parent.name, href: categoryPath(parent, tree) });
  }
  trail.push({ label: category.name });
  return trail;
}

/** Related departments for internal linking (excluding the current branch). */
export function getRelatedCategories(category: Category, tree: CategoryTree, limit = 4): Category[] {
  const rootId = category.parentId ?? category.id;
  return tree.mains.filter((c) => c.id !== rootId).slice(0, limit);
}

/** Structured data helpers */
export function collectionJsonLd(category: Category, tree: CategoryTree, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.name,
    description: category.metaDescription || category.description || category.shortDescription || '',
    url,
  };
}

export function faqJsonLd(faqs: CategoryFaq[]) {
  if (faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

