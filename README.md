# Ruby's.pk

A complete, production-shaped e-commerce storefront for **Ruby's.pk** — a Pakistan-focused online shop built in Peshawar, Khyber Pakhtunkhwa. The store uses Next.js 15 (App Router), React 19, Tailwind CSS and a local SQLite database.

## What is included

- **Storefront** — home page, full catalog, category pages, search, filters, sorting and pagination
- **Product pages** — artwork, pricing in PKR, stock status, reviews, related products, JSON-LD
- **Cart & wishlist** — saved in browser storage, coupon validation, quantity controls
- **Checkout** — guest or signed-in checkout, province-based shipping, COD/bank/JazzCash/Easypaisa
- **Orders** — server-side order creation, stock updates, order confirmation, tracking by order number + phone
- **Accounts** — register, sign in, order history, profile, password, saved addresses
- **Content** — buying guides (blog), about, contact, FAQ and full policy pages
- **SEO** — metadata, canonical URLs, sitemap, robots, Open Graph, structured data
- **Admin dashboard** — secure staff login, dashboard totals, product CRUD with image upload, order and customer views
- **Database** — SQLite schema + seed data with a full catalogue of 98 products, coupons, reviews, blog posts and a demo account

## Requirements

- **Node.js 22.13 or newer** (the app uses the built-in `node:sqlite` module)
- npm 10+

No Python, native build tools or external database server are required.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create the SQLite database and load sample data
npm run db:init

# 3. Start the development server
npm run dev
```

Open <http://localhost:3000>.

To use the admin dashboard, apply migrations and create your own administrator:

```bash
npm run db:migrate
npm run admin:create
```

Then sign in at <http://localhost:3000/admin/login>.

The database file is created at `data/rubys.db`. It is created automatically the first time the app queries the database if it is missing, but `npm run db:init` is the recommended way to set it up.

### Customer accounts

Customers create their own account on the site (`/account/register`). No demo login is shown on the website.

Password recovery uses email: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS` in `.env.local`, then customers can request a reset link at `/account/forgot-password`. Without SMTP the page tells the customer to contact support instead of pretending an email was sent.

### Seeded coupons

- `RUBY10` — 10% off orders over Rs. 1,500 (max Rs. 1,000 discount)
- `WELCOME500` — Rs. 500 off orders over Rs. 3,000

## Payments

Cash on Delivery is always offered. Bank transfer, JazzCash and Easypaisa are manual payments: they appear at checkout only when their receiving details are set in the environment, so customers never see a payment option without real instructions.

```bash
# Bank transfer (all three values are needed)
PAYMENT_BANK_NAME=""
PAYMENT_BANK_ACCOUNT_TITLE=""
PAYMENT_BANK_ACCOUNT_NUMBER=""
# JazzCash receiving number
PAYMENT_JAZZCASH_NUMBER=""
# Easypaisa receiving number
PAYMENT_EASYPAISA_NUMBER=""
```

The server checks the selected payment method again when an order is placed. A method that is not configured is rejected.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Run Next.js lint |
| `npm run type-check` | Run TypeScript with no emit |
| `npm run db:init` | Create the database and load schema + seed data |
| `npm run db:migrate` | Apply additive admin migrations to an existing database |
| `npm run db:reset` | Delete and rebuild the database from scratch |
| `npm run admin:create` | Create or update an administrator account (prompts securely) |
| `npm run admin:status` | Show which administrator accounts exist (never prints hashes) |

> `db:reset` removes `data/rubys.db` and recreates it. Use it only when you are happy to lose local data.
> `db:migrate` and `admin:create` never delete products, orders or customers.

## Environment variables

