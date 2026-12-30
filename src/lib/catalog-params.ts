import type { ProductFilters } from '@/lib/products';
import { expandSearchTerms } from '@/lib/catalog';

export type RawParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export interface CatalogQueryState {
  filters: ProductFilters;
  sort: string;
  page: number;
  pageSize: number;
  searchParams: Record<string, string | undefined>;
  query: string;
}

const PAGE_SIZE = 12;
const VALID_SORTS = new Set(['featured', 'newest', 'price-asc', 'price-desc', 'rating', 'name', 'popular']);
const ATTRIBUTE_KEYS = new Set([
  'Available Sizes',
  'Color',
  'Material',
  'Fabric',
  'Product Type',
  'Power Source',
  'Base Metal',
  'Stone',
  'Pattern',
  'Style',
  'Size',
]);

function numberOrUndefined(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/** Parse public search params into safe, bounded catalog query options. */
export function parseCatalogParams(
  params: RawParams,
  scope?: { parentCategoryId?: string; category?: string }
): CatalogQueryState {
  const searchParams: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(params)) {
    const first = firstParam(value);
    if (first) searchParams[key] = first;
  }

  const query = (searchParams.q ?? '').trim().slice(0, 120);
  const sort = VALID_SORTS.has(searchParams.sort ?? '') ? (searchParams.sort as string) : 'featured';
  const parsedPage = Number(searchParams.page);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 100) : 1;

  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(searchParams)) {
    if (key.startsWith('attr_')) {
      const attrKey = key.slice(5);
      if (ATTRIBUTE_KEYS.has(attrKey) && value && value.length <= 60) {
        attributes[attrKey === 'Size' ? 'Available Sizes' : attrKey] = value;
      }
    }
  }

  const brand = (searchParams.brand ?? '').trim().slice(0, 60);

  const filters: ProductFilters = {
    parentCategoryId: scope?.parentCategoryId,
    category: scope?.category,
    brand: brand || undefined,
    query: query || undefined,
    searchTerms: query ? expandSearchTerms(query) : undefined,
    minPrice: numberOrUndefined(searchParams.min),
    maxPrice: numberOrUndefined(searchParams.max),
    onSale: searchParams.sale === '1',
    inStockOnly: searchParams.stock === 'in',
    sort,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
  };

  return { filters, sort, page, pageSize: PAGE_SIZE, searchParams, query };
}
