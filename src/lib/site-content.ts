import { randomUUID } from 'node:crypto';
import { all, get, run } from '@/lib/db';
import type { Banner, HomeContentSettings, Product } from '@/types';
import { getFeaturedProducts, getNewArrivals, getProductById } from '@/lib/products';

const DEFAULT_META_TITLE = "Women's Online Shopping Pakistan – Clothes, Beauty & Jewellery";
const DEFAULT_META_DESCRIPTION =
  "Shop women's clothing, stylish dresses, makeup, jewellery, handbags, undergarments and accessories online in Pakistan. Explore the latest fashion and buy your favourites today.";

function parseJsonIds(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function settingNumber(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function mapBanner(row: Record<string, unknown>): Banner {
  return {
    id: String(row.id),
    slot: String(row.slot),
    title: (row.title as string) ?? null,
    subtitle: (row.subtitle as string) ?? null,
    ctaLabel: (row.cta_label as string) ?? null,
    destinationUrl: (row.destination_url as string) ?? null,
    imageUrl: (row.image_url as string) ?? null,
    mobileImageUrl: (row.mobile_image_url as string) ?? null,
    altText: (row.alt_text as string) ?? null,
    isActive: Boolean(row.is_active),
    updatedAt: String(row.updated_at),
  };
}

export function getSiteSettings(): HomeContentSettings {
  let rows: Array<{ key: string; value: string }> = [];
  try {
    rows = all<{ key: string; value: string }>('SELECT key, value FROM site_settings');
  } catch (error) {
    console.error('Unable to read site_settings; using defaults.', error);
  }
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    metaTitle: map.get('meta_title') || DEFAULT_META_TITLE,
    metaDescription: map.get('meta_description') || DEFAULT_META_DESCRIPTION,
    featuredLimit: settingNumber(map.get('featured_limit'), 16, 1, 16),
    featuredProductIds: parseJsonIds(map.get('featured_product_ids')),
    newArrivalsEnabled: map.get('new_arrivals_enabled') !== '0',
    newArrivalsMode: map.get('new_arrivals_mode') === 'manual' ? 'manual' : 'automatic',
    newArrivalsLimit: settingNumber(map.get('new_arrivals_limit'), 12, 1, 12),
    newArrivalProductIds: parseJsonIds(map.get('new_arrival_product_ids')),
  };
}

export function upsertSetting(key: string, value: string): void {
  run(
    `INSERT INTO site_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    [key, value]
  );
}

function curatedProducts(ids: string[], limit: number): Product[] {
  const products: Product[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const product = getProductById(id);
    if (product) products.push(product);
    if (products.length >= limit) break;
  }
  return products;
}

function fillProducts(products: Product[], fallback: Product[], limit: number): Product[] {
  const seen = new Set(products.map((product) => product.id));
  for (const product of fallback) {
    if (seen.has(product.id)) continue;
    products.push(product);
    seen.add(product.id);
    if (products.length >= limit) break;
  }
  return products.slice(0, limit);
}

export function getHomeFeaturedProducts(): Product[] {
  const settings = getSiteSettings();
  const selected = curatedProducts(settings.featuredProductIds, settings.featuredLimit);
  if (selected.length > 0) {
    return fillProducts(selected, getFeaturedProducts(16), settings.featuredLimit);
  }
  return getFeaturedProducts(settings.featuredLimit);
}

export function getHomeNewArrivals(): Product[] {
  const settings = getSiteSettings();
  if (!settings.newArrivalsEnabled) return [];
  const fallback = getNewArrivals(settings.newArrivalsLimit);
  if (settings.newArrivalsMode !== 'manual') return fallback;
  const selected = curatedProducts(settings.newArrivalProductIds, settings.newArrivalsLimit);
  if (selected.length === 0) return fallback;
  return fillProducts(selected, fallback, settings.newArrivalsLimit);
}

export function getActiveBanner(slot: string): Banner | null {
  try {
    const row = get<Record<string, unknown>>(
      'SELECT * FROM home_banners WHERE slot = ? AND is_active = 1',
      [slot]
    );
    return row ? mapBanner(row) : null;
  } catch (error) {
    console.error('Unable to read home_banners; hiding banner.', error);
    return null;
  }
}

export function listBanners(): Banner[] {
  try {
    return all<Record<string, unknown>>('SELECT * FROM home_banners ORDER BY slot').map(mapBanner);
  } catch (error) {
    console.error('Unable to read home_banners; returning empty list.', error);
    return [];
  }
}

export interface BannerInput {
  id?: string;
  slot: string;
  title?: string | null;
  subtitle?: string | null;
  ctaLabel?: string | null;
  destinationUrl?: string | null;
  imageUrl?: string | null;
  mobileImageUrl?: string | null;
  altText?: string | null;
  isActive: boolean;
}

function cleanUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function saveBanner(input: BannerInput): Banner {
  const id = input.id || randomUUID();
  const values = [
    input.title?.trim() || null,
    input.subtitle?.trim() || null,
    input.ctaLabel?.trim() || null,
    cleanUrl(input.destinationUrl),
    cleanUrl(input.imageUrl),
    cleanUrl(input.mobileImageUrl),
    input.altText?.trim() || 'Ruby\'s.pk promotional banner',
    input.isActive ? 1 : 0,
  ];

  run(
    `INSERT INTO home_banners
       (id, slot, title, subtitle, cta_label, destination_url, image_url, mobile_image_url, alt_text, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(slot) DO UPDATE SET
       title = excluded.title,
       subtitle = excluded.subtitle,
       cta_label = excluded.cta_label,
       destination_url = excluded.destination_url,
       image_url = excluded.image_url,
       mobile_image_url = excluded.mobile_image_url,
       alt_text = excluded.alt_text,
       is_active = excluded.is_active,
       updated_at = datetime('now')`,
    [id, input.slot, ...values]
  );

  const row = get<Record<string, unknown>>('SELECT * FROM home_banners WHERE slot = ?', [input.slot])!;
  return mapBanner(row);
}
