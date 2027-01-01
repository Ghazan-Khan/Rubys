import Link from 'next/link';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ProductResults from '@/components/product/ProductResults';
import ProductCard from '@/components/product/ProductCard';
import type { AttributeFacet, BrandFacet, CategoryFaq, CategoryTree } from '@/lib/catalog';
import { getCategoryImages } from '@/lib/catalog';
import CategoryArtwork from '@/components/catalog/CategoryArtwork';
import type { Category, Product } from '@/types';
import { SITE } from '@/lib/constants';

interface CategoryLandingViewProps {
  category: Category;
  tree: CategoryTree;
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  sort: string;
  searchParams: Record<string, string | undefined>;
  facets: AttributeFacet[];
  brands?: BrandFacet[];
  showPopularity?: boolean;
  faqs: CategoryFaq[];
  bestSellers: Product[];
  newArrivals: Product[];
}

export default function CategoryLandingView({
  category,
  tree,
  products,
  total,
  page,
  pageSize,
  sort,
  searchParams,
  facets,
  brands,
  showPopularity,
  faqs,
  bestSellers,
  newArrivals,
}: CategoryLandingViewProps) {
  const isMain = !category.parentId;
  const categoryImages = getCategoryImages();
  const parent = category.parentId ? tree.byId.get(category.parentId) : undefined;
  const subcategories = isMain ? tree.children.get(category.id) ?? [] : [];
  const siblings = parent ? tree.children.get(parent.id) ?? [] : [];
  const basePath = tree.paths.get(category.id) ?? `/${category.slug}`;
  const related = tree.mains.filter((main) => main.id !== (parent?.id ?? category.id)).slice(0, 4);
  const activeSub = isMain ? undefined : category.slug;

  const alternatives = [
    ...(parent ? [{ label: `All ${parent.name}`, href: tree.paths.get(parent.id) ?? `/${parent.slug}` }] : []),
    ...siblings
      .filter((s) => s.id !== category.id)
      .slice(0, 4)
      .map((s) => ({ label: s.name, href: tree.paths.get(s.id) ?? `/${parent?.slug}/${s.slug}` })),
    ...(isMain
      ? related.map((c) => ({ label: c.name, href: tree.paths.get(c.id) ?? `/${c.slug}` }))
      : []),
  ];

  return (
    <div className="min-h-screen bg-ivory">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Shop', href: '/shop' },
            ...(parent
              ? [{ label: parent.name, href: tree.paths.get(parent.id) ?? `/${parent.slug}` }]
              : []),
            { label: category.name },
          ]}
        />
      </div>

      {/* Editorial category banner */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-ivory via-white to-blush">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blush/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-rose">
              {parent ? parent.name : "Ruby's.pk Collection"}
            </p>
            <h1 className="font-editorial text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
              {category.name}
            </h1>
            {category.bannerText && (
              <p className="mt-3 font-editorial text-lg italic text-rose">{category.bannerText}</p>
            )}
            <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">
              {category.description || category.shortDescription}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-line bg-white/80 px-3.5 py-1.5 text-xs font-medium text-ink">
                {total} {total === 1 ? 'product' : 'products'} in this collection
              </span>
              <Link href="/shop" className="text-xs font-semibold text-rose underline-offset-4 hover:underline">
                Explore all departments
              </Link>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-sm items-center justify-center rounded-3xl border border-line/80 bg-white/70 p-8 shadow-sm backdrop-blur">
            {(category.bannerImageUrl || category.imageUrl) ? (
              <img
                src={(category.bannerImageUrl || category.imageUrl) as string}
                alt={category.name}
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex flex-col items-center text-center">
                <span className="text-7xl sm:text-8xl" aria-hidden="true">
                  {category.emoji ?? '✨'}
                </span>
                <span className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
                  {isMain ? 'Curated for everyday Pakistan' : 'Thoughtfully selected'}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Subcategory navigation cards (main department) or sibling strip */}
        {isMain && subcategories.length > 0 && (
          <section className="mb-12" aria-labelledby="subcategories-heading">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Explore</p>
                <h2 id="subcategories-heading" className="font-editorial text-2xl font-semibold text-ink sm:text-3xl">
                  Shop by collection
                </h2>
              </div>
              <Link
                href={basePath}
                className="hidden text-xs font-semibold text-rose hover:underline sm:inline"
              >
                View all products
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={tree.paths.get(sub.id) ?? `${basePath}/${sub.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-rose/60 hover:shadow-lg"
                >
                  <div>
                    <CategoryArtwork
                      image={categoryImages.get(sub.id)}
                      emoji={sub.emoji}
                      name={sub.name}
                      className="mb-4 aspect-[4/3] w-full rounded-xl"
                    />
                    <h3 className="font-editorial text-lg font-semibold text-ink group-hover:text-rose">
                      {sub.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted">{sub.shortDescription}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold">
                    <span className="text-rose">Explore →</span>
                    <span className="text-muted">{sub.productCount ?? 0} items</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {!isMain && siblings.length > 1 && (
          <nav aria-label="Related subcategories" className="mb-10 flex flex-wrap gap-2">
            {siblings.map((sib) => (
              <Link
                key={sib.id}
                href={tree.paths.get(sib.id) ?? `/${parent?.slug}/${sib.slug}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  sib.id === category.id
                    ? 'border-rose bg-rose text-white'
                    : 'border-line bg-white text-ink hover:border-rose hover:text-rose'
                }`}
              >
                {sib.name}
              </Link>
            ))}
          </nav>
        )}

        {/* Products, filters, sorting, pagination */}
        <section aria-labelledby="products-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">The collection</p>
              <h2 id="products-heading" className="font-editorial text-2xl font-semibold text-ink sm:text-3xl">
                {category.name} products
              </h2>
            </div>
          </div>
          <ProductResults
            products={products}
            total={total}
            page={page}
            pageSize={pageSize}
            categories={tree.mains}
            searchParams={searchParams}
            basePath={basePath}
            activeCategory={parent?.slug ?? category.slug}
            activeSubcategory={activeSub}
            hideCategories
            sort={sort}
            facets={facets}
            brands={brands}
            showPopularity={showPopularity}
            subcategories={isMain ? subcategories : siblings}
            alternatives={alternatives}
            emptyTitle={
              (category.productCount ?? 0) === 0
                ? `No ${category.name.toLowerCase()} products yet`
                : 'Nothing matched those filters'
            }
            emptyDescription={
              (category.productCount ?? 0) === 0
                ? 'This collection is being curated. Explore our other departments in the meantime.'
                : 'Try a different search term or clear the filters to see the full collection.'
            }
          />
        </section>

        {/* Genuine best sellers from order data */}
        {bestSellers.length > 0 && (
          <section className="mt-16" aria-labelledby="bestsellers-heading">
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Based on real orders</p>
              <h2 id="bestsellers-heading" className="font-editorial text-2xl font-semibold text-ink sm:text-3xl">
                Best sellers
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {/* New arrivals */}
        {newArrivals.length > 0 && (
          <section className="mt-16" aria-labelledby="new-heading">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Just added</p>
                <h2 id="new-heading" className="font-editorial text-2xl font-semibold text-ink sm:text-3xl">
                  New arrivals
                </h2>
              </div>
              <Link href={`${basePath}?sort=newest`} className="text-xs font-semibold text-rose hover:underline">
                See all new arrivals →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {/* Internal linking to related categories */}
        <section className="mt-16 rounded-3xl border border-line bg-white p-6 sm:p-8" aria-labelledby="related-heading">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Continue exploring</p>
          <h2 id="related-heading" className="mt-1 font-editorial text-2xl font-semibold text-ink">
            Related departments
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={tree.paths.get(item.id) ?? `/${item.slug}`}
                className="flex items-center gap-3 rounded-xl border border-line bg-ivory p-3.5 transition hover:border-rose hover:bg-blush/20"
              >
                <CategoryArtwork
                  image={categoryImages.get(item.id)}
                  emoji={item.emoji}
                  name={item.name}
                  className="h-12 w-12 shrink-0 rounded-lg"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">{item.name}</p>
                  <p className="text-[11px] text-muted">{item.productCount ?? 0} products</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Relevant FAQs */}
        {faqs.length > 0 && (
          <section className="mt-16" aria-labelledby="faq-heading">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Good to know</p>
            <h2 id="faq-heading" className="mt-1 font-editorial text-2xl font-semibold text-ink sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-line bg-white p-5 open:border-rose/40"
                >
                  <summary className="cursor-pointer list-none text-sm font-semibold text-ink marker:hidden">
                    <span className="flex items-center justify-between gap-3">
                      {faq.question}
                      <span className="text-lg font-normal text-rose transition group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Genuine store policies */}
        <section className="mt-16 rounded-3xl border border-line bg-blush/25 px-6 py-8 text-center">
          <p className="font-editorial text-xl text-ink">Thoughtful shopping, across Pakistan</p>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-muted">
            Prices in Pakistani Rupees (PKR). Cash on Delivery where available at checkout, delivery subject to our
            shipping policy, and returns subject to our published return policy.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-rose">
            <Link href="/shipping-policy" className="hover:underline">Shipping policy</Link>
            <Link href="/return-policy" className="hover:underline">Return policy</Link>
            <Link href="/payment-methods" className="hover:underline">Payment methods</Link>
            <Link href="/contact-us" className="hover:underline">Customer support</Link>
          </div>
          <p className="mt-4 text-[11px] text-muted">Need help? {SITE.phone} · {SITE.email}</p>
        </section>
      </div>
    </div>
  );
}
