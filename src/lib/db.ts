import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

type SqlValue = string | number | bigint | null | Uint8Array;

const databasePath = path.resolve(
  process.cwd(),
  process.env.DATABASE_PATH || path.join('data', 'rubys.db')
);

const globalForDb = globalThis as unknown as { __rubysDb?: DatabaseSync };

let databaseInstance: DatabaseSync | undefined;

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
  if (process.env.NODE_ENV !== 'production') {
    globalForDb.__rubysDb = database;
  }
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

/**
 * Additive, idempotent migrations for existing databases.
 * Keeps the admin dashboard deployable without ever resetting data.
 *
 * Order matters: columns referenced by migration SQL files must be added
 * before those files execute, otherwise an older production database fails
 * with `no such column` on the first request after a deploy.
 */
function applyMigrations(database: DatabaseSync) {
  if (!hasTable(database, 'applied_imports')) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS applied_imports (
        name        TEXT PRIMARY KEY,
        applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  }

  const appliedStatement = database.prepare('SELECT 1 AS ok FROM applied_imports WHERE name = ?');

  const columns = columnNames(database, 'products');
  if (columns.length === 0) {
    throw new Error('The products table does not exist. Run `npm run db:init` first.');
  }

  if (!columns.includes('deleted_at')) {
    database.exec('ALTER TABLE products ADD COLUMN deleted_at TEXT');
  }

  if (!appliedStatement.get('idx_products_deleted')) {
    database.exec('CREATE INDEX IF NOT EXISTS idx_products_deleted ON products(deleted_at)');
    database.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('idx_products_deleted');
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
    database.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('idx_orders_fulfillment');
  }

  // Re-running the current schema is fully idempotent (CREATE TABLE IF NOT
  // EXISTS / INSERT OR IGNORE). It heals any missing feature table on an
  // existing database even when the applied_imports ledger is out of sync.
  const schemaPath = path.join(process.cwd(), 'database.sql');
  if (fs.existsSync(schemaPath)) {
    database.exec(fs.readFileSync(schemaPath, 'utf8'));
  }

  const migrationsPath = path.join(process.cwd(), 'database', 'migrations.sql');
  if (fs.existsSync(migrationsPath) && !appliedStatement.get('migrations.sql')) {
    database.exec('BEGIN IMMEDIATE;');
    try {
      database.exec('PRAGMA foreign_keys = OFF;');
      database.exec(fs.readFileSync(migrationsPath, 'utf8'));
      database.exec('PRAGMA foreign_keys = ON;');
      database.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('migrations.sql');
      database.exec('COMMIT;');
    } catch (err) {
      database.exec('ROLLBACK;');
      throw err;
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
  ];
  const needsUpgrade =
    !appliedStatement.get(upgradeFile) || upgradeTables.some((table) => !hasTable(database, table));

  if (needsUpgrade) {
    const upgradePath = path.join(process.cwd(), 'database', upgradeFile);
    if (fs.existsSync(upgradePath)) {
      database.exec('BEGIN IMMEDIATE;');
      try {
        database.exec(fs.readFileSync(upgradePath, 'utf8'));
        database.exec('COMMIT;');
      } catch (error) {
        database.exec('ROLLBACK;');
        throw error;
      }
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

    const catalogPath = path.join(process.cwd(), 'database', file);
    if (!fs.existsSync(catalogPath)) continue;

    database.exec('BEGIN IMMEDIATE;');
    try {
      database.exec(fs.readFileSync(catalogPath, 'utf8'));
      database.exec('COMMIT;');
    } catch (error) {
      database.exec('ROLLBACK;');
      throw error;
    }
  }
}

function openDatabase(): DatabaseSync {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);

  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA busy_timeout = 30000;');

  const hasSchema = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'products'")
    .get();

  if (!hasSchema) {
    const schemaPath = path.join(process.cwd(), 'database.sql');
    const seedPath = path.join(process.cwd(), 'database', 'seed.sql');
    database.exec('PRAGMA foreign_keys = OFF;');
    if (fs.existsSync(schemaPath)) {
      database.exec(fs.readFileSync(schemaPath, 'utf8'));
    }
    if (fs.existsSync(seedPath)) {
      database.exec(fs.readFileSync(seedPath, 'utf8'));
    }
    database.exec('PRAGMA foreign_keys = ON;');
  }

  applyMigrations(database);

  return database;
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
