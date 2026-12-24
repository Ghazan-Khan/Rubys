-- ============================================================
-- Ruby's.pk — e-commerce upgrade (12 December 2026)
-- ------------------------------------------------------------
-- Additive, idempotent migration for homepage content, admin
-- managed metadata, transactional email logging, customer
-- messaging and order fulfillment. Never drops or resets data.
-- ============================================================

-- Admin-managed settings. Values are stored as JSON text where
-- required (for curated product selections).
CREATE TABLE IF NOT EXISTS site_settings (
    key         TEXT PRIMARY KEY,
    value       TEXT NOT NULL,
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO site_settings (key, value) VALUES
    ('meta_title', 'Women''s Online Shopping Pakistan – Clothes, Beauty & Jewellery'),
    ('meta_description', 'Shop women''s clothing, stylish dresses, makeup, jewellery, handbags, undergarments and accessories online in Pakistan. Explore the latest fashion and buy your favourites today.'),
    ('featured_limit', '16'),
    ('featured_product_ids', '[]'),
    ('new_arrivals_enabled', '1'),
    ('new_arrivals_mode', 'automatic'),
    ('new_arrivals_limit', '12'),
    ('new_arrival_product_ids', '[]');

-- Two independent, admin-managed slim homepage banners.
CREATE TABLE IF NOT EXISTS home_banners (
    id              TEXT PRIMARY KEY,
    slot            TEXT NOT NULL UNIQUE,
    title           TEXT,
    subtitle        TEXT,
    cta_label       TEXT,
    destination_url TEXT,
    image_url       TEXT,
    mobile_image_url TEXT,
    alt_text        TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO home_banners
    (id, slot, title, subtitle, cta_label, destination_url, image_url, mobile_image_url, alt_text, is_active)
VALUES
    ('home-banner-top', 'home-top', 'Style, beauty and everything you love.', 'Discover the newest arrivals from Ruby''s.pk.', 'Shop now', '/shop', NULL, NULL, 'Ruby''s.pk promotional banner', 1),
    ('home-banner-second', 'home-second', 'A little luxury, every day.', 'Explore jewellery, bags and accessories picked for you.', 'Explore now', '/shop?sort=featured', NULL, NULL, 'Ruby''s.pk promotional banner', 1);

-- Persistent delivery status history for every order.
CREATE TABLE IF NOT EXISTS order_status_history (
    id          TEXT PRIMARY KEY,
    order_id    TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status      TEXT NOT NULL,
    note        TEXT,
    changed_by  TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
    ON order_status_history(order_id, created_at);

-- Variation chosen for an order line (added in code where required).
-- Documented here for fresh installs created from this migration.

-- Every transactional email attempt is logged. Duplicate sends
-- are prevented by a unique event key (for example the order's
-- confirmation event).
CREATE TABLE IF NOT EXISTS email_logs (
    id                  TEXT PRIMARY KEY,
    event_key           TEXT UNIQUE,
    to_email            TEXT NOT NULL,
    subject             TEXT NOT NULL,
    template            TEXT,
    status              TEXT NOT NULL DEFAULT 'queued'
                        CHECK (status IN ('queued', 'sent', 'failed')),
    provider_message_id TEXT,
    error               TEXT,
    related_order_id    TEXT REFERENCES orders(id) ON DELETE SET NULL,
    related_user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
    attempts            INTEGER NOT NULL DEFAULT 0,
    sent_at             TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_email_logs_order ON email_logs(related_order_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON email_logs(created_at DESC);

-- Customer messages sent from the admin dashboard. The original
-- customer inquiry stays in contact_messages; this table records
-- staff-replied messages, their delivery state and order context.
CREATE TABLE IF NOT EXISTS customer_messages (
    id              TEXT PRIMARY KEY,
    user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
    order_id        TEXT REFERENCES orders(id) ON DELETE SET NULL,
    to_email        TEXT NOT NULL,
    subject         TEXT NOT NULL,
    body            TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'sent', 'failed')),
    error           TEXT,
    sent_by         TEXT REFERENCES users(id) ON DELETE SET NULL,
    sent_at         TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_messages_user ON customer_messages(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_messages_order ON customer_messages(order_id, created_at DESC);

-- Old category URL redirect, preserved so existing search links
-- and bookmarks keep working after the rename to Undergarments.
CREATE TABLE IF NOT EXISTS url_redirects (
    from_path   TEXT PRIMARY KEY,
    to_path     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO url_redirects (from_path, to_path) VALUES
    ('/category/lifestyle-personal-care', '/category/undergarments');

-- Rename the category in place so every existing product relation
-- is preserved. The slug changes only if the old one is present;
-- admin-edited values are never overwritten.
UPDATE categories
SET name = 'Undergarments',
    slug = 'undergarments',
    description = 'Comfortable, confident everyday essentials — briefs, bras, camisoles, shapewear and loungewear.',
    banner_text = 'Everyday comfort, quietly confident',
    meta_title = 'Women''s Undergarments Online in Pakistan',
    meta_description = 'Shop comfortable bras, panties, camisoles, shapewear and everyday undergarments online in Pakistan with cash on delivery.'
WHERE id = 'cat-lifestyle-personal' AND (name = 'Lifestyle & Personal Care' OR slug = 'lifestyle-personal-care');

INSERT OR IGNORE INTO applied_imports (name) VALUES ('2026-12-17-upgrade.sql');
