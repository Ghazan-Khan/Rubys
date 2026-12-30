# Ruby's.pk — Technical Audit (30 Dec 2026)

Scope: repository `Ghazan-Khan/Rubys` as cloned into this workspace, commit `6de2b31` plus the local `database.sql` fix.

## 1. Stack and architecture

| Layer | Current implementation |
| --- | --- |
| Framework | Next.js 15.5.31 (App Router), React 19 |
| Language | TypeScript 5.6, strict mode |
| Styling | Tailwind CSS 3.4, custom tokens in `tailwind.config.ts` and `src/app/globals.css` |
| Database | SQLite through Node's built-in `node:sqlite` (`src/lib/db.ts`), file at `DATABASE_PATH` (default `./data/rubys.db`) |
| Auth | Custom cookie sessions (`rubys_session`, 30 days, HttpOnly, SameSite=Lax, Secure in production), scrypt password hashes |
| Media | `sharp` → WebP BLOBs in `media` table, served by `/api/media/:id` |
| Email | Optional SMTP through `nodemailer`; failures are logged, never block checkout |
| Hosting | Hostinger Node.js with GitHub auto-deploy; persistent data dir outside the release folder |
| Size | 180 TS/TSX files, 74 API routes + pages, 63 components, 21 lib modules |
| Seed data | 49 categories (8 departments + 41 subcategories), 246 products, 2 coupons, 3 blog posts, 1 demo customer |

## 2. Functionality that must be preserved

- Storefront: home, `/shop` with search, filters, sorting, pagination; `/<department>` and `/<department>/<subcategory>` landing pages; legacy `/category/<slug>` 301 redirects; `/product/<slug>`; `/blog`.
- Cart and wishlist stored in browser storage; coupon validation API with server-side re-check at checkout.
- Checkout: guest and signed-in; province shipping zones; COD (Rs. 100 fee), bank transfer, JazzCash, Easypaisa; server-authoritative pricing in `src/lib/orders.ts`.
- Orders: creation, stock update, confirmation page, tracking by order number + phone, status history.
- Accounts: register, login, profile, password, addresses, order history.
- Admin: separate login with rate limiting, origin checks, audit log, product CRUD with media upload, order fulfillment, categories, banners, settings, coupons, blog, reviews, messages, email logs.
- Content and policy pages: about, contact, FAQ, shipping, returns, refunds, privacy, terms, cookies, payment methods.

## 3. Security findings

| # | Severity | Finding | Action |
| --- | --- | --- | --- |
| S1 | Medium | JSON-LD injected with `JSON.stringify(...)` without escaping `<` in `layout.tsx`, `product/[slug]`, `blog/[slug]`, `faq`. Admin-controlled text containing `</script>` can break out. | Escape `<` as `\u003c` everywhere. |
| S2 | Medium | Google and Bing verification tokens are hardcoded as fallback values in `layout.tsx`. | Keep only env values; omit the verification block when env vars are empty. |
| S3 | Medium | `next.config.ts` allows `images.remotePatterns` for every HTTPS hostname (`**`). Any site URL saved in admin banners/media can be optimized by the server. | Restrict to expected hosts, or document the risk. Kept open for admin-entered banner images and documented here. |
| S4 | Low | Storefront responses have no Content-Security-Policy or HSTS header; only `/admin` sets security headers. | Add baseline headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production) to non-admin routes without breaking inline JSON-LD. |
| S5 | Low | `README.md` publishes demo account credentials (`demo@rubys.pk` / `Demo@1234`) and the demo order and phone. | Do not ship the demo account to production; remove or rotate before launch. Documented only, not edited. |
| S6 | Info | No real secrets or API keys found in tracked files. `.env.local` is gitignored. SMTP and payment credentials are env-only. | Keep `.env.local` and `backups/` out of git. |
| S7 | Positive | SQL is parameterized (no template interpolation with user input found); auth cookies are HttpOnly/SameSite/Secure; admin routes check session, role, origin and rate limit; order totals are computed on the server. | Maintain. |

Backup created before changes: `backups/rubys-<timestamp>.db` (not committed).

## 4. SEO findings

