import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import ProductCard from '@/components/product/ProductCard';
import ProductResults from '@/components/product/ProductResults';
import CategoryArtwork from '@/components/catalog/CategoryArtwork';
import { parseCatalogParams, type RawParams } from '@/lib/catalog-params';
import {
  CURATED_COLLECTIONS,
  getCategoryImages,
  getCategoryTree,
  getNewArrivals,
  getPopularCategories,
  getPopularSearches,
  getRealBestSellers,
  getRelevantBrands,
  getRelevantFacets,
  hasRealSales,
  logSearch,
} from '@/lib/catalog';
import { countProducts, getProducts } from '@/lib/products';
import { SITE, WHATSAPP_URL } from '@/lib/constants';
import SearchTracker from '@/components/analytics/SearchTracker';
import TrackedWhatsAppLink from '@/components/analytics/TrackedWhatsAppLink';

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawParams> }): Promise<Metadata> {
  const state = parseCatalogParams(await searchParams);
  const isFiltered = Boolean(
    state.query ||
      state.searchParams.min ||
      state.searchParams.max ||
      state.searchParams.sale ||
      state.searchParams.stock ||
      state.searchParams.brand ||
      Object.keys(state.searchParams).some((key) => key.startsWith('attr_')) ||
      state.page > 1
  );

  return {
    title: state.query
      ? `Search results for “${state.query}”`
      : "Discover Your Everyday Essentials | Women's Lifestyle Store in Pakistan",
    description:
      "Explore beauty, comfort, fashion and lifestyle essentials thoughtfully selected for women in Pakistan. PKR pricing, Cash on Delivery where available and delivery across supported cities.",
    alternates: { canonical: '/shop' },
    // Filtered and search result views are thin duplicates of /shop and categories.
    ...(isFiltered ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: "Discover Your Everyday Essentials | Ruby's.pk",
      description:
        'Seven curated departments for beauty, wellness, jewellery, hair care, fashion, home essentials and gifting.',
      url: `${SITE.url}/shop`,
      siteName: SITE.name,
      images: [{ url: `${SITE.url}/images/logo-original.jpg`, alt: "Ruby's.pk" }],
    },
  };
}

const POPULAR_SLUGS = [
  'beauty-tools',
  'anti-tarnish-jewelry',
  'hair-accessories',
  'shapewear',
  'makeup-organizers',
  'winter-collection',
];

