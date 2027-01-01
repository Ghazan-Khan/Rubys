import { all, count, get, run } from '@/lib/db';
import type { BlogPost, Category, Product, Review } from '@/types';
import { randomUUID } from 'node:crypto';

type Row = Record<string, unknown>;

/**
 * Storefront catalog reads must never turn a transient SQLite or migration
 * problem into an HTTP 500. Log the failure and return a safe empty result.
 */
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

export function mapProduct(row: Row): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    sku: String(row.sku),
    description: (row.description as string) ?? null,
    shortDescription: (row.short_description as string) ?? null,
    price: Number(row.price),
    salePrice: row.sale_price == null ? null : Number(row.sale_price),
    costPrice: row.cost_price == null ? null : Number(row.cost_price),
    categoryId: (row.category_id as string) ?? null,
    categoryName: (row.category_name as string) ?? null,
    categorySlug: (row.category_slug as string) ?? null,
    categoryHref: (row.category_href as string) ?? null,
    brand: (row.brand as string) ?? null,
    stockQuantity: Number(row.stock_quantity),
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    emoji: (row.emoji as string) ?? null,
    imageUrl: (row.image_url as string) ?? null,
    badge: (row.badge as string) ?? null,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    soldCount: Number(row.sold_count),
    metaTitle: (row.meta_title as string) ?? null,
    metaDescription: (row.meta_description as string) ?? null,
    createdAt: String(row.created_at),
  };
}

function mapCategory(row: Row): Category {
  return {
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
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order),
    productCount: row.product_count == null ? undefined : Number(row.product_count),
    directProductCount: row.direct_product_count == null ? undefined : Number(row.direct_product_count),
  };
}

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug,
         parent.slug AS parent_slug,
         CASE
           WHEN c.id IS NULL OR c.is_active = 0 OR (parent.id IS NOT NULL AND parent.is_active = 0) THEN '/shop'
           WHEN parent.slug IS NOT NULL THEN '/' || parent.slug || '/' || c.slug
           ELSE '/' || c.slug
         END AS category_href
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories parent ON parent.id = c.parent_id
`;

/** Active main departments with product counts aggregated across their subcategories. */
export function getCategories(): Category[] {
  return safeAll(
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
        WHERE c.is_active = 1 AND c.parent_id IS NULL
        ORDER BY c.sort_order ASC, c.name ASC
      `).map((row) => mapCategory({ ...row, product_count: Number(row.direct_product_count) + Number(row.sub_product_count) })),
    'categories; using empty navigation'
  );
}

export function getCategoryBySlug(slug: string): Category | null {
  const row = safeGet(
    () =>
      get<Row>(`
        SELECT c.*, COUNT(p.id) AS product_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND p.deleted_at IS NULL
        WHERE c.slug = ? AND c.is_active = 1
        GROUP BY c.id
      `, [slug]),
    'category'
  );
  return row ? mapCategory(row) : null;
}

export interface ProductFilters {
  query?: string;
  searchTerms?: string[];
  category?: string;
  parentCategoryId?: string;
  attributes?: Record<string, string>;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  onSale?: boolean;
  brand?: string;
  limit?: number;
  offset?: number;
  inStockOnly?: boolean;
}

