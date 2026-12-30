# Ruby's.pk — Redesign Implementation Plan

Design direction: premium, feminine, editorial women's lifestyle store for Pakistan. Warm ivory canvas, blush surfaces, dusty rose accent, charcoal text, muted gold details, serif headings with a clean sans body. No fake data, no new dependencies, no backend replacement.

## Phase 1 — Design system (tokens, type, primitives)

1. `tailwind.config.ts`
   - Remap the `ruby` scale to a dusty-rose ramp: 500 `#C98591` (accent), 600 `#9E5F6C` (AA on white for buttons), 700 `#854C58`, 800 `#6C3C46`, 900 `#55303A`, soft tints 50–300.
   - Semantic tokens: `ivory #FFF9F5`, `blush #F4E4E5`, `rose #A25E6A` (accessible dusty rose text), `rose-light #C98591`, `gold #8A6A38`, `gold-light #B99A62`, `ink #292526`, `muted #777171`, `line #EDE2DD`.
   - Fonts wired to CSS variables from `next/font`.
2. `src/app/globals.css`
   - Remove Google Fonts `@import` (render-blocking) and hard-coded red variables.
   - New component classes: pill primary button (dusty rose, charcoal hover), outline secondary, soft input, premium card, eyebrow label, editorial prose.
   - Keep reduced-motion rules and line clamps.
3. `src/app/layout.tsx`
   - Load Inter, Playfair Display and Noto Nastaliq Urdu with `next/font/google` (self-hosted at build time), subset latin (Urdu: arabic), only used weights.
   - Set `themeColor` to ivory/charcoal, remove hardcoded SEO verification fallbacks, remove root-level canonical (SEO E2), escape JSON-LD `<`.

## Phase 2 — Storefront redesign

1. `Header.tsx` — slim ivory announcement strip, white logo/search row with dusty rose focus states, ivory nav row with underline hover, refined mega menu, cleaner mobile drawer. Keep all existing behavior (cart count, wishlist count, keyboard, accordion).
2. `CategoryBar.tsx` — soft ivory chip strip under the nav (kept for quick department access).
3. `Footer.tsx` — deep charcoal (#292526) base with ivory text, blush/gold accents, no red gradient; same links and payment badges.
4. `HeroBanner.tsx` — new editorial hero for the home page using real featured products: brand promise, primary CTA, real product price cards, factual trust points only (no invented customer counts or ratings).
5. `src/app/page.tsx` — new home order: optional slim admin banner (h2), hero (single h1), trust strip, shop-by-department, featured products, optional second banner, new arrivals, brand promise + policy links, buying guides, newsletter.
6. Delete fabricated `Testimonials.tsx` (SEO E1).
7. `FeaturedCategories.tsx`, `ProductGrid.tsx`, `TrustIndicators.tsx`, `SlimPromoBanner.tsx` — new palette, serif headings, spacing rhythm, 2-column trust grid on mobile.
8. `ProductCard.tsx` — rounded-3xl card, blush image well, dusty rose hover, clean price row, smaller badges, full-width add-to-cart.
9. `ProductArtwork.tsx` — `next/image` with `fill`, `sizes`, lazy by default, `priority` option for hero.
10. `PageHero.tsx` — ivory/blush gradient, serif h1, gold eyebrow.
11. Product page — new palette classes, serif h1/section headings, remove unsupported "What's in the box" claims (SEO E6), add OpenGraph image (SEO E5), escape JSON-LD, factual badges only.
12. Home/shop metadata — canonical fixes, `noindex` for filtered `/shop` pages (SEO E3).

## Phase 3 — SEO, security, performance

- JSON-LD escaping for layout, product, blog, FAQ.
- Product OpenGraph images and schema `image`.
- Baseline storefront security headers in `next.config.ts` (nosniff, referrer policy, permissions policy, HSTS in production) without a CSP that would break inline JSON-LD.
- `backups/` added to `.gitignore`.

## Phase 4 — Verification

- `npm run type-check`.
- `npm run build`.
- Load home, `/shop`, a department, a product and `/cart` on the dev server; check HTTP status and titles.
- Report anything not verified (no real device or automated accessibility audit was run).

## Out of scope / follow-ups

- Removing `force-dynamic` from the root layout so policy and content pages can be statically cached.
- Restricting `images.remotePatterns` once banner image hosts are known.
- Removing demo credentials from `README.md` and production DB.
- Real customer testimonials once order/review data exists.
- Visual review on physical phones and tablets.
