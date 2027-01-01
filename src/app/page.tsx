import type { Metadata } from 'next';
import TrustIndicators from '@/components/home/TrustIndicators';
import FeaturedCategories from '@/components/home/FeaturedCategories';
import ProductGrid from '@/components/home/ProductGrid';
import SlimPromoBanner from '@/components/home/SlimPromoBanner';
import TrendingCollections from '@/components/home/TrendingCollections';
import HomeReviews from '@/components/home/HomeReviews';
import BlogPreview from '@/components/home/BlogPreview';
import Newsletter from '@/components/home/Newsletter';
import { getBlogPosts, getCategories, getProducts, getRecentReviews } from '@/lib/products';
import { getCategoryTree, getRealBestSellers } from '@/lib/catalog';
import {
  getActiveBanner,
  getHomeFeaturedProducts,
  getHomeNewArrivals,
  getSiteSettings,
} from '@/lib/site-content';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSiteSettings();
  return {
    title: { absolute: settings.metaTitle },
    description: settings.metaDescription,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      url: '/',
      title: settings.metaTitle,
      description: settings.metaDescription,
      siteName: "Ruby's.pk",
      images: [{ url: '/images/logo-original.jpg', width: 1600, height: 882, alt: "Ruby's.pk" }],
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.metaTitle,
      description: settings.metaDescription,
      images: ['/images/logo-original.jpg'],
    },
  };
}

export default function Home() {
  const categories = getCategories();
  const settings = getSiteSettings();
  const featured = getHomeFeaturedProducts();
  const newArrivals = getHomeNewArrivals();
  const topBanner = getActiveBanner('home-top');
  const secondBanner = getActiveBanner('home-second');
  const posts = getBlogPosts(3);
  const tree = getCategoryTree();
  const bestSellers = getRealBestSellers(8);
  const saleProducts = getProducts({ onSale: true, limit: 4, sort: 'newest' });
  const reviews = getRecentReviews(3);

  // Bestsellers need enough real order history; otherwise skip that section.
  const showBestsellers = bestSellers.length >= 4;
  const trending = [...tree.byId.values()]
    .filter((category) => category.parentId && (category.productCount ?? 0) > 0)
    .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
    .slice(0, 6);

  return (
    <>
      {/* Top promo banner sits right under the header. */}
      {topBanner && <SlimPromoBanner banner={topBanner} priority />}

      {/* Featured products come first, directly under the banner. */}
      <ProductGrid
        eyebrow="Handpicked for you"
        title="Featured products"
        subtitle="A considered edit of pieces our team loves right now."
        products={featured.slice(0, 8)}
        href="/shop?sort=featured"
      />

      {/* Category pictures sit right after Featured products. */}
      <FeaturedCategories categories={categories} />

      {showBestsellers && (
        <ProductGrid
          eyebrow="Based on real orders"
          title="Bestsellers"
          subtitle="The products our customers order most, ranked from real order history."
          products={bestSellers}
          href="/shop?sort=featured"
        />
      )}

      {settings.newArrivalsEnabled && newArrivals.length > 0 && (
        <ProductGrid
          eyebrow="Just landed"
          title="New arrivals"
          subtitle="The latest additions to the Ruby's collection."
          products={newArrivals.slice(0, 8)}
          href="/shop?sort=newest"
          className="bg-blush/25"
        />
      )}

      {saleProducts.length >= 2 && (
        <ProductGrid
          eyebrow="Promotional collection"
          title="Genuine offers"
          subtitle="Real reductions from the regular price. Each saving is shown on the product card."
          products={saleProducts}
          href="/sale"
        />
      )}

      {secondBanner && <SlimPromoBanner banner={secondBanner} />}

      <TrustIndicators />
      <TrendingCollections collections={trending} />
      <HomeReviews reviews={reviews} />
      <BlogPreview posts={posts} />
      <Newsletter />
    </>
  );
}
