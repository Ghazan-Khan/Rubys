import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

type SqlValue = string | number | bigint | null | Uint8Array;

const globalForDb = globalThis as unknown as { __rubysDb?: DatabaseSync };

let databaseInstance: DatabaseSync | undefined;

/**
 * Locate the project root that holds database.sql and the database/ folder.
 * Hostinger may launch `next start` from a parent directory, so relying on
 * process.cwd() alone can silently skip schema files on a cold start.
 */
function findProjectRoot(): string {
  let current = process.cwd();
  for (;;) {
    if (
      fs.existsSync(path.join(current, 'database.sql')) &&
      fs.existsSync(path.join(current, 'package.json'))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

const projectRoot = findProjectRoot();

function resolveDatabasePaths(): string[] {
  const configured = process.env.DATABASE_PATH?.trim();
  const paths: string[] = [];

  if (configured) {
    paths.push(path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured));
  }
  paths.push(path.join(projectRoot, 'data', 'rubys.db'));

  // Preserve order and remove duplicates.
  return [...new Set(paths)];
}

/**
 * Open the database only when a query is actually executed.
 *
 * Next.js imports route modules at build time to collect page data. If the
 * connection were opened at module scope, the build would create/migrate the
 * SQLite file and contend with any existing WAL lock. Keeping this lazy means
 * importing this module has no filesystem or database side effects.
 */
function getDb(): DatabaseSync {
  if (databaseInstance) return databaseInstance;

  if (globalForDb.__rubysDb) {
    databaseInstance = globalForDb.__rubysDb;
    return databaseInstance;
  }

  const database = openDatabase();
  databaseInstance = database;
  globalForDb.__rubysDb = database;
  return database;
}

function hasTable(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(name)
  );
}

function columnNames(database: DatabaseSync, table: string): string[] {
  return (
    database.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{ name: string }>
  ).map((column) => column.name);
}

function runSqlFile(database: DatabaseSync, root: string, relativePath: string) {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) return;
  database.exec(fs.readFileSync(fullPath, 'utf8'));
}

/**
 * Additive, idempotent migrations for existing databases.
 * Keeps the admin dashboard deployable without ever resetting data.
 *
 * Order matters: columns referenced by migration SQL files must be added
 * before those files execute, otherwise an older production database fails
 * with `no such column` on the first request after a deploy.
 */
