# Rubys.pk — Maintenance Recommendations

## Weekly

- Back up `data/rubys.db` (use SQLite backup/`VACUUM INTO`; keep copies off the server).
- Review admin orders, cancelled orders, customer messages and inquiries.
- Check admin email logs and fix failed notifications (SMTP).
- Spot-check the home page, a category, a product, add-to-cart and checkout on mobile and desktop.
- Review new products: photos, titles, prices, stock and category assignment.

## Monthly

- Run `npm audit` and apply security updates in a staging copy first.
- Review administrator accounts with `npm run admin:status`; remove access that is no longer needed
  from the database/admin screens.
- Rotate the admin password when a staff member leaves or if it was shared insecurely:
  `npm run admin:set-password`.
- Review Google Search Console/Bing for crawl errors, 404s, indexing issues and Core Web Vitals.
- Check sitemap coverage after categories/products are added or archived.
- Review product photos; add images for the 48 products currently using placeholder artwork and
  optimise large images.
- Review content warnings: long titles (over 65 characters) and meta descriptions outside
  50–165 characters.
- Decide whether the 13 legacy archived-catalog products should remain in the sitemap.

## After each deployment

- Rebuild and test on a staging copy before production where possible.
- If static assets or the offline page change, bump the cache name in `public/sw.js`
  (`rubys-pk-v1` → next version) so installed apps fetch the new files.
- Re-run smoke tests from `docs/deployment-guide.md` on the live HTTPS site.
- Confirm the service worker updates after deploy (installed app should refresh on next visit).
- Confirm `NEXT_PUBLIC_SITE_URL` is `https://rubys.pk` so canonicals, sitemap, structured data and
  Open Graph URLs stay correct.

## Security hygiene

- Keep `.env.local` and database backups out of Git.
- Never paste passwords into code, chat, logs or ticket systems.
- Keep HTTPS/HSTS enabled; the app already sends HSTS in production.
- Monitor login rate limiting and admin audit logs for unusual activity.
- Keep dependencies current, especially Next.js, React and the lockfile overrides that patch
  known advisories.

## Known follow-ups

- Add a product variation selector if variations are needed (only the order item `variation`
  field exists today).
- Configure SMTP and test forgot-password and order emails end to end.
- Configure and test a real payment gateway before enabling methods other than Cash on Delivery.
- Run a manual PWA install test on Android Chrome, desktop Chrome/Edge and iOS Safari over HTTPS.
- Run PageSpeed Insights and Rich Results test on the deployed site.