| # | Severity | Finding | Action |
| --- | --- | --- | --- |
| E1 | High | Fabricated testimonials on the home page ("Ayesha K.", "Zainab M.", "Fatima N.", "Real customers, real orders", 5-star ratings) are not backed by real orders or reviews. | Remove the fabricated testimonials; replace with factual brand promises linked to policy pages. |
| E2 | High | Root `layout.tsx` sets `alternates.canonical: '/'`. Any page without its own `alternates` inherits a canonical pointing to the home page (cart, checkout, account, wishlist, and any future page). | Remove the root-level canonical; keep per-page canonicals. |
| E3 | High | `/shop` search and filter URLs (`?q=`, `?min=`, `?attr_=`) are indexable, creating many thin/duplicate pages. | Mark filtered/search result pages `noindex, follow`. |
| E4 | Medium | Home has no `<h1>` when no home banner is active; when a banner is active the `<h1>` is the banner headline, not the brand. | Give the home hero the single `<h1>`; banners use `<h2>`. |
| E5 | Medium | Product metadata has no `openGraph.images`; Product JSON-LD has no `image`. | Add image when the product has one, plus `url`/`siteName`. |
| E6 | Low | Product page "What's in the box" claims "Original packaging and care instructions" for every product without data to support it. | Reduce to factual items (the product, order confirmation with tracking). |
| E7 | Positive | Canonical category paths, legacy `/category/*` 301s, sitemap, robots, Organization/WebSite/Product/Breadcrumb/FAQ JSON-LD, breadcrumbs, meta templates already exist and work. | Keep. |

## 5. Performance findings

| # | Severity | Finding | Action |
| --- | --- | --- | --- |
| P1 | High | Fonts load from `fonts.googleapis.com` through CSS `@import`, which blocks first paint and adds two extra connections; Noto Nastaliq Urdu is loaded on every page although it is rarely used. | Move to `next/font/google` (self-hosted at build time) with CSS variables and only needed weights; drop unused weights. |
| P2 | Medium | `ProductArtwork` renders raw `<img>` without `sizes`, width/height or Next optimization. | Use `next/image` with `fill` and `sizes`. |
| P3 | Medium | Root layout uses `export const dynamic = 'force-dynamic'`, so every storefront page — including static policy pages — renders on every request. | Not changed in this pass: the header needs the session cookie and DB categories. Recommended follow-up: move header user data into a client fetch or cache layer so content pages can be static. |
| P4 | Medium | Home renders 16 featured + 12 new arrival cards with no lazy loading of off-screen images. | `next/image` lazy loads by default once P2 is done; only the hero image is `priority`. |
| P5 | Low | `compress: true`, WebP/AVIF formats, BLOB media with immutable caching are already configured. | Keep. |

## 6. Mobile and accessibility findings

- Mobile header stacks: announcement bar + logo row + search field + desktop nav hidden + separate mobile menu; the sticky header takes roughly 190 px on a phone. Redesigned to a compact row with search in the drawer/expandable block and a slimmer announcement bar.
- Trust indicators use `grid-cols-1` on phones → four stacked rows; changed to 2 columns on small screens.
- Dusty red (`#fb1b13` / rose) small text and gold eyebrow text did not meet WCAG AA (4.5:1) on white. New palette uses darker shades for text/buttons (`rose` #A25E6A, `gold` #8A6A38) and keeps dusty rose #C98591, blush #F4E4E5 and ivory #FFF9F5 for surfaces.
- Product cards show price, discount, rating, stock warning, wishlist and add-to-cart; grid is 2 columns on mobile and touch targets are ≥ 40 px. Verified visually after redesign, not with automated audits.
- Skip link, focus rings, reduced-motion media query and semantic landmarks already exist. Kept.

## 7. Database findings

- `database.sql` defined an index on `categories.parent_id` but the table did not define that column; fresh `npm run db:init` failed. Fixed by adding the migration-added columns to the schema (local change, uncommitted).
- No schema changes were needed for the redesign. No product, order, customer or review data was modified.
- `data/rubys.db` is gitignored; a backup copy was taken to `backups/`.

## 8. Conversion and brand findings

- Home had no composed hero: the first visible block was a slim promo banner or a trust strip. No single brand promise above the fold.
- Visual language mixed vivid scarlet (`ruby-*` #fb1b13) with the newer editorial ivory/rose/gold tokens and dark red gradients in header/footer. Buttons, cards and headings were inconsistent (heavy `font-extrabold` sans mixed with serif headings).
- Footer was dark burgundy gradient; brief asks for warm ivory, blush and charcoal elegance.
- No invented urgency, countdowns or popups were present; none were added.
