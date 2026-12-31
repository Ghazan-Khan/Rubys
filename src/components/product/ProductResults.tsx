import ProductCard from '@/components/product/ProductCard';
import ShopFilters from '@/components/product/ShopFilters';
import SortSelect from '@/components/product/SortSelect';
import Pagination from '@/components/ui/Pagination';
import type { AttributeFacet, BrandFacet } from '@/lib/catalog';
import type { Category, Product } from '@/types';
import Link from 'next/link';

interface ProductResultsProps {
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  categories: Category[];
  searchParams: Record<string, string | undefined>;
  basePath: string;
  activeCategory?: string;
  activeSubcategory?: string;
  hideCategories?: boolean;
  sort: string;
  facets?: AttributeFacet[];
  brands?: BrandFacet[];
  showPopularity?: boolean;
  subcategories?: Category[];
  alternatives?: Array<{ label: string; href: string }>;
  emptyTitle?: string;
  emptyDescription?: string;
}

export default function ProductResults({
  products,
  total,
  page,
  pageSize,
  categories,
  searchParams,
  basePath,
  activeCategory,
  activeSubcategory,
  hideCategories,
  sort,
  facets,
  brands,
  showPopularity = false,
  subcategories,
  alternatives,
  emptyTitle = 'Nothing matched those filters',
  emptyDescription = 'Try a different search term or clear the filters to see the full collection.',
}: ProductResultsProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ShopFilters
        categories={categories}
        activeCategory={activeCategory}
        activeSubcategory={activeSubcategory}
        hideCategories={hideCategories}
        facets={facets}
        brands={brands}
        subcategories={subcategories}
      />

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3">
          <p className="text-xs text-charcoal-500">
            {total > 0 ? (
              <>
                Showing <span className="font-semibold text-charcoal-800">{from}–{to}</span> of{' '}
                <span className="font-semibold text-charcoal-800">{total}</span> products
              </>
            ) : (
              'No products found'
            )}
          </p>
          <SortSelect value={sort} showPopularity={showPopularity} />
        </div>

        {products.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 py-16 text-center"
            role="status"
          >
            <p className="text-4xl" aria-hidden="true">🔍</p>
            <h2 className="mt-4 text-lg font-bold text-charcoal-900">{emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-charcoal-500">{emptyDescription}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link href={basePath} className="btn-primary text-sm">
                Clear filters
              </Link>
              <Link href="/shop" className="btn-secondary text-sm">
                Browse all products
              </Link>
            </div>
            {alternatives && alternatives.length > 0 && (
              <div className="mx-auto mt-8 max-w-lg border-t border-gray-200 pt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-charcoal-500">
                  Explore related collections
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {alternatives.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-charcoal-700 transition hover:border-ruby-300 hover:text-ruby-700"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination
              basePath={basePath}
              page={page}
              totalPages={totalPages}
              searchParams={searchParams}
            />
          </>
        )}
      </div>
    </div>
  );
}