export default async function ShopPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const state = parseCatalogParams(raw);
  const tree = getCategoryTree();
  const images = getCategoryImages();
  const hasFilters = Boolean(
    state.query ||
      state.searchParams.min ||
      state.searchParams.max ||
      state.searchParams.sale ||
      state.searchParams.stock ||
      state.searchParams.brand ||
      Object.keys(state.searchParams).some((key) => key.startsWith('attr_')) ||
      state.sort !== 'featured' ||
      state.page > 1
  );

  if (hasFilters) {
    if (state.query) logSearch(state.query, countProducts(state.filters));
    const results = getProducts(state.filters);
    const total = countProducts(state.filters);
    const facets = getRelevantFacets();
    const brands = getRelevantBrands();
    const showPopularity = hasRealSales();

    return (
      <div className="min-h-screen bg-ivory">
        {state.query && <SearchTracker term={state.query} results={total} />}
        <PageHero
          eyebrow="Search & discover"
          title={state.query ? `Results for “${state.query}”` : 'Discover Your Everyday Essentials'}
          description="Explore beauty, comfort, fashion and lifestyle essentials thoughtfully selected for women in Pakistan."
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'Shop', href: '/shop' }, { label: state.query ? 'Search results' : 'All products' }]} />
          <h2 className="sr-only">{state.query ? `Search results for ${state.query}` : 'Filtered products'}</h2>
          <ProductResults
            products={results}
            total={total}
            page={state.page}
            pageSize={state.pageSize}
            categories={tree.mains}
            searchParams={state.searchParams}
            basePath="/shop"
            sort={state.sort}
            facets={facets}
            brands={brands}
            showPopularity={showPopularity}
            subcategories={[...tree.byId.values()].filter((c) => c.parentId && (c.productCount ?? 0) > 0)}
            alternatives={
              getPopularSearches(6).map((term) => ({
                label: term,
                href: `/shop?q=${encodeURIComponent(term)}`,
              }))
            }
          />
        </div>
      </div>
    );
  }

  const newArrivals = getNewArrivals(8);
  const bestSellers = getRealBestSellers(8);
  const popular = getPopularCategories(tree, POPULAR_SLUGS, 6);
  const allProducts = getProducts({ limit: state.pageSize, offset: 0, sort: 'featured' });
  const totalProducts = countProducts({});
  const globalFacets = getRelevantFacets();
  const globalBrands = getRelevantBrands();
  const showPopularity = hasRealSales();

  return (
    <div className="min-h-screen bg-ivory">
      {/* Section A: Editorial hero banner */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-ivory via-white to-blush/60">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blush/50 blur-3xl" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-rose">
              Ruby's.pk · Women's Lifestyle Boutique
            </p>
            <h1 className="font-editorial mt-4 text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              Discover Your Everyday Essentials
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
              Explore beauty, comfort, fashion and lifestyle essentials thoughtfully selected for women in Pakistan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#categories" className="btn-primary px-6 py-3 text-sm">
                Shop All Categories
              </a>
              <a href="#new-arrivals" className="btn-secondary px-6 py-3 text-sm">
                Explore New Arrivals
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
              <span>7 curated departments</span>
              <span className="h-1 w-1 rounded-full bg-gold" />
              <span>Prices in PKR</span>
              <span className="h-1 w-1 rounded-full bg-gold" />
              <span>Cash on Delivery where available</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {tree.mains.slice(0, 4).map((category, index) => (
              <Link
                key={category.id}
                href={tree.paths.get(category.id) ?? `/${category.slug}`}
                className={`group relative overflow-hidden rounded-3xl border border-line/80 bg-white shadow-sm ${
                  index % 2 === 0 ? 'translate-y-0' : 'translate-y-6'
                }`}
              >
                <CategoryArtwork
                  image={images.get(category.id)}
                  emoji={category.emoji}
                  name={category.name}
                  className="aspect-[3/4] w-full"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent p-4 pt-10 text-white">
                  <p className="font-editorial text-base font-semibold leading-tight">{category.name}</p>
                  <p className="mt-0.5 text-[11px] text-white/80">{category.productCount ?? 0} products</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Section B: Shop by Category */}
        <section id="categories" className="scroll-mt-40" aria-labelledby="categories-heading">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">The collection</p>
              <h2 id="categories-heading" className="font-editorial mt-1 text-3xl font-semibold text-ink sm:text-4xl">
                Shop by Category
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Seven departments of practical, beautiful everyday essentials — from facial care and jewellery to
                women's fashion, home essentials and gifts.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tree.mains.map((category) => (
              <Link
                key={category.id}
                href={tree.paths.get(category.id) ?? `/${category.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-rose/50 hover:shadow-lg"
              >
                <CategoryArtwork
                  image={images.get(category.id)}
                  emoji={category.emoji}
                  name={category.name}
                  className="aspect-[4/3] w-full"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-lg font-semibold text-ink group-hover:text-rose">
                      {category.name}
                    </h3>
                    <span className="shrink-0 text-[11px] font-medium text-muted">
                      {category.productCount ?? 0} items
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-5 text-muted">{category.shortDescription}</p>
                  <span className="mt-4 text-xs font-bold uppercase tracking-wider text-rose">
                    Shop now →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Section C: Popular Categories */}
        <section className="mt-16" aria-labelledby="popular-heading">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Most loved</p>
            <h2 id="popular-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
              Popular Categories
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((sub) => (
              <Link
                key={sub.id}
                href={tree.paths.get(sub.id) ?? `/${sub.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:border-rose/50 hover:shadow-md"
              >
                <CategoryArtwork
                  image={images.get(sub.id)}
                  emoji={sub.emoji}
                  name={sub.name}
                  className="h-16 w-16 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-editorial text-base font-semibold text-ink group-hover:text-rose">
                    {sub.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {(sub.productCount ?? 0) > 0
                      ? `${sub.productCount} products available`
                      : 'Collection coming soon'}
                  </p>
                </div>
                <span className="text-rose transition group-hover:translate-x-0.5">→</span>
              </Link>
            ))}
          </div>
        </section>

        {/* All Products with live filters, sorting and pagination */}
        <section id="all-products" className="mt-16 scroll-mt-40" aria-labelledby="all-products-heading">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Browse everything</p>
            <h2 id="all-products-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
              All Products
            </h2>
          </div>
          <ProductResults
            products={allProducts}
            total={totalProducts}
            page={1}
            pageSize={state.pageSize}
            categories={tree.mains}
            searchParams={{}}
            basePath="/shop"
            sort="featured"
            facets={globalFacets}
            brands={globalBrands}
            showPopularity={showPopularity}
            subcategories={[...tree.byId.values()].filter((c) => c.parentId && (c.productCount ?? 0) > 0)}
          />
        </section>

        {/* Section D: New Arrivals */}
        <section id="new-arrivals" className="mt-16 scroll-mt-40" aria-labelledby="new-arrivals-heading">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Just added</p>
              <h2 id="new-arrivals-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
                New Arrivals
              </h2>
            </div>
            <Link href="/shop?sort=newest" className="text-xs font-semibold text-rose hover:underline">
              See all new arrivals →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Section E: Best Sellers (real order data only) */}
        <section className="mt-16" aria-labelledby="bestsellers-heading">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Based on real orders</p>
            <h2 id="bestsellers-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
              Best Sellers
            </h2>
          </div>
          {bestSellers.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center">
              <p className="font-editorial text-lg text-ink">Best sellers come from real orders</p>
              <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
                We never fabricate rankings. Once orders are placed, our best-selling products will appear here.
              </p>
              <Link href="/shop?sort=newest" className="btn-secondary mt-5 text-sm">
                Explore new arrivals
              </Link>
            </div>
          )}
        </section>

        {/* Section F: Curated Collections */}
        <section className="mt-16" aria-labelledby="collections-heading">
          <div className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Edited for you</p>
            <h2 id="collections-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
              Curated Collections
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CURATED_COLLECTIONS.map((collection) => (
              <Link
                key={collection.title}
                href={collection.href}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-rose/50 hover:shadow-md"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blush/40 text-2xl transition group-hover:scale-105" aria-hidden="true">
                  {collection.emoji}
                </span>
                <div>
                  <h3 className="font-editorial text-lg font-semibold text-ink group-hover:text-rose">
                    {collection.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">{collection.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Section G: Promotional banner */}
      <section className="relative overflow-hidden border-y border-line bg-gradient-to-r from-[#850008] via-[#B8000B] to-[#E50914]">
        <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/80">Seasonal & gifting</p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-white sm:text-4xl">
              Thoughtful gifts for every celebration
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/90">
              Explore festive jewellery, winter comfort layers, bridal accessories and summer essentials — curated for
              Eid, weddings and everyday moments.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/gifts" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-rose shadow-sm transition hover:bg-ivory">
              Shop Gifts
            </Link>
            <Link href="/gifts/gift-jewellery" className="rounded-full border border-white/70 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
              Gift Jewellery
            </Link>
          </div>
        </div>
      </section>

      {/* Section H: Genuine trust & store policies */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="trust-heading">
        <div className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">Shop with confidence</p>
          <h2 id="trust-heading" className="font-editorial mt-1 text-2xl font-semibold text-ink sm:text-3xl">
            Our promises, clearly stated
          </h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { icon: '🔒', title: 'Secure payments', text: 'Cash on Delivery, plus bank transfer, JazzCash or Easypaisa when available at checkout.', href: '/payment-methods' },
            { icon: '💵', title: 'Cash on Delivery', text: 'COD available where supported by your delivery location.', href: '/payment-methods' },
            { icon: '🚚', title: 'Delivery across Pakistan', text: 'Shipping charges and coverage by city are listed in our policy.', href: '/shipping-policy' },
            { icon: '↩️', title: 'Easy returns', text: 'Returns are handled in line with our published return policy.', href: '/return-policy' },
            { icon: '💬', title: 'Customer support', text: `Questions? Reach us on WhatsApp at ${SITE.phone}.`, href: WHATSAPP_URL },
          ].map((item) => {
            const cardClass =
              'flex flex-col rounded-2xl border border-line bg-white p-5 text-center transition hover:border-rose/50 hover:shadow-sm';
            const cardBody = (
              <>
                <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-5 text-muted">{item.text}</p>
                <span className="mt-3 text-[11px] font-semibold text-rose">Learn more →</span>
              </>
            );
            return item.href === WHATSAPP_URL ? (
              <TrackedWhatsAppLink
                key={item.title}
                href={item.href}
                placement="shop_trust"
                className={cardClass}
              >
                {cardBody}
              </TrackedWhatsAppLink>
            ) : (
              <Link key={item.title} href={item.href} className={cardClass}>
                {cardBody}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