Copy `.env.example` to `.env.local` and adjust as needed:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
DATABASE_PATH=./data/rubys.db
```

- `DATABASE_PATH` — location of the SQLite file. Relative paths resolve from the project root. The default is `./data/rubys.db`.
- `NEXT_PUBLIC_SITE_URL` — used for canonical URLs, sitemap and structured data. Set this to your live domain in production.

Admin accounts are not configured through the app. Use `npm run admin:create`; for non-interactive servers you can provide `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_PHONE` and `ADMIN_ROLE` instead of typing the prompts. The standalone scripts read `DATABASE_PATH` from the environment first, then `.env.local`, then `.env`, so they target the same database as the deployed app. Use `npm run admin:status` to check whether an administrator already exists.

## Database

The schema lives in [`database.sql`](database.sql) and sample data in [`database/seed.sql`](database/seed.sql). Both are executed by [`scripts/init-db.mjs`](scripts/init-db.mjs). Curated product imports live in their own category files — [`database/beauty-skincare-catalog.sql`](database/beauty-skincare-catalog.sql), [`database/clothing-fashion-catalog.sql`](database/clothing-fashion-catalog.sql), [`database/bags-accessories-catalog.sql`](database/bags-accessories-catalog.sql), [`database/jewellery-watches-catalog.sql`](database/jewellery-watches-catalog.sql), [`database/shoes-footwear-catalog.sql`](database/shoes-footwear-catalog.sql), and [`database/lifestyle-personal-catalog.sql`](database/lifestyle-personal-catalog.sql) — which [`scripts/migrate-lib.mjs`](scripts/migrate-lib.mjs) applies after the admin migrations.

Tables include users, sessions, addresses, categories, brands, products, product images/attributes, coupons, reviews, wishlist, orders, order items, newsletter subscribers, contact messages, shipping zones and blog posts. The admin dashboard adds these additive tables:

- `media` — uploaded product images, optimized to WebP and stored as BLOBs so they persist with the database
- `login_attempts` — persistent admin login rate limiting
- `admin_audit_log` — an audit trail of admin product and media changes
- `applied_imports` — records which catalogue import files already ran, so startup never rewrites the database
- `products.deleted_at` — soft-delete marker so deleting a product never breaks existing order history

Apply admin migrations with `npm run db:migrate`. The same migrations run automatically every time the app opens an existing database, and they are idempotent. `db:migrate` never drops tables or resets data. Curated catalogue imports are applied once by the same script: each file records its name in `applied_imports` inside a single transaction, and later runs skip it, so startup never rewrites the database and cannot trip the SQLite write lock.

Prices are stored as **integer PKR**. The app uses Node's built-in `node:sqlite` driver through [`src/lib/db.ts`](src/lib/db.ts), so there is no native dependency to compile.

## Project structure

```
src/
  app/                 App Router pages and API routes
    account/           Dashboard, login, register, order detail
    admin/             Protected admin dashboard (login + dashboard shell)
    api/               Auth, orders, coupons, reviews, contact, newsletter, admin APIs
    blog/              Buying guides
    cart/ checkout/    Cart and checkout
    category/ product/ Catalog and product detail
    ...                Policy and content pages
  components/          UI, product, cart, checkout, account, orders, admin
  context/             Cart and wishlist providers
  lib/                 DB, auth, admin auth/data, orders, coupons, products, formatting
  types/               Shared TypeScript types
