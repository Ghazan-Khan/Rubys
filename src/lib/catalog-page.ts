import type { Metadata } from 'next';
import { SITE } from '@/lib/constants';
import { parseCatalogParams, type RawParams } from '@/lib/catalog-params';
import type { CategoryTree } from '@/lib/catalog';
import {
  categoryBreadcrumbs,
  collectionJsonLd,
  getCategoryFaqs,
  getNewArrivals,
  getRealBestSellers,
  getRelevantBrands,
  getRelevantFacets,
  hasRealSales,
} from '@/lib/catalog';
import { countProducts, getProducts } from '@/lib/products';
import { stripBrandSuffix } from '@/lib/format';
import type { Category } from '@/types';

export function buildCategoryMetadata(
  category: Category,
  tree: CategoryTree,
  canonicalPath: string
): Metadata {
  const title = stripBrandSuffix(category.metaTitle || `${category.name} in Pakistan`);
  const description =
    category.metaDescription ||
    category.description ||
    category.shortDescription ||
    `Shop ${category.name} at Ruby's.pk with PKR pricing and Cash on Delivery where available.`;
  const url = `${SITE.url.replace(/\/$/, '')}${canonicalPath}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE.name,
      type: 'website',
      images: [{ url: `${SITE.url}/images/logo-original.jpg`, alt: category.name }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export function loadCategoryPageData(
  category: Category,
  tree: CategoryTree,
  rawParams: RawParams,
  canonicalPath: string
) {
  const isMain = !category.parentId;
  const state = parseCatalogParams(rawParams, {
    parentCategoryId: isMain ? category.id : undefined,
    category: isMain ? undefined : category.slug,
  });

  const products = getProducts(state.filters);
  const total = countProducts(state.filters);
  const facets = getRelevantFacets(category.id);
  const brands = getRelevantBrands(category.id);
  const showPopularity = hasRealSales();
  const faqs = getCategoryFaqs(category.id);
  const bestSellers = getRealBestSellers(4, category.id);
  const newArrivals = getNewArrivals(4, category.id);
  const url = `${SITE.url.replace(/\/$/, '')}${canonicalPath}`;

  // FAQ content is rendered on the page, but no FAQPage markup is emitted:
  // Google limits FAQ rich results to authoritative government and health sites.
  const jsonLd = [
    collectionJsonLd(category, tree, url),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: categoryBreadcrumbs(category, tree).map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.label,
        ...(crumb.href ? { item: `${SITE.url.replace(/\/$/, '')}${crumb.href}` } : {}),
      })),
    },
  ];

  return {
    state,
    products,
    total,
    facets,
    brands,
    showPopularity,
    faqs,
    bestSellers,
    newArrivals,
    jsonLd,
  };
}