function applyMigrations(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS applied_imports (
      name        TEXT PRIMARY KEY,
      applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const appliedStatement = database.prepare('SELECT 1 AS ok FROM applied_imports WHERE name = ?');
  const markApplied = (name: string) =>
    database.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run(name);

  const columns = columnNames(database, 'products');
  if (columns.length === 0) {
    throw new Error('The products table does not exist. Run `npm run db:init` first.');
  }

  if (!columns.includes('deleted_at')) {
    database.exec('ALTER TABLE products ADD COLUMN deleted_at TEXT');
  }
  if (!appliedStatement.get('idx_products_deleted')) {
    database.exec('CREATE INDEX IF NOT EXISTS idx_products_deleted ON products(deleted_at)');
    markApplied('idx_products_deleted');
  }

  // New columns on existing orders are added in code because SQLite cannot
  // use ADD COLUMN with IF NOT EXISTS.
  const orderColumns = columnNames(database, 'orders');

  const addedOrderColumns: Array<[string, string]> = [
    ['cod_fee_amount', 'INTEGER NOT NULL DEFAULT 0'],
    ['internal_notes', 'TEXT'],
    ['cancellation_reason', 'TEXT'],
    ['cancelled_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
    ['created_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
    ['status_updated_at', "TEXT NOT NULL DEFAULT (datetime('now'))"],
  ];

  for (const [column, definition] of addedOrderColumns) {
    if (!orderColumns.includes(column)) {
      database.exec(`ALTER TABLE orders ADD COLUMN ${column} ${definition}`);
    }
  }

  const orderItemColumns = columnNames(database, 'order_items');
  if (!orderItemColumns.includes('variation')) {
    database.exec('ALTER TABLE order_items ADD COLUMN variation TEXT');
  }

  if (!appliedStatement.get('idx_orders_fulfillment')) {
    database.exec('CREATE INDEX IF NOT EXISTS idx_orders_status_updated ON orders(status, status_updated_at DESC)');
    markApplied('idx_orders_fulfillment');
  }

  // Hierarchical category system: additive columns so existing databases keep
  // all current products while supporting parent/child departments.
  const categoryColumns = columnNames(database, 'categories');
  const addedCategoryColumns: Array<[string, string]> = [
    ['parent_id', 'TEXT REFERENCES categories(id) ON DELETE SET NULL'],
    ['short_description', 'TEXT'],
    ['banner_image_url', 'TEXT'],
    ['is_featured', 'INTEGER NOT NULL DEFAULT 0'],
    ["seasonal_visibility", "TEXT NOT NULL DEFAULT 'all'"],
  ];
  for (const [column, definition] of addedCategoryColumns) {
    if (!categoryColumns.includes(column)) {
      database.exec(`ALTER TABLE categories ADD COLUMN ${column} ${definition}`);
    }
  }
  if (!appliedStatement.get('idx_categories_parent')) {
    database.exec('CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id, sort_order)');
    markApplied('idx_categories_parent');
  }

  // Re-running the current schema is fully idempotent (CREATE TABLE IF NOT
  // EXISTS / INSERT OR IGNORE). It heals any missing feature table on an
  // existing database even when the applied_imports ledger is out of sync,
  // while the ledger avoids repeat writes on every production process start.
  const currentSchemaMarker = 'current-schema';
  const featureTables = [
    'site_settings',
    'home_banners',
    'order_status_history',
    'email_logs',
    'customer_messages',
    'url_redirects',
    'category_faqs',
    'search_logs',
  ];
  if (
    !appliedStatement.get(currentSchemaMarker) ||
    featureTables.some((table) => !hasTable(database, table))
  ) {
    runSqlFile(database, projectRoot, 'database.sql');
    markApplied(currentSchemaMarker);
  }

  // PRAGMA foreign_keys cannot be toggled inside a transaction, so disable it
  // before BEGIN IMMEDIATE when applying legacy migration SQL.
  if (fs.existsSync(path.join(projectRoot, 'database', 'migrations.sql')) && !appliedStatement.get('migrations.sql')) {
    database.exec('PRAGMA foreign_keys = OFF;');
    database.exec('BEGIN IMMEDIATE;');
    try {
      runSqlFile(database, projectRoot, 'database/migrations.sql');
      markApplied('migrations.sql');
      database.exec('COMMIT;');
    } catch (err) {
      database.exec('ROLLBACK;');
      throw err;
    } finally {
      database.exec('PRAGMA foreign_keys = ON;');
    }
  }

  // Feature upgrade: settings, banners, email logs, fulfillment history,
  // customer messages and URL redirects. Ledger-gated, additive only, and
  // re-applied if any of its tables are still missing.
  const upgradeFile = '2026-12-17-upgrade.sql';
  const upgradeTables = [
    'site_settings',
    'home_banners',
    'order_status_history',
    'email_logs',
    'customer_messages',
    'url_redirects',
    'category_faqs',
    'search_logs',
  ];
  const needsUpgrade =
    !appliedStatement.get(upgradeFile) || upgradeTables.some((table) => !hasTable(database, table));

  if (needsUpgrade && fs.existsSync(path.join(projectRoot, 'database', upgradeFile))) {
    database.exec('BEGIN IMMEDIATE;');
    try {
      runSqlFile(database, projectRoot, `database/${upgradeFile}`);
      markApplied(upgradeFile);
      database.exec('COMMIT;');
    } catch (error) {
      database.exec('ROLLBACK;');
      throw error;
    }
  }

  // Guarantee the requested admin login on databases that already ran
  // migrations.sql before the admin password was set. The stored value is a
  // scrypt hash; the plain password never appears in source control.
  const adminMarker = 'admin-login-shop@rubys.pk';
  if (!appliedStatement.get(adminMarker)) {
    const adminHash =
      'scrypt$8fcc3dc145225d3dadc7aafeb9c340ed$7789138bd2d7200e6508e38bf80ce3f023f1b6cf96ce9e6710daf44b42d59ed5747e1f9b8b45d982302af629e019df8dcfe0d910e0b63eaf20bdbf6880ab4976';
    database.exec('BEGIN IMMEDIATE;');
    try {
      database
        .prepare(
          `UPDATE users
           SET email = 'shop@rubys.pk', password_hash = ?, role = 'admin', is_active = 1
           WHERE email COLLATE NOCASE = 'shop@rubys.pk'`
        )
        .run(adminHash);
      if (!database.prepare('SELECT 1 AS ok FROM users WHERE email = ? COLLATE NOCASE').get('shop@rubys.pk')) {
        database
          .prepare(
            `INSERT INTO users (id, first_name, last_name, email, phone, password_hash, role, email_verified, phone_verified, is_active)
             VALUES ('admin-root-01', 'Ghazan', 'Khan', 'shop@rubys.pk', '03133331110', ?, 'admin', 1, 1, 1)`
          )
          .run(adminHash);
      }
      markApplied(adminMarker);
      database.exec('COMMIT;');
    } catch (error) {
      database.exec('ROLLBACK;');
      throw error;
    }
  }

  for (const file of [
    'beauty-skincare-catalog.sql',
    'clothing-fashion-catalog.sql',
    'bags-accessories-catalog.sql',
    'jewellery-watches-catalog.sql',
    'shoes-footwear-catalog.sql',
    'lifestyle-personal-catalog.sql',
  ]) {
    if (appliedStatement.get(file)) continue;
    if (!fs.existsSync(path.join(projectRoot, 'database', file))) continue;

    database.exec('BEGIN IMMEDIATE;');
    try {
      runSqlFile(database, projectRoot, `database/${file}`);
      markApplied(file);
      database.exec('COMMIT;');
    } catch (error) {
      database.exec('ROLLBACK;');
      throw error;
    }
  }

  // Canonical 8-department taxonomy, 29 subcategories, unique SEO copy, FAQs
  // and deterministic real-product assignments. Ledger-gated so it never
  // overwrites administrator edits on subsequent starts.
  const taxonomyFile = 'category-system.sql';
  if (
    fs.existsSync(path.join(projectRoot, 'database', taxonomyFile)) &&
    !appliedStatement.get(taxonomyFile)
  ) {
    database.exec('PRAGMA foreign_keys = OFF;');
    database.exec('BEGIN IMMEDIATE;');
    try {
      runSqlFile(database, projectRoot, `database/${taxonomyFile}`);
      markApplied(taxonomyFile);
      database.exec('COMMIT;');
    } catch (error) {
      database.exec('ROLLBACK;');
      throw error;
    } finally {
      database.exec('PRAGMA foreign_keys = ON;');
    }
  }
}

function initializeDatabase(database: DatabaseSync) {
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA busy_timeout = 30000;');

  const hasSchema = hasTable(database, 'products');
  if (!hasSchema) {
    database.exec('PRAGMA foreign_keys = OFF;');
    try {
      runSqlFile(database, projectRoot, 'database.sql');
      runSqlFile(database, projectRoot, 'database/seed.sql');
    } finally {
      database.exec('PRAGMA foreign_keys = ON;');
    }
  }

  applyMigrations(database);
}

function openDatabase(): DatabaseSync {
  const candidates = resolveDatabasePaths();

  for (let index = 0; index < candidates.length; index++) {
    const databasePath = candidates[index];
    let database: DatabaseSync | undefined;
    try {
      if (databasePath !== ':memory:') {
        fs.mkdirSync(path.dirname(databasePath), { recursive: true });
      }
      database = new DatabaseSync(databasePath);
      initializeDatabase(database);
      if (index > 0) {
        console.warn(`[db] Using fallback database: ${databasePath}`);
      }
      return database;
    } catch (error) {
      try {
        database?.close();
      } catch {
        // Ignore close errors on a failed connection.
      }
      console.error(`[db] Failed to initialize database at ${databasePath}:`, error);
      if (index === candidates.length - 1) {
        throw error;
      }
    }
  }

  // Unreachable: the loop always returns or throws.
  throw new Error('Unable to open a SQLite database.');
}

export function all<T>(sql: string, params: SqlValue[] = []): T[] {
  return getDb().prepare(sql).all(...params) as unknown as T[];
}

export function get<T>(sql: string, params: SqlValue[] = []): T | undefined {
  return getDb().prepare(sql).get(...params) as unknown as T | undefined;
}

export function run(sql: string, params: SqlValue[] = []) {
  return getDb().prepare(sql).run(...params);
}

export function transaction<T>(callback: () => T): T {
  const database = getDb();
  database.exec('BEGIN IMMEDIATE;');
  try {
    const result = callback();
    database.exec('COMMIT;');
    return result;
  } catch (error) {
    database.exec('ROLLBACK;');
    throw error;
  }
}

export function count(sql: string, params: SqlValue[] = []): number {
  const row = get<{ n: number }>(sql, params);
  return Number(row?.n ?? 0);
}