function buildProductWhere(filters: ProductFilters): { where: string; params: (string | number)[] } {
  const conditions: string[] = [
    'p.is_active = 1',
    'p.deleted_at IS NULL',
    // Products parked in inactive (archived) categories stay reachable by direct
    // product URL but are hidden from the shop, search, sale and home listings.
    '(c.id IS NULL OR c.is_active = 1)',
  ];
  const params: (string | number)[] = [];

  const terms = filters.searchTerms?.length
    ? filters.searchTerms
    : filters.query?.trim()
      ? [filters.query.trim()]
      : [];

  if (terms.length > 0) {
    const searchConditions: string[] = [];
    for (const term of terms) {
      const like = `%${term}%`;
      searchConditions.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR c.name LIKE ?)');
      params.push(like, like, like, like, like);
    }
    conditions.push(`(${searchConditions.join(' OR ')})`);
  }
  if (filters.category) {
    conditions.push('c.slug = ?');
    params.push(filters.category);
  }
  if (filters.parentCategoryId) {
    conditions.push('(c.id = ? OR c.parent_id = ?)');
    params.push(filters.parentCategoryId, filters.parentCategoryId);
  }
  for (const [key, value] of Object.entries(filters.attributes ?? {})) {
    if (!key || !value) continue;
    // Structured attributes live in supplier descriptions as "Key: Value" pairs.
    conditions.push(`p.description LIKE ?`);
    params.push(`%${key}: %${value}%`);
  }
  if (typeof filters.minPrice === 'number' && Number.isFinite(filters.minPrice)) {
    conditions.push('COALESCE(NULLIF(p.sale_price, 0), p.price) >= ?');
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === 'number' && Number.isFinite(filters.maxPrice)) {
    conditions.push('COALESCE(NULLIF(p.sale_price, 0), p.price) <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.featured) conditions.push('p.is_featured = 1');
  if (filters.brand) {
    conditions.push('p.brand = ?');
    params.push(filters.brand);
  }
  if (filters.onSale) conditions.push('p.sale_price IS NOT NULL AND p.sale_price > 0 AND p.sale_price < p.price');
  if (filters.inStockOnly) conditions.push('p.stock_quantity > 0');

  return { where: `WHERE ${conditions.join(' AND ')}`, params };
}

function orderBy(sort?: string): string {
  switch (sort) {
    case 'price-asc':
      return 'COALESCE(NULLIF(p.sale_price, 0), p.price) ASC';
    case 'price-desc':
      return 'COALESCE(NULLIF(p.sale_price, 0), p.price) DESC';
    case 'popular':
      // Popularity uses real units sold from orders that were not cancelled or returned.
      return `(SELECT COALESCE(SUM(oi.quantity), 0)
               FROM order_items oi JOIN orders o ON o.id = oi.order_id
               WHERE oi.product_id = p.id AND o.status NOT IN ('cancelled', 'returned', 'refunded')) DESC, p.created_at DESC`;
    case 'newest':
      return 'p.created_at DESC';
    case 'rating':
      return 'p.rating DESC, p.review_count DESC';
    case 'name':
      return 'p.name ASC';
    default:
      return 'p.is_featured DESC, p.sold_count DESC, p.created_at DESC';
  }
}

export function getProducts(filters: ProductFilters = {}): Product[] {
  const { where, params } = buildProductWhere(filters);
  const limit = Math.min(Math.max(filters.limit ?? 24, 1), 60);
  const offset = Math.max(filters.offset ?? 0, 0);
  return safeAll(
    () =>
      all<Row>(
        `${PRODUCT_SELECT} ${where} ORDER BY ${orderBy(filters.sort)} LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      ).map(mapProduct),
    'products'
  );
}

export function countProducts(filters: ProductFilters = {}): number {
  const { where, params } = buildProductWhere(filters);
  try {
    return count(
      `SELECT COUNT(*) AS n FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where}`,
      params
    );
  } catch (error) {
    console.error('Unable to count products:', error);
    return 0;
  }
}

export function getProductBySlug(slug: string): Product | null {
  const row = safeGet(
    () => get<Row>(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.is_active = 1 AND p.deleted_at IS NULL`, [slug]),
    'product'
  );
  return row ? mapProduct(row) : null;
}

export function getProductById(id: string): Product | null {
  const row = safeGet(
    () => get<Row>(`${PRODUCT_SELECT} WHERE p.id = ? AND p.is_active = 1 AND p.deleted_at IS NULL`, [id]),
    'product'
  );
  return row ? mapProduct(row) : null;
}

export function getFeaturedProducts(limit = 8): Product[] {
  return getProducts({ featured: true, limit, sort: 'featured' });
}

export function getNewArrivals(limit = 4): Product[] {
  return getProducts({ limit, sort: 'newest' });
}

export function getRelatedProducts(categoryId: string | null, excludeId: string, limit = 4): Product[] {
  if (!categoryId) return getProducts({ limit, sort: 'rating' });
  return safeAll(
    () =>
      all<Row>(
        `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.deleted_at IS NULL AND p.category_id = ? AND p.id != ? ORDER BY p.rating DESC LIMIT ?`,
        [categoryId, excludeId, limit]
      ).map(mapProduct),
    'related products'
  );
}

