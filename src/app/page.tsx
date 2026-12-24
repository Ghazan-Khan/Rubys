import type { Metadata } from 'next';
import TrustIndicators from '@/components/home/TrustIndicators';
import FeaturedCategories from '@/components/home/FeaturedCategories';
import ProductGrid from '@/components/home/ProductGrid';
import SlimPromoBanner from '@/components/home/SlimPromoBanner';
import Testimonials from '@/components/home/Testimonials';
import BlogPreview from '@/components/home/BlogPreview';
import Newsletter from '@/components/home/Newsletter';
import { getBlogPosts, getCategories } from '@/lib/products';
import {
  getActiveBanner,
  getHomeFeaturedProducts,
  getHomeNewArrivals,
  getSiteSettings,
} from '@/lib/site-content';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSiteSettings();
  return {
    title: settings.metaTitle,
    description: settings.metaDescription,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      url: '/',
      title: settings.metaTitle,
      description: settings.metaDescription,
      siteName: "Ruby's.pk",
      images: [{ url: '/images/logo-original.jpg', width: 1024, height: 576, alt: "Ruby's.pk" }],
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

  return (
    <>
      <SlimPromoBanner banner={topBanner} headingLevel="h1" priority />
      <TrustIndicators />
      <FeaturedCategories categories={categories} />
      <ProductGrid
        eyebrow="Handpicked for you"
        title="Featured products"
        subtitle="Our most-loved pieces this month — tried, tested and ready to ship."
        products={featured.slice(0, settings.featuredLimit)}
        href="/shop?sort=featured"
      />
      <SlimPromoBanner banner={secondBanner} />
      {settings.newArrivalsEnabled && (
        <ProductGrid
          eyebrow="Just landed"
          title="New arrivals"
          subtitle="The latest additions to the Ruby's collection."
          products={newArrivals}
          href="/shop?sort=newest"
          className="bg-gray-50"
        />
      )}
      <Testimonials />
      <BlogPreview posts={posts} />
      <Newsletter />
    </>
  );
}
