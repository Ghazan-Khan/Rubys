import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** True when a catalogue import has already been applied to this database. */
function isImportApplied(db, file) {
  const table = db
    .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'applied_imports'")
    .get();

  if (!table) return false;

  return Boolean(db.prepare('SELECT 1 AS ok FROM applied_imports WHERE name = ?').get(file));
}

/**
 * Apply the additive admin migrations to an open SQLite database.
 * Safe to run repeatedly; never drops tables or data.
 */
export function runMigrations(db, { log = () => {} } = {}) {
  // Must exist before any ledger-gated SQL runs: the feature upgrade writes
  // its own marker, and a fresh install has no catalog imports yet.
  db.exec(`
    CREATE TABLE IF NOT EXISTS applied_imports (
      name        TEXT PRIMARY KEY,
      applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const columns = db.prepare('PRAGMA table_info(products)').all();
  if (columns.length === 0) {
    throw new Error('The products table does not exist. Run `npm run db:init` first.');
  }

  if (!columns.some((column) => column.name === 'deleted_at')) {
    db.exec('ALTER TABLE products ADD COLUMN deleted_at TEXT');
    log('Added products.deleted_at');
  }

  db.exec('CREATE INDEX IF NOT EXISTS idx_products_deleted ON products(deleted_at)');

  const orderColumns = db.prepare('PRAGMA table_info(orders)').all();
  const addedOrderColumns = [
    ['cod_fee_amount', 'INTEGER NOT NULL DEFAULT 0'],
    ['internal_notes', 'TEXT'],
    ['cancellation_reason', 'TEXT'],
    ['cancelled_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
    ['created_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
    // SQLite cannot ADD COLUMN with a non-constant default such as datetime('now').
    // Add the column as nullable TEXT, then backfill existing rows below.
    ['status_updated_at', 'TEXT'],
  ];
  for (const [column, definition] of addedOrderColumns) {
    if (!orderColumns.some((entry) => entry.name === column)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${column} ${definition}`);
      log(`Added orders.${column}`);
    }
  }
  db.exec(
    "UPDATE orders SET status_updated_at = COALESCE(updated_at, created_at, datetime('now')) WHERE status_updated_at IS NULL"
  );

  const orderItemColumns = db.prepare('PRAGMA table_info(order_items)').all();
  if (!orderItemColumns.some((entry) => entry.name === 'variation')) {
    db.exec('ALTER TABLE order_items ADD COLUMN variation TEXT');
    log('Added order_items.variation');
  }

  db.exec('CREATE INDEX IF NOT EXISTS idx_orders_status_updated ON orders(status, status_updated_at DESC)');

  const categoryColumns = db.prepare('PRAGMA table_info(categories)').all();
  const addedCategoryColumns = [
    ['parent_id', 'TEXT REFERENCES categories(id) ON DELETE SET NULL'],
    ['short_description', 'TEXT'],
    ['banner_image_url', 'TEXT'],
    ['is_featured', 'INTEGER NOT NULL DEFAULT 0'],
    ['seasonal_visibility', "TEXT NOT NULL DEFAULT 'all'"],
  ];
  for (const [column, definition] of addedCategoryColumns) {
    if (!categoryColumns.some((entry) => entry.name === column)) {
      db.exec(`ALTER TABLE categories ADD COLUMN ${column} ${definition}`);
      log(`Added categories.${column}`);
    }
  }

  // Current schema is idempotent; re-running it heals missing feature tables
  // on existing databases even if the applied_imports ledger is out of sync.
  const schemaPath = path.join(root, 'database.sql');
  if (fs.existsSync(schemaPath)) {
    db.exec(fs.readFileSync(schemaPath, 'utf8'));
  }

  // Gate with the ledger like the app does: migrations.sql uses
  // INSERT OR REPLACE on categories, so re-running it would undo the
  // Undergarments rename and any admin edits on every migrate.
  const migrationsPath = path.join(root, 'database', 'migrations.sql');
  if (fs.existsSync(migrationsPath) && !isImportApplied(db, 'migrations.sql')) {
    db.exec(fs.readFileSync(migrationsPath, 'utf8'));
  }

  const upgradeFile = '2026-12-17-upgrade.sql';
  const upgradeTables = [
    'site_settings',
    'home_banners',
    'order_status_history',
    'email_logs',
    'customer_messages',
    'url_redirects',
  ];
  const missingTables = upgradeTables.filter(
    (name) =>
      !db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?").get(name)
  );

  if (!isImportApplied(db, upgradeFile) || missingTables.length > 0) {
    const upgradePath = path.join(root, 'database', upgradeFile);
    if (fs.existsSync(upgradePath)) {
      db.exec('BEGIN IMMEDIATE;');
      try {
        db.exec(fs.readFileSync(upgradePath, 'utf8'));
        db.exec('COMMIT;');
      } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
      }
      log(`Applied ${upgradeFile}`);
    }
  }

  db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('migrations.sql');
  db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('idx_products_deleted');

  // Curated catalogue imports. Each file records itself in `applied_imports`
  // when it runs, so later starts stay read-only and cannot contend for the
  // SQLite write lock (important when Next.js build workers open the DB).
  const catalogFiles = [
    'beauty-skincare-catalog.sql',
    'clothing-fashion-catalog.sql',
    'bags-accessories-catalog.sql',
    'jewellery-watches-catalog.sql',
    'shoes-footwear-catalog.sql',
    'lifestyle-personal-catalog.sql',
  ];

  for (const file of catalogFiles) {
    if (isImportApplied(db, file)) continue;

    const catalogPath = path.join(root, 'database', file);
    if (!fs.existsSync(catalogPath)) continue;

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(catalogPath, 'utf8'));
      db.exec('COMMIT;');
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  const taxonomyFile = 'category-system.sql';
  const taxonomyPath = path.join(root, 'database', taxonomyFile);
  if (fs.existsSync(taxonomyPath) && !isImportApplied(db, taxonomyFile)) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(taxonomyPath, 'utf8'));
      db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(taxonomyFile);
      db.exec('COMMIT;');
      log(`Applied ${taxonomyFile}`);
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  // Inventory-driven 7-department taxonomy (Dec 2026). Runs once; moves products
  // into matching categories and adds 301 redirects for the previous URLs.
  const inventoryTaxonomyFile = '2026-12-30-taxonomy.sql';
  const inventoryTaxonomyPath = path.join(root, 'database', inventoryTaxonomyFile);
  if (fs.existsSync(inventoryTaxonomyPath) && !isImportApplied(db, inventoryTaxonomyFile)) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(inventoryTaxonomyPath, 'utf8'));
      db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(inventoryTaxonomyFile);
      db.exec('COMMIT;');
      log(`Applied ${inventoryTaxonomyFile}`);
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  // Editorial journal guides (Dec 2026). Runs once; later admin edits are kept.
  const journalFile = '2026-12-30-journal.sql';
  const journalPath = path.join(root, 'database', journalFile);
  if (fs.existsSync(journalPath) && !isImportApplied(db, journalFile)) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(journalPath, 'utf8'));
      db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(journalFile);
      db.exec('COMMIT;');
      log(`Applied ${journalFile}`);
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  // Markaz cosmetics catalog (Dec 2026): mehndi, nails, personal care and
  // makeup bundles under Beauty & Personal Care. Runs once; later admin edits
  // are kept.
  const markazFile = 'markaz-cosmetics-2026-12-31.sql';
  const markazPath = path.join(root, 'database', markazFile);
  if (fs.existsSync(markazPath) && !isImportApplied(db, markazFile)) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(markazPath, 'utf8'));
      db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(markazFile);
      db.exec('COMMIT;');
      log(`Applied ${markazFile}`);
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  // Markaz catalog import (Jan 2027): new cosmetics and stitched suit products
  // filed under existing matching categories. Runs once; later admin edits win.
  const markazJanFile = 'markaz-cosmetics-2027-01-01.sql';
  const markazJanPath = path.join(root, 'database', markazJanFile);
  if (fs.existsSync(markazJanPath) && !isImportApplied(db, markazJanFile)) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(fs.readFileSync(markazJanPath, 'utf8'));
      db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(markazJanFile);
      db.exec('COMMIT;');
      log(`Applied ${markazJanFile}`);
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  // Category and blog picture thumbnails (Dec 2026): fill empty image_url /
  // featured_image values with local WebP pictures. Runs once; admin images win.
  for (const thumbsFile of ['2026-12-31-category-thumbnails.sql', '2026-12-31-blog-images.sql']) {
    const thumbsPath = path.join(root, 'database', thumbsFile);
    if (fs.existsSync(thumbsPath) && !isImportApplied(db, thumbsFile)) {
      db.exec('BEGIN IMMEDIATE;');
      try {
        db.exec(fs.readFileSync(thumbsPath, 'utf8'));
        db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(thumbsFile);
        db.exec('COMMIT;');
        log(`Applied ${thumbsFile}`);
      } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
      }
    }
  }
}