/** True when another active product shares the same SEO title or meta description. */
export function getProductMetaDuplicates(product: {
  id: string;
  name: string;
  metaTitle: string | null;
  metaDescription: string | null;
}): { duplicateTitle: boolean; duplicateDescription: boolean } {
  const titleKey = (product.metaTitle || product.name || '').trim();
  const titleRow = safeGet(
    () =>
      get<Row>(
        `SELECT COUNT(*) AS n FROM products
         WHERE deleted_at IS NULL AND id != ?
           AND TRIM(COALESCE(NULLIF(meta_title, ''), name)) = ? COLLATE NOCASE`,
        [product.id, titleKey]
      ),
    'duplicate product title'
  );
  const descriptionKey = (product.metaDescription || '').trim();
  const descriptionRow = descriptionKey
    ? safeGet(
        () =>
          get<Row>(
            `SELECT COUNT(*) AS n FROM products
             WHERE deleted_at IS NULL AND id != ? AND TRIM(meta_description) = ?`,
            [product.id, descriptionKey]
          ),
        'duplicate product description'
      )
    : undefined;
  return {
    duplicateTitle: Number(titleRow?.n ?? 0) > 0,
    duplicateDescription: Number(descriptionRow?.n ?? 0) > 0,
  };
}

export interface ProductImage {
  url: string;
  alt: string | null;
}

/** Gallery images for a product, primary first. Falls back to the main image_url. */
export function getProductImages(productId: string, fallbackUrl?: string | null, fallbackAlt?: string): ProductImage[] {
  const rows = safeAll(
    () =>
      all<Row>(
        'SELECT image_url, alt_text FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
        [productId]
      ),
    'product images'
  );
  const images = rows
    .map((row) => ({ url: String(row.image_url), alt: (row.alt_text as string) ?? null }))
    .filter((image) => image.url);
  if (images.length > 0) return images;
  return fallbackUrl ? [{ url: fallbackUrl, alt: fallbackAlt ?? null }] : [];
}

/**
 * Products that appear together with this product in real orders.
 * Cancelled, returned and refunded orders are ignored. Empty when there is no history.
 */
export function getFrequentlyBoughtTogether(productId: string, limit = 3): Product[] {
  return safeAll(
    () =>
      all<Row>(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                parent.slug AS parent_slug,
                CASE WHEN parent.slug IS NOT NULL
                     THEN '/' || parent.slug || '/' || c.slug
                     ELSE '/' || c.slug END AS category_href,
                COUNT(DISTINCT oi2.order_id) AS together_count
         FROM order_items oi1
         JOIN orders o ON o.id = oi1.order_id
         JOIN order_items oi2 ON oi2.order_id = oi1.order_id AND oi2.product_id != oi1.product_id
         JOIN products p ON p.id = oi2.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent ON parent.id = c.parent_id
         WHERE oi1.product_id = ?
           AND o.status NOT IN ('cancelled', 'returned', 'refunded')
           AND p.is_active = 1 AND p.deleted_at IS NULL
           AND (c.id IS NULL OR c.is_active = 1)
         GROUP BY p.id
         ORDER BY together_count DESC, p.created_at DESC
         LIMIT ?`,
        [productId, limit]
      ).map(mapProduct),
    'frequently bought together'
  );
}

export interface RecentReview extends Review {
  productName: string;
  productSlug: string;
}

/** Latest approved reviews on published products, for the storefront home page. */
export function getRecentReviews(limit = 3): RecentReview[] {
  return safeAll(
    () =>
      all<Row>(
        `SELECT r.*, p.name AS product_name, p.slug AS product_slug
         FROM reviews r
         JOIN products p ON p.id = r.product_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE r.is_approved = 1 AND p.is_active = 1 AND p.deleted_at IS NULL
           AND (c.id IS NULL OR c.is_active = 1)
         ORDER BY r.created_at DESC
         LIMIT ?`,
        [limit]
      ).map((row) => ({
        id: String(row.id),
        productId: String(row.product_id),
        userId: (row.user_id as string) ?? null,
        authorName: String(row.author_name),
        rating: Number(row.rating),
        title: (row.title as string) ?? null,
        comment: (row.comment as string) ?? null,
        isApproved: Boolean(row.is_approved),
        createdAt: String(row.created_at),
        productName: String(row.product_name),
        productSlug: String(row.product_slug),
      })),
    'recent reviews'
  );
}

export function getProductSlugs(): Array<{ slug: string; updatedAt: string }> {
  return safeAll(
    () =>
      all<Row>('SELECT slug, updated_at FROM products WHERE is_active = 1 AND deleted_at IS NULL').map(
        (row) => ({ slug: String(row.slug), updatedAt: String(row.updated_at) })
      ),
    'product slugs'
  );
}

export function getReviews(productId: string, limit = 20): Review[] {
  return safeAll(
    () =>
      all<Row>(
        `SELECT * FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC LIMIT ?`,
        [productId, limit]
      ).map((row) => ({
        id: String(row.id),
        productId: String(row.product_id),
        userId: (row.user_id as string) ?? null,
        authorName: String(row.author_name),
        rating: Number(row.rating),
        title: (row.title as string) ?? null,
        comment: (row.comment as string) ?? null,
        isApproved: Boolean(row.is_approved),
        createdAt: String(row.created_at),
      })),
    'reviews'
  );
}

export function getReviewStats(productId: string): { average: number; total: number; distribution: number[] } {
  const rows = safeAll(
    () =>
      all<{ rating: number; n: number }>(
        `SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = ? AND is_approved = 1 GROUP BY rating`,
        [productId]
      ),
    'review stats'
  );
  const distribution = [0, 0, 0, 0, 0];
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    distribution[Number(row.rating) - 1] = Number(row.n);
    total += Number(row.n);
    sum += Number(row.rating) * Number(row.n);
  }
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, total, distribution };
}

export function addReview(input: {
  productId: string;
  userId: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment?: string;
}): Review {
  const id = randomUUID();
  run(
    `INSERT INTO reviews (id, product_id, user_id, author_name, rating, title, comment, is_approved)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      id,
      input.productId,
      input.userId,
      input.authorName,
      input.rating,
      input.title?.trim() || null,
      input.comment?.trim() || null,
    ]
  );

  const stats = get<{ avg_rating: number | null; n: number }>(
    `SELECT AVG(rating) AS avg_rating, COUNT(*) AS n FROM reviews WHERE product_id = ? AND is_approved = 1`,
    [input.productId]
  );
  run('UPDATE products SET rating = ?, review_count = ? WHERE id = ?', [
    Math.round(Number(stats?.avg_rating ?? 0) * 10) / 10,
    Number(stats?.n ?? 0),
    input.productId,
  ]);

  const row = get<Row>('SELECT * FROM reviews WHERE id = ?', [id])!;
  return {
    id: String(row.id),
    productId: String(row.product_id),
    userId: (row.user_id as string) ?? null,
    authorName: String(row.author_name),
    rating: Number(row.rating),
    title: (row.title as string) ?? null,
    comment: (row.comment as string) ?? null,
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
  };
}

