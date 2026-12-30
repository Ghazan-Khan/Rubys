import type { Metadata } from 'next';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import ProductResults from '@/components/product/ProductResults';
import { parseCatalogParams, type RawParams } from '@/lib/catalog-params';
import { getCategoryTree, getRelevantBrands, getRelevantFacets, hasRealSales } from '@/lib/catalog';
import { countProducts, getProducts } from '@/lib/products';
import { SITE } from '@/lib/constants';

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawParams> }): Promise<Metadata> {
  const raw = await searchParams;
  const hasExtraParams = Object.keys(raw).some((key) => ['q', 'min', 'max', 'stock', 'page', 'brand', 'sort'].includes(key) || key.startsWith('attr_'));
  return {
    title: 'Sale | Discounts on Women’s Essentials',
    description:
      'Shop genuine discounts on women’s beauty, jewellery, fashion and home essentials at Ruby’s.pk. Every saving shown is the real difference from the regular price.',
    alternates: { canonical: '/sale' },
    ...(hasExtraParams ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: 'Sale | Ruby’s.pk',
      description: 'Genuine discounts on women’s essentials, with nationwide delivery across Pakistan.',
      url: `${SITE.url}/sale`,
      siteName: SITE.name,
      images: [{ url: `${SITE.url}/images/logo-original.jpg`, alt: "Ruby's.pk" }],
    },
  };
}

export default async function SalePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams;
  const state = parseCatalogParams(raw);
  const tree = getCategoryTree();
  const filters = { ...state.filters, onSale: true };
  const products = getProducts(filters);
  const total = countProducts(filters);
  const facets = getRelevantFacets();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Sale',
    description: 'Genuine discounts on women’s essentials at Ruby’s.pk.',
    url: `${SITE.url}/sale`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <PageHero
        eyebrow="Genuine savings"
        title="Sale"
        description="Real reductions on selected pieces. Each product shows its regular price and the current sale price, so you can see the exact saving."
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Shop', href: '/shop' }, { label: 'Sale' }]} />
        <ProductResults
          products={products}
          total={total}
          page={state.page}
          pageSize={state.pageSize}
          categories={tree.mains}
          searchParams={state.searchParams}
          basePath="/sale"
          sort={state.sort}
          facets={facets}
          brands={getRelevantBrands()}
          showPopularity={hasRealSales()}
          subcategories={[...tree.byId.values()].filter((c) => c.parentId && (c.productCount ?? 0) > 0)}
          alternatives={[
            { label: 'New arrivals', href: '/shop?sort=newest' },
            { label: 'All products', href: '/shop' },
          ]}
          emptyTitle="No sale items match those filters"
          emptyDescription="Clear the filters to see all current offers."
        />
      </div>
    </>
  );
}
