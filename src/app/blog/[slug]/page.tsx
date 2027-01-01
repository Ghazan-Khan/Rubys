import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ArticleContent from '@/components/blog/ArticleContent';
import { getBlogPostBySlug, getBlogPosts } from '@/lib/products';
import { SITE } from '@/lib/constants';
import { formatDate, truncate } from '@/lib/format';
import { journalCategoryHref, readingMinutes } from '@/lib/journal';
import type { BlogPost } from '@/types';

type Params = Promise<{ slug: string }>;

const RELATED_COLLECTIONS: Array<{ pattern: RegExp; links: Array<{ label: string; href: string }> }> = [
  {
    pattern: /skin|beauty|serum|cream|facial|makeup|fragrance|sunscreen/i,
    links: [
      { label: 'Facial care', href: '/beauty-personal-care/facial-care' },
      { label: 'Beauty tools & accessories', href: '/beauty-personal-care/beauty-tools' },
    ],
  },
  {
    pattern: /jewel|necklace|bangle|earring|ring/i,
    links: [
      { label: 'Jewellery & accessories', href: '/jewellery-accessories' },
      { label: 'Gift jewellery', href: '/gifts/gift-jewellery' },
    ],
  },
  {
    pattern: /hair|satin|silk/i,
    links: [{ label: 'Hair & satin accessories', href: '/hair-care-styling/hair-accessories' }],
  },
  {
    pattern: /wellness|candle|sleep|calm/i,
    links: [{ label: 'Wellness & comfort', href: '/wellness-comfort' }],
  },
  {
    pattern: /fashion|dress|abaya|hoodie|loungewear|nightwear|outfit/i,
    links: [
      { label: "Women's fashion", href: '/fashion-lifestyle/womens-fashion' },
      { label: 'Nightwear & loungewear', href: '/fashion-lifestyle/nightwear' },
    ],
  },
  {
    pattern: /home|kitchen|dining|organi[sz]|gym|apartment|storage/i,
    links: [
      { label: 'Home & everyday essentials', href: '/home-essentials' },
      { label: 'Gifts for her', href: '/gifts/gifts-for-her' },
    ],
  },
];

function relatedCollectionsFor(post: BlogPost) {
  const text = `${post.title} ${post.category ?? ''} ${post.excerpt ?? ''} ${post.content}`;
  const links = RELATED_COLLECTIONS.filter((entry) => entry.pattern.test(text)).flatMap((entry) => entry.links);
  const unique = [...new Map(links.map((link) => [link.href, link])).values()].slice(0, 4);
  return unique.length > 0
    ? unique
    : [
        { label: 'Shop all products', href: '/shop' },
        { label: 'Current offers', href: '/sale' },
      ];
}

function isoDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: 'Article not found' };
  const description = post.excerpt || truncate(post.content.replace(/\s+/g, ' '), 155);
  const url = `${SITE.url}/blog/${post.slug}`;
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.metaTitle || post.title,
      description: post.metaDescription || description,
      url,
      siteName: SITE.name,
      publishedTime: isoDate(post.publishedAt || post.createdAt),
      modifiedTime: isoDate(post.updatedAt || post.publishedAt || post.createdAt),
      images: [
        {
          url: post.featuredImage ? `${SITE.url}${post.featuredImage.startsWith('/') ? post.featuredImage : `/${post.featuredImage}`}` : `${SITE.url}/images/logo-original.jpg`,
          width: 1200,
          height: 675,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.metaTitle || post.title,
      description: post.metaDescription || description,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const otherPosts = getBlogPosts(30).filter((item) => item.id !== post.id);
  const sameCategory = post.category
    ? otherPosts.filter((item) => item.category === post.category)
    : [];
  const related = [
    ...sameCategory,
    ...otherPosts.filter((item) => !sameCategory.some((entry) => entry.id === item.id)),
  ].slice(0, 3);
  const collections = relatedCollectionsFor(post);
  const url = `${SITE.url}/blog/${post.slug}`;
  const description = post.excerpt || truncate(post.content.replace(/\s+/g, ' '), 155);
  const published = isoDate(post.publishedAt || post.createdAt);
  const modified = isoDate(post.updatedAt || post.publishedAt || post.createdAt);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description,
    image: [
      post.featuredImage
        ? `${SITE.url}${post.featuredImage.startsWith('/') ? post.featuredImage : `/${post.featuredImage}`}`
        : `${SITE.url}/images/logo-original.jpg`,
    ],
    author: { '@type': 'Organization', name: post.authorName || "Ruby's.pk", url: SITE.url },
    publisher: {
      '@type': 'Organization',
      name: "Ruby's.pk",
      url: SITE.url,
      logo: { '@type': 'ImageObject', url: `${SITE.url}/images/logo.webp` },
    },
    ...(published ? { datePublished: published } : {}),
    ...(modified ? { dateModified: modified } : {}),
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    articleSection: post.category || 'Buying guide',
    inLanguage: 'en-PK',
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
      { '@type': 'ListItem', position: 2, name: 'Buying guides', item: `${SITE.url}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: url },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }} />

      <div className="border-b border-line bg-gradient-to-br from-ivory via-blush/40 to-blush">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'Buying guides', href: '/blog' }, { label: truncate(post.title, 40) }]} />
          {post.category ? (
            <Link
              href={journalCategoryHref(post.category)}
              className="eyebrow mt-4 inline-block hover:text-ruby-800 hover:underline"
            >
              {post.category}
            </Link>
          ) : (
            <p className="eyebrow mt-4">Buying guide</p>
          )}
          <h1 className="mt-3 font-editorial text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
            {post.title}
          </h1>
          <p className="mt-4 text-sm text-muted">
            By {post.authorName || "Ruby's Editorial Team"} · {formatDate(post.publishedAt)} ·{' '}
            {readingMinutes(post.content)} min read
          </p>
        </div>
      </div>

      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {post.featuredImage ? (
          <div className="relative mb-8 aspect-video w-full overflow-hidden rounded-3xl border border-line bg-blush/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.featuredImage}
              alt={`${post.title} — Ruby's.pk buying guide`}
              width={1200}
              height={675}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="mb-8 flex h-48 items-center justify-center rounded-3xl border border-line bg-gradient-to-br from-ivory via-blush/60 to-blush text-8xl" aria-hidden="true">
            {post.emoji || '📝'}
          </div>
        )}

        <ArticleContent content={post.content} />

        <section className="mt-10 rounded-3xl border border-line bg-white p-6 shadow-soft" aria-labelledby="related-collections">
          <h2 id="related-collections" className="font-editorial text-xl font-semibold text-ink">
            Explore related collections
          </h2>
          <p className="mt-1.5 text-sm text-muted">Continue browsing the departments linked to this guide.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {collections.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory px-4 py-2 text-sm font-medium text-ink transition hover:border-rose hover:text-rose"
              >
                {link.label}
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-8 rounded-3xl bg-ink p-6 text-white">
          <h2 className="font-editorial text-xl font-semibold">Ready to shop?</h2>
          <p className="mt-1.5 text-sm text-ivory/75">
            Browse everyday essentials for women with nationwide delivery and Cash on Delivery where available.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/shop" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-ivory">
              Shop the collection
            </Link>
            <Link href="/sale" className="rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
              See current offers
            </Link>
          </div>
        </div>

        <p className="mt-6 text-[11px] leading-5 text-muted">
          This guide is general information, not professional advice. Prices and availability are correct at the
          time of publishing and may change. Questions?{' '}
          <Link href="/contact-us" className="font-semibold text-ruby-700 hover:underline">Talk to our team</Link>.
        </p>
      </article>

      {related.length > 0 && (
        <section className="border-t border-line bg-blush/25 py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-editorial text-2xl font-semibold text-ink">More buying guides</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  className="group overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-blush/50">
                    {item.featuredImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.featuredImage}
                        alt={`${item.title} — Ruby's.pk buying guide`}
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <p className="flex h-full items-center justify-center text-3xl" aria-hidden="true">{item.emoji || '📝'}</p>
                    )}
                  </div>
                  <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ruby-700">{item.category || 'Buying guide'}</p>
                  <h3 className="mt-1 font-editorial text-base font-semibold leading-snug text-ink group-hover:text-ruby-700">
                    {item.title}
                  </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
