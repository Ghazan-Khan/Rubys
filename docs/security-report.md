# Security report (30 December 2026)

Scope: storefront, account area, admin API and database layer of Ruby's.pk (Next.js 15, SQLite).

## Issues found and resolved

| # | Issue | Severity | Resolution |
|---|-------|----------|------------|
| 1 | A hardcoded admin password hash for `shop@rubys.pk` was written into `src/lib/db.ts` and applied on first start, overwriting that account's password. | Critical | Removed the hash and the overwrite. The app now creates the first administrator only when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in the server environment and no active admin exists. Existing accounts are never changed. **Action for you:** if this code was ever shared or committed, change the `shop@rubys.pk` password now (admin dashboard, or `npm run admin:create`). |
| 2 | Public login had no rate limiting or lockout. | High | `/api/auth/login` now uses the same 15-minute failure counters as the admin login (5 per email+IP, 20 per IP) plus a 20-per-15-minute IP cap. Returns 429 with `Retry-After`. |
| 3 | Register, forgot password, reset password, orders, reviews, coupons, contact and newsletter had no rate limiting. | High | Added per-IP (or per-user for reviews and password change) fixed-window limits. Limits: register 5/hour, forgot password 5/15 min, reset 10/15 min, orders 10/10 min, reviews 5/hour per user, coupons 20/10 min, contact 5/hour, newsletter 5/hour, password change 5/15 min per user. |
| 4 | CSRF protection covered only `/api/admin/*`. Public state-changing endpoints accepted any origin. | High | Added a shared `isSameOrigin` check (Origin host and `Sec-Fetch-Site`) to login, register, forgot/reset password, orders, reviews, coupons, contact, newsletter and password change. Cross-site requests get 403. Session cookies remain `HttpOnly`, `SameSite=Lax`, `Secure` in production. |
| 5 | No length limits on order address and notes, or on passwords above the minimum. | Medium | Added maximum lengths (names 60, address 250, notes 1000, postal code 12, passwords 8–128). |
| 6 | Order failure log included the full error object that could hold customer fields. | Medium | Replaced with a generic message. The page error boundary logs only the error digest. |
| 7 | No index on `url_redirects(from_path)`, `product_images(product_id)`, approved reviews, order email and catalog filters. | Low | Added indexes in `src/lib/db.ts` (ledger name `idx_perf_2026_12_30`). |

## Controls already in place (verified in code and live tests)

- **Passwords**: stored as salted scrypt hashes (`scrypt$salt$hash`), compared with a constant-time check (`timingSafeEqual`). Login uses a dummy hash for unknown emails to keep response time even.
- **Sessions**: random 32-byte token, stored in the `sessions` table with expiry, cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production. Expired sessions are cleared on new logins.
- **Password reset**: random 32-byte token, stored only as a SHA-256 hash, single use, 60-minute expiry, invalidates all sessions on use. Forgot-password replies are identical for existing and missing accounts.
- **SQL injection**: every query uses prepared statements with bound values. Table names in `PRAGMA table_info` are internal constants.
- **XSS**: React escapes all output. The only `dangerouslySetInnerHTML` uses are JSON-LD blocks, and every one escapes `<` as `\u003c`.
- **Admin access**: every `/api/admin/*` route except login/logout calls `requireAdminApi` (session + `admin` or `manager` role + same-origin check). Admin pages call `requireAdminPage`. Admin responses send `Cache-Control: no-store`, `X-Robots-Tag: noindex`, and `X-Frame-Options: DENY`.
- **File uploads**: admin only, 5 MB limit, MIME allow-list (JPEG, PNG, WebP, GIF, AVIF), decoded and re-encoded with sharp (metadata stripped, max 1600 px, WebP). Stored in the database and served with `nosniff` and an immutable cache header. Media IDs are checked against a UUID pattern.
- **Headers**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy` (camera, microphone, geolocation off), `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security` in production. `X-Powered-By` is off.
- **Secrets**: no credentials in source control. `.env` files are git-ignored; `.env.example` holds placeholders only. Demo credentials were removed earlier from the README, UI and init script.

## Live checks run on the production build

- Cross-origin `POST /api/auth/login` and `POST /api/orders` → 403.
- Same-origin empty order → 400; wrong login → 401.
- `POST /api/auth/forgot-password` six times → five 503 replies (SMTP not configured), then 429.
- Response headers on `/` include HSTS, nosniff and COOP.
- New indexes exist in `data/rubys.db`.

## Remaining risks and recommendations

1. **Rotate the old admin password.** The hash is gone from the code, but the password it came from should be treated as exposed.
2. **Rate limiter is per process.** Counters live in memory. It fits a single `next start` process. If you run several workers, move the counters to the database or the reverse proxy.
3. **No Content-Security-Policy yet.** A strict CSP needs a nonce setup for Next.js inline scripts and the analytics loader. Add it at the proxy or later in code, then test checkout and admin.
4. **Dependencies**: `npm audit` was not run as part of this review. Run it and update packages before launch.
5. **Admin roles**: `manager` has the same access as `admin`. If you need read-only staff accounts, split permissions.
6. **Password change** does not sign out other devices. Use the reset flow or add session revocation if that matters to you.
