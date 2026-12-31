# Rubys.pk — QA and Testing Report

Date: 2026-12-31
Environment: Windows, Node 22, Next.js 15.5.31 production server
- Storefront server: `http://127.0.0.1:3000` (real `data/rubys.db`, read-only checks)
- QA server: `http://127.0.0.1:3001` using a copy of the database at
  `C:/Users/ok/AppData/Local/Temp/qa-rubys.db` for all data-changing tests.

No products, orders, customers, reviews or payment records were deleted. The real database was
not modified by the QA runs.

## Commands run

```bash
npm run type-check
npm run build
node /tmp/qa-functional.mjs   # against :3001 (DB copy)
node /tmp/qa-admin.mjs        # against :3001 (DB copy, temporary QA password)
node /tmp/qa-seo.mjs          # against :3000
node /tmp/qa-pwa.mjs          # against :3000
node /tmp/qa-overflow.mjs     # CDP, 375px, against :3000
node /tmp/qa-pwanav.mjs       # CDP service worker + install button/dialog
node /tmp/qa-browser.mjs      # CDP responsive, axe, performance, interactions
```

## Results

### Build and types
- `npm run type-check`: pass.
- `npm run build`: pass. All routes compiled; first load JS for the home page 142 kB.

### Functional (81/81 passed)
- Customer registration, login, logout and session checks.
- Forgot-password returns a helpful 503 when SMTP is missing; reset-token flow verified by
  inserting a token in the DB copy, reset works and old sessions are revoked.
- Product pages, search suggestions, empty search.
- Coupon `RUBY10` and `WELCOME500`.
- Cash on Delivery order with `RUBY10`: subtotal 1,799, discount 180, shipping 150, COD fee 100,
  total 1,869; stock decreased 44 → 43; coupon used 0 → 1.
- Order confirmation privacy and tracking.
- Form validation, contact form, newsletter, reviews.
- CSRF: cross-origin POST rejected with 403.
- Admin pages/API: guest gets redirect/401, customer gets redirect/401.
- Security headers present; `X-Powered-By` absent.
- Login rate limit returns 429 after repeated failures.

### Admin flow (10/10 passed, DB copy)
- Guest redirected from `/admin` (307).
- Wrong admin password rejected (401).
- Correct login for `shop@rubys.pk` works and sets the session cookie.
- `/admin`, `/admin/products`, `/api/admin/products` reachable after login.
- Logout succeeds; `/admin` blocked again (307) and admin API blocked (401).

### SEO (78/78 passed, 7 warnings)
- All 299 sitemap URLs return 200 (246 products, 26 category URLs, 11 blog posts, 16 static).
- Titles, meta descriptions, canonicals, single H1 and JSON-LD parse cleanly.
- Noindex present on cart, checkout, wishlist, account, admin login, order confirmation and
  search pages.
- All 2,208 checked images have alt text.
- 121 unique internal links crawled, 0 broken.
- 36/36 legacy redirects resolve to 200 targets.
- Structured data includes OnlineStore, WebSite, CollectionPage, BreadcrumbList, Product and
  Article; `aggregateRating` only on products with real reviews.
- Warnings: some titles over 65 characters, some meta descriptions outside 50–165 characters,
  48 of 246 products have no photo (Product JSON-LD omits `image`).

### PWA and brand checks (24/24 passed)
- Manifest served with brand red theme `#E50914`, standalone display, 192/512/apple icons.
- Service worker served with no-store cache header and offline fallback page present.
- Header contains "Install App" and logo alt "Rubys.pk Official Logo".
- CSS contains the new red/soft-background/border values and no old dusty-rose colour.
- Admin login page served with noindex; `/admin` blocks guests.

### PWA browser check
- Service worker registered and active with scope `http://127.0.0.1:3000/`.
- Install button visible, text "Install App", background `rgb(229, 9, 20)`, white text.
- Clicking the button with no browser prompt opens the instructions dialog; "Got it" closes it.
- Native `beforeinstallprompt` prompt was not triggered in headless Chrome; needs an HTTPS
  browser/device test.

### Responsive
- CDP probe at 375×812 for home, cart with an item and checkout with an item:
  `window.innerWidth` 375, `document.documentElement.scrollWidth` 375 and body scroll width 375
  on all three pages.
- Remaining elements that extend past the viewport are either inside the intentional horizontal
  category scroller or are clipped decorative blur circles inside `overflow-hidden` sections.
- The earlier hero text/button clipping on mobile home and item-row clipping on mobile cart are
  fixed by single-column grid tracks and `min-w-0` on grid children.

### Accessibility (axe-core 4.10.2)
- Desktop and mobile checks: 0 violations on home, shop, category, product, cart, checkout, blog,
  article, contact, track order and payment methods.
- Colour contrast issues from earlier runs are fixed by the new palette (secondary text
  `#666666` on soft backgrounds, deep red accents, darker WhatsApp link text).

### Browser interactions and performance (CDP)
- Wishlist click stores the item and `/wishlist` shows it.
- Add to cart works (item price 2,586); coupon `RUBY10` applies discount 259 on cart.
- Checkout shows the item, COD option, COD fee 100, 14 form inputs and terms checkbox.
- Search "serum" returns 6 suggestions with links.
- Mobile menu opens (aria-expanded true, 15 visible links, no page overflow).
- 0 console errors, 0 failed requests.
- Lab timings (local production server, mobile emulation with 4× CPU throttle and 1.6 Mbps /
  150 ms throttle; desktop unthrottled):
  - Mobile: FCP/LCP 108–356 ms, CLS 0, TBT 0–8 ms, TTFB 16–88 ms.
  - Desktop: FCP/LCP 104–344 ms, CLS 0–0.0009, TBT 0 ms, TTFB 21–78 ms.
  - Transfer 730–1,196 kB per page including images (JS 446–526 kB) on a cold local profile.
- Lighthouse 13.9.1 / 12.8.2 could not produce a local score because the headless Chrome trace
  failed with `NO_NAVSTART`. Run PageSpeed Insights on the deployed HTTPS site for official
  field/lab scores.

## Screenshot review
- Reviewed after the fixes: home (desktop 1350px and mobile 412px layout captured at 375px viewport
  in probe), cart mobile, checkout mobile. Header logo, red Install App button, red hero,
  white cards and mobile layout look correct.
- Product mobile screenshot was not reviewed in this final pass; no layout change was made to the
  product page after the earlier responsive run.

## Not tested / limitations
- Native PWA install prompt and install on physical Android/iOS devices (needs HTTPS).
- Real admin password change on the live database (owner password not supplied).
- SMTP email delivery (no SMTP configured).
- Live payment gateways (only COD is configured and tested).
- External tools: PageSpeed Insights, Search Console, Rich Results test, Merchant Center.
- Real device testing on tablets and iPhones; checked with Chrome device emulation only.
