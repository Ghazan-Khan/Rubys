import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import CategoryLandingView from '@/components/catalog/CategoryLandingView';
import { getCategoryTree, getRedirectDestination } from '@/lib/catalog';
import { buildCategoryMetadata, loadCategoryPageData } from '@/lib/catalog-page';

type Params = Promise<{ category: string; subcategory: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category: mainSlug, subcategory: subSlug } = await params;
  const tree = getCategoryTree();
  const main = tree.mains.find((c) => c.slug === mainSlug);
  const sub = main
    ? (tree.children.get(main.id) ?? []).find((c) => c.slug === subSlug)
    : undefined;
  if (!main || !sub) return { title: 'Collection not found' };
  return buildCategoryMetadata(sub, tree, `/${main.slug}/${sub.slug}`);
}

export default async function SubcategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { category: mainSlug, subcategory: subSlug } = await params;
  const tree = getCategoryTree();
  const main = tree.mains.find((c) => c.slug === mainSlug);
  const sub = main
    ? (tree.children.get(main.id) ?? []).find((c) => c.slug === subSlug)
    : undefined;
  if (!main || !sub) {
    const destination = getRedirectDestination(`/${mainSlug}/${subSlug}`);
    if (destination) permanentRedirect(destination);
    notFound();
  }

  const raw = await searchParams;
  const canonicalPath = `/${main.slug}/${sub.slug}`;
  const data = loadCategoryPageData(sub, tree, raw, canonicalPath);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data.jsonLd).replace(/</g, '\\u003c') }}
      />
      <CategoryLandingView
        category={sub}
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
