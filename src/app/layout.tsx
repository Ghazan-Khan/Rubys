import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Nastaliq_Urdu, Playfair_Display } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import CategoryBar from '@/components/layout/CategoryBar';
import Footer from '@/components/layout/Footer';
import WhatsAppFloat from '@/components/layout/WhatsAppFloat';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { getCategories } from '@/lib/products';
import { getNavigationCategories } from '@/lib/catalog';
import { getCurrentUser } from '@/lib/auth';
import { getAvailablePaymentMethods } from '@/lib/payments';
import Analytics from '@/components/analytics/Analytics';
import ClarityAnalytics from '@/components/analytics/ClarityAnalytics';
import ConsentBanner from '@/components/analytics/ConsentBanner';
import CartReminder from '@/components/cart/CartReminder';
import PwaRegister from '@/components/pwa/PwaRegister';
import { SITE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const sans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const editorial = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-editorial',
  display: 'swap',
});

const urdu = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600'],
  variable: '--font-urdu',
  display: 'swap',
  preload: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Brand red (#E50914) for mobile browser UI and PWA title bar.
  themeColor: '#E50914',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Ruby's.pk - Women's Fashion, Beauty, Jewellery & Lifestyle | Pakistan",
    template: "%s | Ruby's.pk",
  },
  description:
    "Discover curated women's fashion, radiant skincare, luxury handbags, jewellery, watches and footwear at Ruby's.pk. Cash on Delivery across Pakistan.",
  keywords: [
    'womens shopping pakistan',
    'ladies fashion pakistan',
    'women clothing online pakistan',
    'skincare and beauty pakistan',
    'jewellery and watches pakistan',
    'ladies bags and shoes pakistan',
    "ruby's pk",
    'cash on delivery pakistan',
  ],
  authors: [{ name: "Ruby's.pk" }],
  creator: "Ruby's.pk",
  publisher: "Ruby's.pk",
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    url: SITE.url,
    siteName: "Ruby's.pk",
    title: "Ruby's.pk - Women's Fashion, Beauty, Jewellery & Lifestyle | Pakistan",
    description:
      "Curated women's fashion, skincare, bags, footwear & jewellery with Cash on Delivery across Pakistan.",
    images: [
      {
        url: '/images/logo-original.jpg',
        width: 1600,
        height: 882,
        alt: "Ruby's.pk - Premium Online Boutique for Women",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Ruby's.pk - Women's Fashion, Beauty, Jewellery & Lifestyle | Pakistan",
    description:
      "Curated women's fashion, skincare, bags, footwear & jewellery with Cash on Delivery across Pakistan.",
    images: ['/images/logo-original.jpg'],
  },
  // No site-wide index/follow here: pages are indexable by default, and this
  // keeps the noindex meta that Next.js adds to 404 pages from conflicting
  // with a second robots tag from the root layout.
  robots: {
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
      : {}),
    ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION } }
      : {}),
  },
};

/** Escape "<" so data in JSON-LD cannot close the script element. */
function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [categories, navigationCategories, user] = await Promise.all([
    getCategories(),
    getNavigationCategories(),
    getCurrentUser(),
  ]);
  const paymentLabels = getAvailablePaymentMethods().map((method) => method.label);

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    '@id': `${SITE.url}/#organization`,
    name: "Ruby's.pk",
    url: SITE.url,
    logo: `${SITE.url}/images/logo.webp`,
    image: `${SITE.url}/images/logo-original.jpg`,
    email: SITE.email,
    telephone: SITE.phone,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: SITE.phone,
      contactType: 'customer service',
      areaServed: 'PK',
      availableLanguage: ['en', 'ur'],
    },
    description:
      "Premium online shopping in Pakistan with a focus on Khyber Pakhtunkhwa. Cash on Delivery and nationwide delivery.",
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Peshawar',
      addressRegion: 'Khyber Pakhtunkhwa',
      addressCountry: 'PK',
    },
    areaServed: 'Pakistan',
    currenciesAccepted: 'PKR',
    paymentAccepted: paymentLabels.join(', '),
    sameAs: [],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    name: "Ruby's.pk",
    url: SITE.url,
    inLanguage: 'en-PK',
    publisher: { '@id': `${SITE.url}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE.url}/shop?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en" className={`${sans.variable} ${editorial.variable} ${urdu.variable}`}>
      <body className="min-h-screen bg-ivory font-sans text-ink antialiased">
        <PwaRegister />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(websiteSchema) }}
        />
        <CartProvider>
          <WishlistProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ruby-700 focus:shadow-lg"
            >
              Skip to content
            </a>
            <Header categories={navigationCategories} user={user} />
            <CategoryBar categories={navigationCategories} />
            <main id="main-content" className="min-h-[60vh]">
              {children}
            </main>
            <Footer categories={navigationCategories} paymentLabels={paymentLabels} />
            <Analytics />
            <ClarityAnalytics />
            <ConsentBanner />
            <CartReminder />
            <WhatsAppFloat />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
