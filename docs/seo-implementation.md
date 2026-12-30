# SEO implementation notes

## What is implemented in code

- **Meta tags**: every indexable page has its own title, meta description, canonical URL and Open Graph tags. `SITE.url` is normalised (no trailing slash) so canonical and schema URLs are clean.
- **Duplicate product meta**: when two near-identical supplier products share a title or description, the product SKU is added to the title and the description. Example: `... Hoodie – MKZ-771821`.
- **H1 and headings**: one H1 per page (home, shop, category, product, sale, blog, policies). Sections use H2/H3.
- **Structured data**:
  - `OnlineStore` (with logo, contact point and the payment methods really enabled) and `WebSite` in the root layout.
  - `CollectionPage` + `BreadcrumbList` on category pages.
  - `Product` + `Offer` (PKR, live price, real stock, up to 10 images) + `BreadcrumbList` on product pages.
  - `AggregateRating` only when the product has approved customer reviews. The value comes from those real reviews, not from the seeded rating column.
  - `Article` (headline, image, author, publisher, datePublished, dateModified) + `BreadcrumbList` on blog posts.
  - No `FAQPage` markup. Visible FAQs stay on pages, but Google limits FAQ rich results to authoritative government and health sites.
- **Robots and indexability**: `robots.txt` blocks `/account`, `/admin`, `/cart`, `/checkout`, `/order-confirmation`, `/wishlist` and `/api/`. Filtered shop, sale and search URLs are `noindex, follow`. The 404 page returns status 404 and `noindex`.
- **Sitemap**: `/sitemap.xml` lists static pages, active departments and subcategories, products, `/sale` and published blog posts with last-modified dates.
- **Google Merchant Center feed**: `/merchant-feed.xml` (RSS 2.0 with `g:` tags) lists live products with real price, sale price, stock, brand and image.
- **Internal links**: footer uses live categories (fixed stale fallback links). Blog posts link to related departments. Product pages link to category, related products, frequently bought together (real order data only) and policies.
- **Images**: `next/image` with sizes and lazy loading by default; hero and first product image use priority; alt text from product/category names.
- **Analytics**: GA4 and GTM scripts load only when `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_GTM_ID` hold valid IDs. With empty values nothing loads.

## Environment values

```bash
NEXT_PUBLIC_SITE_URL=https://rubys.pk      # required in production for canonicals and schema
NEXT_PUBLIC_GSC_VERIFICATION=""            # Google Search Console HTML tag token
NEXT_PUBLIC_BING_VERIFICATION=""           # optional
NEXT_PUBLIC_GA_ID=""                       # G-XXXXXXX
NEXT_PUBLIC_GTM_ID=""                      # GTM-XXXXXXX
```

## Manual steps that cannot be done from code

1. Set `NEXT_PUBLIC_SITE_URL=https://rubys.pk` on the production server and redeploy.
2. In Google Search Console, add the domain property, verify it (DNS or the `NEXT_PUBLIC_GSC_VERIFICATION` token), then submit `https://rubys.pk/sitemap.xml`.
3. Validate one product page, one category page and one blog post with the Rich Results Test and the Schema.org Validator.
4. Add GA4 / GTM IDs to the server environment only after the property exists.
5. Submit `https://rubys.pk/merchant-feed.xml` in Google Merchant Center after the account and website claim are verified.
6. Check HTTPS and the `www` to non-`www` redirect at the hosting level.
7. Keyword research is a manual task. The current copy targets Pakistan-focused commercial intent for beauty, jewellery, fashion, hair care, home essentials and gifts based on the real catalogue. Review demand with Search Console data after launch.
