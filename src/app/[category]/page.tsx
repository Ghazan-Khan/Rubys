import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import CategoryLandingView from '@/components/catalog/CategoryLandingView';
import { getCategoryTree, getRedirectDestination } from '@/lib/catalog';
import { buildCategoryMetadata, loadCategoryPageData } from '@/lib/catalog-page';

type Params = Promise<{ category: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const RESERVED = new Set([
  'admin', 'api', 'blog', 'cart', 'category', 'checkout', 'account', 'product',
  'shop', 'wishlist', 'about-us', 'contact-us', 'faq', 'track-order',
  'payment-methods', 'shipping-policy', 'return-policy', 'refund-policy',
  'privacy-policy', 'terms-conditions', 'cookie-policy', 'order-confirmation',
  'sitemap.xml', 'robots.txt', 'favicon.ico',
]);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category: slug } = await params;
  if (RESERVED.has(slug)) return {};
  const tree = getCategoryTree();
  const main = tree.mains.find((c) => c.slug === slug);
  if (!main) return { title: 'Collection not found' };
  return buildCategoryMetadata(main, tree, `/${main.slug}`);
}

export default async function MainCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { category: slug } = await params;
  if (RESERVED.has(slug)) notFound();

  const tree = getCategoryTree();
  const main = tree.mains.find((c) => c.slug === slug);
  if (!main) {
    const destination = getRedirectDestination(`/${slug}`);
    if (destination) permanentRedirect(destination);
    notFound();
  }

  const raw = await searchParams;
  const canonicalPath = `/${main.slug}`;
  const data = loadCategoryPageData(main, tree, raw, canonicalPath);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data.jsonLd).replace(/</g, '\\u003c') }}
      />
      <CategoryLandingView
        category={main}
        tree={tree}
        products={data.products}
        total={data.total}
        page={data.state.page}
        pageSize={data.state.pageSize}
        sort={data.state.sort}
        searchParams={data.state.searchParams}
        facets={data.facets}
        brands={data.brands}
        showPopularity={data.showPopularity}
        faqs={data.faqs}
        bestSellers={data.bestSellers}
        newArrivals={data.newArrivals}
      />
    </>
  );
}