database.sql           SQLite schema
database/migrations.sql Additive admin migrations
database/seed.sql      Seed data
database/beauty-skincare-catalog.sql  Imported Beauty & Skincare catalogue
scripts/init-db.mjs    Database bootstrap script
scripts/migrate.mjs    Apply admin migrations to an existing database
scripts/create-admin.mjs Create an administrator securely
data/rubys.db          Generated SQLite database (not committed)
```

## Authentication

Authentication is custom and cookie-based:

- Passwords are hashed with `scrypt` and a per-user salt.
- Sessions are stored in the `sessions` table and referenced by an HTTP-only cookie (`rubys_session`).
- Sessions last 30 days and are cleared on sign-out.
- The `users.role` column controls access: `customer`, `admin` or `manager`.

This avoids an external auth provider while keeping passwords and sessions server-side.

## Admin dashboard

The admin area lives at `/admin` and is deliberately separate from the customer account pages.

- **First-time setup:** no admin is seeded and no default password exists. The first account with the `admin` role is the Super Admin. Create it on the server with `npm run admin:create`; the password prompt is hidden and only the scrypt hash is stored. A public web setup form is intentionally not provided, because before the first admin exists such a form would let anyone claim the site.
- **Login:** `/admin/login` accepts only users with the `admin` or `manager` role. Customer sessions are rejected even if they navigate directly to an admin URL.
- **Server-side protection:** the protected `/admin/(dashboard)` layout calls `requireAdminPage()`. Every `/api/admin/*` route also verifies the session, the role and the request origin.
- **Rate limiting:** failed logins are recorded in `login_attempts`; after 5 failures for the same email/IP or 20 for an IP within 15 minutes, sign-in is blocked.
- **Audit trail:** product creates, updates, deletes, restores and media uploads are recorded in `admin_audit_log`.
- **Images:** uploads are converted to WebP with `sharp` and stored in the `media` table, then served from `/api/media/:id` with long-lived immutable caching. Nothing needs to be written to `public/uploads`, so images survive redeployments.
- **Product deletion:** products are soft-deleted with `products.deleted_at`; archived products can be restored from `/admin/products?archived=1`.
- **SEO:** admin pages send `noindex, nofollow`, `X-Robots-Tag` and `Cache-Control: no-store`, and `/admin` is disallowed in `robots.txt`.

### Create the first Super Admin

Run this on the machine or Hostinger shell that has access to the production database:

```bash
npm run db:migrate
npm run admin:create
```

The script prints the exact database file it will use, then prompts for:

- your admin email address
- first and last name
- a Pakistani mobile number (`03xxxxxxxxx`)
- role — choose `admin` (the Super Admin role)
- password — typed with hidden input, never echoed or stored in plain text

The password must be at least 12 characters and contain lowercase, uppercase, a number and a symbol. After it succeeds, sign in at:

- local: `http://localhost:3000/admin/login`
- Hostinger: `https://your-domain.com/admin/login`

Check the account at any time without exposing hashes:

```bash
npm run admin:status
```

To reset an existing admin password, run `npm run admin:create -- --update --email you@example.com` and enter a new password at the hidden prompt.

## Payments & delivery

The checkout supports **Cash on Delivery**, **bank transfer**, **JazzCash** and **Easypaisa**. Digital payments are recorded as pending; the team shares payment details and confirms the order manually. Shipping is calculated from the province:

| Province | Rate | Free over | Estimate |
| --- | --- | --- | --- |
| Khyber Pakhtunkhwa | Rs. 150 | Rs. 2,000 | 2–3 days |
| Punjab | Rs. 200 | Rs. 2,500 | 3–4 days |
| Sindh | Rs. 200 | Rs. 2,500 | 3–4 days |
| Balochistan | Rs. 300 | Rs. 3,000 | 4–5 days |
| Gilgit-Baltistan | Rs. 350 | Rs. 3,500 | 5–7 days |
| Azad Jammu & Kashmir | Rs. 350 | Rs. 3,500 | 5–7 days |

## Hostinger deployment (hPanel GitHub auto-deploy)

Hostinger's Node.js hosting has a persistent filesystem, so the SQLite database and uploaded media can live outside the release folder and survive redeployments. Below is the exact setup using **hPanel → GitHub auto-deploy** on `https://github.com/Ghazan-Khan/Rubys.git`.

### 1. Create a persistent data directory

In **hPanel → Terminal** (or over SSH) run, replacing `u123456789` with your Hostinger account username:

```bash
mkdir -p /home/u123456789/rubys-data
```

Keep the database there, **outside** the folder GitHub deploys into, so redeploys never overwrite orders, customers or uploaded images.

### 2. Create the Node.js app and connect GitHub

In **hPanel → Websites → Node.js → Create Application / Manage App**:

| Setting | Value |
| --- | --- |
| Node.js version | **22.x** (22.13+ required for `node:sqlite`) |
| Application root | the folder Hostinger clones the repo into (for example `/home/u123456789/domains/rubys.pk/public_html`) |
| Repository | `Ghazan-Khan/Rubys` (branch `main`) |
| Install command | `npm ci` (or `npm install`) |
| Build command | `npm run build` |
| Startup / run command | `npm run start` |

If your hPanel version asks for an **Application startup file** instead of a startup command, enter `node_modules/next/dist/bin/next` with start arguments `start` (Next.js reads `PORT` from the environment). Enable **Auto-deploy on push** for the `main` branch. Hostinger terminates TLS and proxies requests, so `NODE_ENV=production` enables secure cookies automatically.

### 3. Set environment variables in hPanel

Add these under the Node.js app's **Environment variables** **before the first build/deploy** (`NEXT_PUBLIC_*` values are baked into the build):

```env
NODE_ENV=production
NEXT_PUBLIC_SITE_URL=https://rubys.pk
DATABASE_PATH=/home/u123456789/rubys-data/rubys.db
```

Optional transactional email (order confirmations, status/cancellation emails, customer messages):

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
FROM_EMAIL=noreply@rubys.pk
```

Without SMTP, emails are recorded as failed in **Admin → Email Notifications** and never block checkout or admin actions. Never commit real credentials to GitHub.

### 4. Bootstrap the database and first Super Admin (once)

In **hPanel → Terminal** from the application root:

```bash
export DATABASE_PATH=/home/u123456789/rubys-data/rubys.db
npm run db:init        # fresh database: schema + full catalogue + seed data
npm run admin:create   # hidden password prompt; role = admin
npm run admin:status
```

`admin:create` prints the exact database path before writing and prompts for your email, name, phone, role and password (hidden input). On an existing production database use `npm run db:migrate` **instead of** `db:init`; migrations are additive, idempotent and preserve all products, orders and customers. For a non-interactive shell, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_PHONE` and optionally `ADMIN_ROLE`, then run `npm run admin:create`; delete those temporary variables afterwards.

### 5. Deploy and verify

Trigger the first deploy (or push to `main`), then check:

- `https://rubys.pk/` — exact SEO title/description, single H1, both slim banners, featured and new-arrivals products
- `https://rubys.pk/category/lifestyle-personal-care` — redirects to `/category/undergarments`
- `https://rubys.pk/cart`, `/checkout` — COD shows the separate `Rs.100` Cash on Delivery Fee
- `https://rubys.pk/admin/login` — Super Admin sign-in works; customer accounts cannot open `/admin`
- `/admin/banners`, `/admin/settings`, `/admin/fulfillment`, `/admin/orders/new`, `/admin/customer-messages`, `/admin/email-logs` — all load
- upload a product or banner image and confirm it still loads after a redeploy
- `https://rubys.pk/robots.txt` disallows `/admin`
- place a test COD order and confirm it appears in **Admin → Order Fulfillment** with the COD fee, status history and email log

### Updating an existing deployment

Every push to `main` triggers a Hostinger auto-deploy (install + `npm run build` + restart). After releases that add database columns or tables, run `npm run db:migrate` once in the Hostinger terminal against `DATABASE_PATH` (or set the build command to `npm run db:migrate && npm run build` once the database exists — it is idempotent). `db:migrate` also applies new catalogue import files in `database/` exactly once.

### Database safety

- Never run `npm run db:reset` on the production database.
- `npm run db:migrate` is additive and idempotent; it does not drop or reset data.
- Back up `rubys.db` plus any `rubys.db-wal` and `rubys.db-shm` files before changes. The safest backup is to stop the app, copy all three files, then start it again.
- Keep the database on the persistent Hostinger volume, not inside the folder that is replaced on every deployment.

## Production notes

- Set `NEXT_PUBLIC_SITE_URL` to the live domain.
- Keep `data/rubys.db` on a persistent volume or move to a managed database if you deploy to a stateless host.
- Back up the database file (and its `-wal`/`-shm` files) regularly.
- Review the policy pages and contact details before going live.
- Replace the demo account and seed content with your real catalog.
- Configure the SMTP environment variables to enable transactional email (logged as failed in Admin → Email Notifications until set).
- Add live payment gateway integrations when you are ready to accept online payments beyond COD/bank transfer.

## License

Private project for Ruby's.pk. All rights reserved.