export function getBlogPosts(limit = 20, category?: string | null): BlogPost[] {
  return safeAll(
    () =>
      all<Row>(
        category
          ? `SELECT * FROM blog_posts WHERE status = 'published' AND category = ? COLLATE NOCASE ORDER BY published_at DESC, created_at DESC LIMIT ?`
          : `SELECT * FROM blog_posts WHERE status = 'published' ORDER BY published_at DESC, created_at DESC LIMIT ?`,
        category ? [category, limit] : [limit]
      ).map(mapBlogPost),
    'blog posts'
  );
}

export function getBlogPostBySlug(slug: string): BlogPost | null {
  const row = safeGet(
    () => get<Row>(`SELECT * FROM blog_posts WHERE slug = ? AND status = 'published'`, [slug]),
    'blog post'
  );
  if (!row) return null;
  try {
    run('UPDATE blog_posts SET views = views + 1 WHERE id = ?', [String(row.id)]);
  } catch (error) {
    console.error('Unable to update blog post views:', error);
  }
  return mapBlogPost(row);
}

export function getBlogSlugs(): Array<{ slug: string; updatedAt: string | null }> {
  return safeAll(
    () =>
      all<Row>(`SELECT slug, COALESCE(updated_at, published_at, created_at) AS updated_at FROM blog_posts WHERE status = 'published'`).map(
        (row) => ({ slug: String(row.slug), updatedAt: (row.updated_at as string) ?? null })
      ),
    'blog slugs'
  );
}

function mapBlogPost(row: Row): BlogPost {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: (row.excerpt as string) ?? null,
    content: String(row.content),
    emoji: (row.emoji as string) ?? null,
    featuredImage: (row.featured_image as string) ?? null,
    authorName: (row.author_name as string) ?? null,
    category: (row.category as string) ?? null,
    status: String(row.status),
    publishedAt: (row.published_at as string) ?? null,
    views: Number(row.views),
    createdAt: String(row.created_at),
  };
}
