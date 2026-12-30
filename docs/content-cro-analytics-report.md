# Content, Essential Pages, CRO and Analytics Report

Date: 30 December 2026

## 19. Content and journal strategy

- Added six editorial sections in `src/lib/journal.ts`: Beauty Guides, Jewellery Guides, Hair Care Guides, Wellness Guides, Shopping Guides and Gift Guides.
- `/blog` now filters by category (`/blog?category=Jewellery%20Guides`) and shows a count for each section. Filtered views use `noindex, follow` and canonical `/blog`.
- Articles render safe headings, bullet lists, bold text and links through `src/components/blog/ArticleContent.tsx`. External links open in a new tab with `rel="noopener noreferrer"`.
- Published 10 new original guides (one per suggested topic) and updated the existing summer skincare guide. Total published: 11.
- Archived two old off-catalogue posts (earbuds, home gym) instead of deleting them. They stay in the database but are no longer public or in the sitemap.
- Content is seeded once through `database/2026-12-30-journal.sql` and the `applied_imports` ledger, so later admin edits are kept.
- Every article has a unique meta title, meta description, excerpt and internal links. A link check confirmed 74 unique internal links resolve to active categories, products, guides or store pages.
- External references point to official AAD, NHS and WHO pages. The web was unavailable during this work, so these URLs were not fetched. Spot-check them before launch.

### Published guides

| Guide | Category |
| --- | --- |
| Best Beauty and Personal Care Products to Buy Online in Pakistan | Beauty Guides |
| A Simple Skincare Routine for Humid Pakistani Summers (updated) | Beauty Guides |
| How to Choose Skincare Accessories | Beauty Guides |
| How to Choose Jewellery for Everyday Wear | Jewellery Guides |
| How to Care for Anti-Tarnish Jewellery | Jewellery Guides |
| Best Hair Accessories for Women | Hair Care Guides |
| How to Choose the Right Hair Styling Tools | Hair Care Guides |
| Women's Wellness and Comfort Shopping Guide | Wellness Guides |
| Best Gifts for Women in Pakistan | Gift Guides |
| Best Everyday Accessories for Women | Shopping Guides |
| Practical Travel Accessories for Women | Shopping Guides |

## 20. Essential pages audit

Pages checked: About Us, Contact Us, FAQs, Privacy Policy, Terms and Conditions, Shipping and Delivery, Returns and Exchanges, Refund Policy, Payment Information, Order Tracking.

Changes made for consistency and honesty:

- **Payment methods page** now lists only methods that are actually configured (`PAYMENT_*`), matching checkout. Unconfigured digital methods are described as available only when shown at checkout.
- **COD fee disclosure**: the Rs. 100 Cash on Delivery fee is now stated on the payment page, FAQ, shipping policy, product pages, cart and checkout.
- **Shipping consistency**: the product page now lists every province with the same rate, delivery time and free-delivery threshold as the shipping policy and `SHIPPING_ZONES`.
- **Digital payment wording** on the About page, FAQ, home trust strip, shop trust section and footer now says "when available" instead of implying every method is always accepted.
- **Refund and returns pages**: removed the unsupported store-credit promise. Exchanges now point to the refund policy when a replacement is unavailable.
- **Tracking page**: removed the "real time" claim from the meta description.
- **Privacy and cookie policies**: updated for optional analytics consent and the local storage keys used. Last-updated date changed to 30 December 2026 where content changed.
- **Affiliate disclosure**: not applicable. The store does not use affiliate links, so no page was created.
- Terms and conditions had no conflicting claims and were left unchanged.

## 21. Conversion rate optimisation

Already present before this work: clear add-to-cart and buy-now buttons, mega menu, shipping information, PKR pricing with sale savings, genuine approved reviews, related products, frequently bought together, wishlist, coupons, guest checkout and WhatsApp help.

Added or improved:

- **Accurate coupon display**: the cart now loads active, in-date coupons from the database and shows real terms (for example "10% off on orders over Rs. 1,500 (max Rs. 1,000)"). The old "10% off your first order" hint was removed because no first-order rule exists.
- **Cart helpers**: shipping and COD fee explanation with a link to the shipping policy, plus a "Ask about my cart on WhatsApp" link that pre-fills the cart items and total.
- **Cart reminder**: `CartReminder` shows a small reminder card once per browser session when a visitor returns with saved items. It is hidden on cart, checkout, order confirmation and admin pages.
- **Checkout**: a coupon reminder links back to the cart when no coupon is applied. Order summary already shows shipping and the COD fee before the order is placed.
- **Order confirmation**: receipt sharing now links directly to WhatsApp with the order number.
- **Filtered shop search** remains index-safe and keeps its empty-state recovery links.

Not added: product bundles, new first-order or returning-customer discounts, extra free-shipping thresholds, and gift wrapping. No commercial terms for these were provided. Existing `RUBY10` and `WELCOME500` coupons and the existing free-shipping thresholds are unchanged and are calculated by the same server-side code as before.

## 22. Analytics and tracking

Configuration: set `NEXT_PUBLIC_GA_ID` and/or `NEXT_PUBLIC_GTM_ID`. No ID is hardcoded. Scripts load only after the visitor selects "Accept analytics" in the consent banner. If the visitor declines, no analytics script loads and no event is sent. The choice is stored in `localStorage` as `rubys_analytics_consent_v1`.

| Journey step | Event | Where |
| --- | --- | --- |
| Product view | `view_item` | Product page |
| Search usage | `search` | Shop search results (also kept in `search_logs`) |
| Add to cart | `add_to_cart` | Cart context (all add buttons, buy now, wishlist) |
| Remove from cart | `remove_from_cart` | Cart context (remove, decrease, clear) |
| Begin checkout | `begin_checkout` | Checkout form (once per mount) |
| Payment selection | `add_payment_info` | Checkout payment radios |
| Purchase completion | `purchase` | Order confirmation page |
| Coupon usage | `coupon_applied` | Successful coupon validation; coupon also included in `purchase` |
| Newsletter subscription | `newsletter_subscribe` | Newsletter form (new subscribers only) |
| WhatsApp clicks | `whatsapp_click` | Floating button, footer, contact, about, product, cart, shop trust, order confirmation |

Duplicate purchase protection: `PurchaseTracker` stores `rubys_purchase_tracked_v1:<orderNumber>` in local storage after a successful send. Reloading or revisiting the confirmation page does not send a second `purchase` event for the same order.

Notes:

- If both GA4 and GTM are configured, events go to GA4 through `gtag` and to GTM through `dataLayer`. Avoid adding a second GA4 tag inside GTM to prevent double counting.
- The tracking bridge was tested in Node with a fake browser window: events are blocked before consent, blocked when no ID is set, held in a queue before the bridge starts, and then sent to both gtag and the GTM dataLayer. A live GA4/GTM test in a browser was not possible because no ID is configured in this environment.
- Early events (product view, search, checkout start, purchase) are queued until the analytics bridge starts, so they are not lost if they fire during page load.
- Cart coupon display, the cart reminder and consent banner are client-rendered, so server HTML checks cannot show them. The server payload sent to the cart page does include both active coupons with their real terms. A browser check is recommended after setting a test GA4 ID.

## Checks run

- `npm run type-check` passed.
- `npm run build` passed.
- `npm run db:migrate` applied `2026-12-30-journal.sql` once; existing products, users and orders were preserved.
- Production server checks passed for: journal listing and category filter, archived post 404, article headings/links, payment page method list and COD fee, FAQ, shipping policy, About page, product page shipping zones and COD fee, sitemap inclusion/exclusion, and no analytics scripts when no ID is set.
- Not checked: browser interaction for consent, analytics events, cart coupon buttons and the cart reminder; real GA4/GTM receipt; external reference URLs.
