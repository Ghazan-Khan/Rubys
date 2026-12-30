# Performance, accessibility and error-handling report (30 December 2026)

## Performance

### Done in this pass

- **Indexes**: new indexes on the catalog query path (`is_active, deleted_at, category_id, created_at`), category + date, product name, product images by product, approved reviews by product, orders by date and guest email, and redirect lookup. Applied automatically through the migration ledger (`idx_perf_2026_12_30`).
- **Images**: `next/image` serves WebP/AVIF. Optimised image cache raised to 30 days (`minimumCacheTTL`). Static `/_next/static` assets are cached for one year as immutable. `/images/*` gets 7 days with stale-while-revalidate. Uploaded media is already WebP, 1600 px max, immutable.
- **JavaScript**: `optimizePackageImports` for `@heroicons/react` so only used icons ship. GA4 and GTM load only when valid IDs are set in the environment. No other third-party scripts.
- **Fonts**: Inter, Playfair Display and Noto Nastaliq Urdu load through `next/font` with `display: swap`. Inter and Playfair are preloaded; the Urdu font loads only when used (`preload: false`), which keeps its large file off the critical path.
- **Caching and compression**: gzip/brotli compression is on, static assets and images have long cache headers, and the media endpoint answers 304 on ETag match.
- **Pagination**: product listings use SQL `LIMIT/OFFSET` with a separate count query and 24 products per page.

### Measured locally

- `/shop` server response about 150 ms, product page about 45 ms on the local production server (first request after start; SQLite in the same machine).
- Home page image via `/_next/image` returns WebP/AVIF to browsers (JPEG for a client that does not accept them), 5.8 KB for the logo variant, cached 30 days.

### Not done or not verified

- **Core Web Vitals (LCP, INP, CLS) were not measured in a real browser.** Run PageSpeed Insights or Lighthouse on the deployed HTTPS site and check field data in Search Console.
- Every page is still rendered on each request because the header reads the session cookie. HTML could be cached at the CDN for guests only after a larger refactor of the header. SQLite queries are fast, so this was left as is.
- Remote supplier images come from third-party hosts. They are optimised by `next/image`, but delivery speed depends on those hosts. Upload key product images to `/api/media` for full control.
- HTTP/2 or HTTP/3, CDN and server response-time monitoring depend on the host. Enable them in the hosting panel.
- `next.config.ts` image `remotePatterns` still allows any HTTPS host because product images come from several supplier domains. Tighten it if you move all images to your own storage.

## Accessibility (WCAG 2.2 AA where practical)

### Fixed in this pass

- Product image thumbnails: replaced incomplete tab roles with a labelled group and `aria-pressed` buttons; the image counter is announced (`aria-live`).
- Add to cart: screen-reader announcement when an item is added (product cards and product page).
- Out-of-stock product: the status line says the item is out of stock and suggests the next step; buttons are disabled with clear text.
- Review form: star buttons report `aria-pressed`; success and error messages use `role="status"` / `role="alert"`.
- Coupon form: result message is announced.
- Checkout: the error banner has an id and the submit button is linked to it with `aria-describedby`; the banner already had `role="alert"`.
- Empty search and filter results: announced with `role="status"`.
- Page error screen: `role="alert"`, clear recovery actions (try again, home, contact).

### Already present

- Skip-to-content link, one H1 per page, section landmarks with `aria-labelledby`, labelled nav landmarks.
- Visible focus outline on all interactive elements (`:focus-visible` global rule plus button styles).
- Form labels on all inputs, `aria-label` on icon-only buttons (cart, wishlist, menu, quantity), `aria-expanded`/`aria-controls` on menus.
- Alt text from product and category names; decorative emoji hidden with `aria-hidden`.
- Reduced-motion media query turns off smooth scroll and animations.
- Brand colours were adjusted earlier so the main buttons meet AA contrast.

### Needs a manual pass

- Automated contrast and keyboard checks across every page were not run. Run Lighthouse accessibility or axe DevTools on home, shop, product, cart and checkout.
- Admin screens were not reviewed for accessibility.
- Mobile menu and mega menu work with keyboard (Escape closes, buttons toggle), but a focus trap is not implemented inside the mega menu.

## Error handling

| Case | Handling |
|------|----------|
| Page not found | Custom 404 with home, shop, track order, FAQ, contact and blog links. Returns status 404 and `noindex`. |
| Server or page failure | `error.tsx` with try again, home and contact actions, `role="alert"`. `global-error.tsx` for root failures. Cart is kept in local storage. |
| Empty search or filter results | Message with "Clear filters", "Browse all products" and related collection links. |
| Invalid forms | Field-level validation on the server and client with plain messages; errors shown in `role="alert"` boxes. |
| Checkout failure | Order API returns a clear message for each case (invalid email or phone, city not covered, payment method not configured, terms not accepted, out of stock). The form shows it and keeps all entered data. The cart is cleared only after a confirmed order. |
| Payment method not configured | Checkout lists only configured payment methods; the API rejects unconfigured ones with 400. |
| Network error | Client forms catch fetch failures and ask the user to try again; the button is re-enabled. |
| Out of stock | Disabled buttons labelled "Out of stock", status text with next step, and the order API rejects quantities above stock. |

Not verified: a real payment failure (online payments are not connected), and the browser network-error path (kept simple and reviewed in code only).
