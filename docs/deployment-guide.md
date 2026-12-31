# Rubys.pk — Deployment Guide

Use this checklist for every production release. Keep backups before any data or code change.

## 1. Before you deploy

1. **Back up the database** (keep a dated copy outside the deploy folder):
   ```bash
   mkdir -p backups
   cp data/rubys.db "backups/rubys-$(date +%F-%H%M).db"
   ```
   If the app is running, use SQLite backup or `VACUUM INTO` instead of a live file copy.
2. **Check environment variables** in `.env.local` (or the host's secret manager):
   - `NEXT_PUBLIC_SITE_URL=https://rubys.pk`
   - `NEXT_PUBLIC_SITE_NAME=Rubys.pk`
   - `DATABASE_PATH=/absolute/persistent/path/rubys.db`
   - SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL` (optional but needed for
     password-reset and order emails)
   - Analytics: `NEXT_PUBLIC_GA_ID` (optional; consent banner appears only when an ID is set)
   - Payment gateway credentials only if a method is enabled (JazzCash/Easypaisa placeholders)
   - Never commit `.env.local`. Never put passwords in source code or logs.
3. **Run database migrations** (idempotent):
   ```bash
   npm run db:migrate
   ```
4. **Confirm the administrator**:
   ```bash
   npm run admin:status
   ```
   Expected: `shop@rubys.pk (admin, active)`.
5. **Set or rotate the admin password** (owner-supplied, hidden prompt recommended):
   ```bash
   npm run admin:set-password
   ```
   The script hashes the password with scrypt and signs out old admin sessions.
6. **Install, type-check and build**:
   ```bash
   npm ci
   npm run type-check
   npm run build
   ```

## 2. Deploy

1. Deploy the code to the host (for example Hostinger Node app or `git pull` on the server).
   Ensure the persistent database path points to the backed-up database, not a new empty file.
2. Start or restart the production server:
   ```bash
   npm start
   ```
   (or the host's process manager). `next start` uses the built `.next` folder.
3. Point the domain to the app over **HTTPS**. The manifest, service worker and PWA install require
   HTTPS (localhost is exempt for development).
4. Confirm the CDN/proxy passes `/sw.js` without long caching. The app sends
   `Cache-Control: no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /`.

## 3. Post-deploy smoke tests

Run these on the live HTTPS domain:

1. Home page loads; logo links to home; header shows search, account, wishlist, cart count and red
   **Install App** button.
2. Open a category from the menu; open a subcategory; open a product; search "serum".
3. Add an item to cart; apply a valid coupon; go to checkout and place a test order if permitted.
   Check stock, coupon usage and order confirmation.
4. Log in to `/admin/login` with `shop@rubys.pk` and the new password; check dashboard, orders,
   products, categories. Sign out. Confirm `/admin` redirects to login when signed out.
5. Open the site in Chrome/Edge (desktop) and Android Chrome over HTTPS: the **Install App** button
   must show the browser install prompt; the installed app opens in standalone mode and the button
   hides. On iPhone Safari, the button must show Share → Add to Home Screen instructions.
6. Check the browser console and server logs for errors (no 500s, no missing assets).

## 4. Post-deploy checks

- **Redirects**: verify legacy URLs (36 redirects configured) return 301/308 to 200 pages.
- **SEO**: submit `https://rubys.pk/sitemap.xml` in Google Search Console and Bing Webmaster;
  check `robots.txt`, canonicals and Rich Results for Product/Organization/Breadcrumb.
- **Notifications**: check admin email logs after a test order; configure SMTP if emails fail.
- **Performance**: run PageSpeed Insights for mobile and desktop on the live URL.
- **Logs**: watch server logs and admin audit log for failed logins, errors and failed emails for
  at least 24 hours after release.
- **Indexing**: request indexing for changed pages after major content changes.

## 5. Rollback

1. Stop the server.
2. Restore the previous code release.
3. Restore the database backup only if a migration changed data and caused the problem.
4. Rebuild (`npm ci && npm run build`) and restart.
5. Re-run the smoke tests in section 3.
