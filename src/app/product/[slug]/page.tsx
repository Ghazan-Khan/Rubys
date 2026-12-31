import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import FrequentlyBoughtTogether from '@/components/product/FrequentlyBoughtTogether';
import ProductCard from '@/components/product/ProductCard';
import ProductGallery from '@/components/product/ProductGallery';
import ProductPurchasePanel from '@/components/product/ProductPurchasePanel';
import RatingStars from '@/components/product/RatingStars';
import ReviewForm from '@/components/product/ReviewForm';
import WishlistButton from '@/components/product/WishlistButton';
import ProductViewTracker from '@/components/analytics/ProductViewTracker';
import TrackedWhatsAppLink from '@/components/analytics/TrackedWhatsAppLink';
import { getCurrentUser } from '@/lib/auth';
import { COD_FEE, SHIPPING_ZONES, SITE, WHATSAPP_URL } from '@/lib/constants';
import { getCategoryFaqs } from '@/lib/catalog';
import { getAvailablePaymentMethods } from '@/lib/payments';
import { parseProductContent } from '@/lib/product-content';
import { discountPercent, effectivePrice, formatDate, formatPKR, stripBrandSuffix } from '@/lib/format';
import {
  getFrequentlyBoughtTogether,
  getProductBySlug,
  getProductMetaDuplicates,
  getProductImages,
  getRelatedProducts,
  getReviewStats,
  getReviews,
} from '@/lib/products';

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: 'Product not found' };
  const price = effectivePrice(product.price, product.salePrice);
  const images = getProductImages(product.id, product.imageUrl, product.name);
  const { duplicateTitle, duplicateDescription } = getProductMetaDuplicates(product);
  const baseTitle = stripBrandSuffix(product.metaTitle || product.name);
  const baseDescription =
    product.metaDescription ||
    product.shortDescription ||
    `Buy ${product.name} online at Ruby's.pk for ${formatPKR(price)} with nationwide delivery.`;
  return {
    // Near-identical supplier products would otherwise share a title and description.
    title: duplicateTitle ? `${baseTitle} – ${product.sku}` : baseTitle,
    // Duplicate titles also mean near-identical products, so the description gets the code too.
    description:
      duplicateTitle || duplicateDescription
        ? `${baseDescription.replace(/\s+/g, ' ').trim().slice(0, 140)} Product code: ${product.sku}.`
        : baseDescription,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.shortDescription || `Buy ${product.name} at Ruby's.pk.`,
      type: 'website',
      url: `${SITE.url}/product/${product.slug}`,
      siteName: SITE.name,
      images: images[0]
        ? [{ url: images[0].url, alt: product.name }]
        : [{ url: '/images/logo-original.jpg', width: 1600, height: 882, alt: "Ruby's.pk" }],
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description: product.shortDescription || `Buy ${product.name} at Ruby's.pk.`,
      images: images[0] ? [images[0].url] : ['/images/logo-original.jpg'],
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, stats, related, user, images, boughtTogether, faqs] = await Promise.all([
    Promise.resolve(getReviews(product.id, 12)),
    Promise.resolve(getReviewStats(product.id)),
    Promise.resolve(getRelatedProducts(product.categoryId, product.id, 4)),
    getCurrentUser(),
    Promise.resolve(getProductImages(product.id, product.imageUrl, product.name)),
    Promise.resolve(getFrequentlyBoughtTogether(product.id, 3)),
    Promise.resolve(product.categoryId ? getCategoryFaqs(product.categoryId) : []),
  ]);

  const price = effectivePrice(product.price, product.salePrice);
  const percent = discountPercent(product.price, product.salePrice);
  const inStock = product.stockQuantity > 0;
  const content = parseProductContent(product.description);
  const paymentMethods = getAvailablePaymentMethods();
  const productUrl = `${SITE.url}/product/${product.slug}`;
  const whatsappHref = `${WHATSAPP_URL}?text=${encodeURIComponent(
    `Hello Ruby's.pk, I have a question about this product: ${product.name} (${productUrl})`
  )}`;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description || product.name,
    sku: product.sku,
    ...(images.length > 0 ? { image: images.map((image) => image.url) } : {}),
    brand: { '@type': 'Brand', name: product.brand || "Ruby's Select" },
    category: product.categoryName || undefined,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'PKR',
      price,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: "Ruby's.pk" },
    },
    // Only genuine, approved reviews on this product feed the rating markup.
    ...(stats.total > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: stats.average,
            reviewCount: stats.total,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE.url}/shop` },
      ...(product.categoryName && product.categorySlug
        ? [{ '@type': 'ListItem', position: 3, name: product.categoryName, item: `${SITE.url}${product.categoryHref || `/${product.categorySlug}`}` }]
        : []),
      { '@type': 'ListItem', position: product.categoryName ? 4 : 3, name: product.name, item: productUrl },
    ],
  };

  // FAQs stay visible for shoppers. FAQPage markup is not used because Google
  // limits FAQ rich results to authoritative government and health sites.
  const categoryHref = product.categoryHref || (product.categorySlug ? `/${product.categorySlug}` : '/shop');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }} />
      <ProductViewTracker
        productId={product.id}
        name={product.name}
        category={product.categoryName}
        price={price}
      />

      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: 'Shop', href: '/shop' },
              ...(product.categoryName && product.categorySlug
                ? [{ label: product.categoryName, href: categoryHref }]
                : []),
              { label: product.name },
            ]}
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12">
          <div>
            <ProductGallery
              images={images}
              name={product.name}
              emoji={product.emoji}
              categoryName={product.categoryName}
              badge={product.badge}
              percent={percent}
              wishlistSlot={<WishlistButton product={product} />}
            />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white p-3.5">
                <TruckIcon className="mt-0.5 h-5 w-5 shrink-0 text-ruby-600" />
                <div>
                  <p className="text-xs font-semibold text-ink">Delivery from Peshawar</p>
                  <p className="mt-0.5 text-[11px] text-muted">Time depends on your city</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white p-3.5">
                <ArrowPathIcon className="mt-0.5 h-5 w-5 shrink-0 text-ruby-600" />
                <div>
                  <p className="text-xs font-semibold text-ink">Returns per policy</p>
                  <p className="mt-0.5 text-[11px] text-muted">Read the return policy</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <Link
              href={categoryHref}
              className="text-xs font-bold uppercase tracking-[0.18em] text-ruby-600 hover:text-ruby-700"
            >
              {product.categoryName}
            </Link>
            <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              {stats.total > 0 ? (
                <>
                  <RatingStars rating={stats.average} count={stats.total} showValue size="md" />
                  <a href="#reviews" className="text-xs font-medium text-ruby-600 hover:underline">
                    Read reviews
                  </a>
                </>
              ) : (
                <a href="#reviews" className="text-xs font-medium text-muted hover:text-ruby-600">
                  No reviews yet — write the first
                </a>
              )}
            </div>

            {product.shortDescription && (
              <p className="mt-4 text-sm leading-6 text-charcoal-600">{product.shortDescription}</p>
            )}

            <div className="mt-5 flex flex-wrap items-end gap-3">
              <span className="text-3xl font-extrabold text-charcoal-900">{formatPKR(price)}</span>
              {product.salePrice && product.salePrice < product.price && (
                <span className="pb-1 text-base text-charcoal-400 line-through">{formatPKR(product.price)}</span>
              )}
              {percent != null && (
                <span className="mb-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                  Save {formatPKR(product.price - price)} ({percent}%)
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-charcoal-400">
              Price inclusive of all taxes. Delivery charges are calculated at checkout. A {formatPKR(COD_FEE)} Cash on Delivery fee applies if you choose COD.
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-charcoal-600">
              <div>
                <dt className="sr-only">Availability</dt>
                <dd className={`flex items-center gap-2 font-semibold ${inStock ? 'text-emerald-700' : 'text-rose-600'}`}>
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {inStock ? `In stock${product.stockQuantity <= 5 ? ` — only ${product.stockQuantity} left` : ''}` : 'Out of stock'}
                </dd>
              </div>
              {product.sku && (
                <div>
                  <dt className="inline text-muted">SKU: </dt>
                  <dd className="inline font-medium text-ink">{product.sku}</dd>
                </div>
              )}
            </dl>

            <ProductPurchasePanel product={product} />

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <WishlistButton product={product} showLabel className="flex-1" />
              <TrackedWhatsAppLink
                href={whatsappHref}
                placement="product_page"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#128C4A] bg-[#128C4A]/5 px-4 py-2.5 text-sm font-semibold text-[#0B6B38] transition hover:bg-[#0E7A3F] hover:text-white"
              >
                <ChatBubbleLeftRightIcon className="h-4 w-4" /> Ask on WhatsApp
              </TrackedWhatsAppLink>
            </div>

            <div className="mt-6 space-y-3 rounded-2xl border border-line bg-white p-4">
              <div className="flex items-start gap-2.5 text-xs text-charcoal-600">
                <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" />
                <span>
                  Dispatched from Peshawar. Delivery time depends on your city — see the{' '}
                  <Link href="/shipping-policy" className="font-semibold text-ruby-700 hover:underline">
                    shipping policy
                  </Link>
                  .
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-charcoal-600">
                <CreditCardIcon className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" />
                <span>Payment options: {paymentMethods.map((method) => method.label).join(', ')}.</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-charcoal-600">
                <ArrowPathIcon className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" />
                <span>
                  Returns accepted within 7 days of delivery if unused and in original packaging — see the{' '}
                  <Link href="/return-policy" className="font-semibold text-ruby-700 hover:underline">
                    return policy
                  </Link>
                  .
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-charcoal-600">
                <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" />
                <span>
                  Questions?{' '}
                  <Link href="/contact-us" className="font-semibold text-ruby-700 hover:underline">
                    Contact support
                  </Link>{' '}
                  or message us on WhatsApp during business hours.
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-[11px] text-charcoal-500">
              {product.brand && (
                <p><span className="font-semibold text-charcoal-700">Brand:</span> {product.brand}</p>
              )}
              {product.categoryName && (
                <p><span className="font-semibold text-charcoal-700">Category:</span> {product.categoryName}</p>
              )}
            </div>
          </div>
        </div>

        {/* Product details, benefits and specifications */}
        <section className="mt-12 grid grid-cols-1 gap-8 border-t border-line pt-10 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">Product details</h2>
            <div className="prose-ruby mt-4 text-sm">
              {(content.paragraphs.length > 0
                ? content.paragraphs
                : [product.shortDescription || product.description || '']
              )
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
            </div>

            {content.highlights.length > 0 && (
              <>
                <h3 className="mt-7 font-editorial text-lg font-semibold text-ink">Key benefits</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-charcoal-600">
                  {content.highlights.map((item, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckBadgeIcon className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {content.howToUse.length > 0 && (
              <>
                <h3 className="mt-7 font-editorial text-lg font-semibold text-ink">How to use</h3>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-charcoal-600">
                  {content.howToUse.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </>
            )}

            {content.note && (
              <p className="mt-5 rounded-2xl border border-line bg-white p-4 text-xs leading-5 text-muted">
                <span className="font-semibold text-ink">Please note: </span>
                {content.note}
              </p>
            )}
          </div>

          <div className="space-y-4">
            {content.specs.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h3 className="font-editorial text-lg font-semibold text-ink">Specifications</h3>
                <dl className="mt-3 divide-y divide-line text-xs">
                  {content.specs.map((spec) => (
                    <div key={spec.label} className="grid grid-cols-[110px_1fr] gap-3 py-2">
                      <dt className="font-semibold text-charcoal-700">{spec.label}</dt>
                      <dd className="text-charcoal-600">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h3 className="font-editorial text-lg font-semibold text-ink">Delivery & returns</h3>
              <dl className="mt-3 space-y-3 text-xs text-charcoal-600">
                {SHIPPING_ZONES.map((zone) => (
                  <div key={zone.province}>
                    <dt className="font-semibold text-charcoal-800">{zone.province}</dt>
                    <dd>
                      {zone.estimatedDays.replace(' days', '').replace('-', '–')} working days · {formatPKR(zone.rate)} · free over {formatPKR(zone.freeShippingMin)}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt className="font-semibold text-charcoal-800">Returns</dt>
                  <dd>7 days from delivery, unused and in original packaging.</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-5 text-charcoal-500">
                A {formatPKR(COD_FEE)} Cash on Delivery fee applies to COD orders and is shown at checkout.
              </p>
              <Link href="/shipping-policy" className="mt-4 inline-block text-xs font-semibold text-ruby-600 hover:underline">
                Read the full shipping policy →
              </Link>
            </div>

            <div className="rounded-2xl bg-blush/40 p-5">
              <h3 className="text-sm font-bold text-ink">Need help deciding?</h3>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                Message our team on WhatsApp or email us. We usually reply within a few hours during business days.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/contact-us" className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-ruby-700 shadow-sm hover:bg-blush">
                  Contact support
                </Link>
                <TrackedWhatsAppLink
                  href={whatsappHref}
                  placement="product_help_card"
                  className="rounded-full bg-[#0E7A3F] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0B6B38]"
                >
                  Chat on WhatsApp
                </TrackedWhatsAppLink>
              </div>
            </div>
          </div>
        </section>

        {/* Real category FAQs */}
        {faqs.length > 0 && (
          <section className="mt-12 border-t border-line pt-10" aria-labelledby="product-faq-heading">
            <p className="eyebrow">Helpful answers</p>
            <h2 id="product-faq-heading" className="section-title mt-1 text-2xl">
              Frequently asked questions
            </h2>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {faqs.map((faq) => (
                <details key={faq.question} className="group rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-ink marker:hidden">
                    <span className="flex items-start justify-between gap-3">
                      {faq.question}
                      <span className="text-ruby-600 transition group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section id="reviews" className="mt-12 border-t border-line pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-ink">Customer reviews</h2>
              <p className="mt-1 text-xs text-charcoal-500">Approved reviews from Ruby&apos;s customers.</p>
            </div>
            {stats.total > 0 && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5">
                <span className="text-2xl font-extrabold text-amber-700">{stats.average.toFixed(1)}</span>
                <div>
                  <RatingStars rating={stats.average} />
                  <p className="text-[10px] text-amber-700">{stats.total} review{stats.total === 1 ? '' : 's'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
            <div className="space-y-4">
              {stats.total > 0 && (
                <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h3 className="text-sm font-bold text-charcoal-900">Rating breakdown</h3>
                  <div className="mt-3 space-y-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = stats.distribution[star - 1];
                      const width = stats.total ? Math.round((count / stats.total) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2 text-[11px] text-charcoal-500">
                          <span className="w-8">{star} ★</span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div className="h-full rounded-full bg-amber-400" style={{ width: `${width}%` }} />
                          </div>
                          <span className="w-6 text-right">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {user ? (
                <ReviewForm productId={product.id} />
              ) : (
                <div className="rounded-2xl border border-dashed border-line bg-white p-5 text-center">
                  <p className="text-sm font-semibold text-charcoal-800">Bought this item?</p>
                  <p className="mt-1 text-xs text-charcoal-500">Sign in to share a review with other shoppers.</p>
                  <Link href={`/account/login?redirect=/product/${product.slug}`} className="btn-primary mt-3 w-full py-2 text-sm">
                    Sign in to review
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-charcoal-500">
                  No reviews yet. Be the first to review this product.
                </div>
              ) : (
                reviews.map((review) => (
                  <article key={review.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush text-xs font-bold text-ruby-700">
                          {review.authorName.charAt(0)}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-charcoal-900">{review.authorName}</p>
                          <p className="text-[10px] text-charcoal-400">{formatDate(review.createdAt)}</p>
                        </div>
                      </div>
                      <RatingStars rating={review.rating} />
                    </div>
                    {review.title && <h3 className="mt-3 text-sm font-bold text-charcoal-900">{review.title}</h3>}
                    {review.comment && <p className="mt-1.5 text-sm leading-6 text-charcoal-600">{review.comment}</p>}
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {boughtTogether.length > 0 && (
          <FrequentlyBoughtTogether current={product} products={boughtTogether} />
        )}

        {related.length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <div className="mb-6 flex items-end justify-between gap-3">
              <div>
                <p className="eyebrow">You may also like</p>
                <h2 className="section-title mt-1 text-2xl">More from {product.categoryName}</h2>
              </div>
              <Link href={categoryHref} className="text-sm font-semibold text-ruby-600 hover:text-ruby-700">
                View collection
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
