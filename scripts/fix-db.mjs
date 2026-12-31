#!/usr/bin/env node
/**
 * Repair an existing Ruby's.pk database in place after the feature upgrade.
 *
 * Usage:
 *   npm run db:repair
 *
 * Safe, additive and idempotent: never drops tables or deletes data.
 * Use this when the app shows "Application error: a server-side exception
 * has occurred" because the production database predates the migration
 * ordering fix (no such column: deleted_at / no such table: site_settings).
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFiles } from './load-env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnvFiles(root);
const dbPath = path.resolve(root, process.env.DATABASE_PATH || path.join('data', 'rubys.db'));

if (!fs.existsSync(dbPath)) {
  console.error(`Database not found: ${dbPath}`);
  console.error('Run `npm run db:init` to create a new database first.');
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 30000;');

const runFile = (relativePath) => {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing SQL file: ${fullPath}`);
    process.exit(1);
  }
  db.exec(fs.readFileSync(fullPath, 'utf8'));
};

const tableExists = (name) =>
  Boolean(db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));
const isApplied = (name) =>
  tableExists('applied_imports') &&
  Boolean(db.prepare('SELECT 1 AS ok FROM applied_imports WHERE name = ?').get(name));
const columnsOf = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);

console.log(`Using database: ${dbPath}`);

db.exec(`
  CREATE TABLE IF NOT EXISTS applied_imports (
    name        TEXT PRIMARY KEY,
    applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// These columns must exist before migrations.sql runs: it sets products.deleted_at.
const productColumns = columnsOf('products');
if (!productColumns.includes('deleted_at')) {
  db.exec('ALTER TABLE products ADD COLUMN deleted_at TEXT');
  console.log('Added products.deleted_at');
}

const orderColumns = columnsOf('orders');
for (const [column, definition] of [
  ['cod_fee_amount', 'INTEGER NOT NULL DEFAULT 0'],
  ['internal_notes', 'TEXT'],
  ['cancellation_reason', 'TEXT'],
  ['cancelled_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
  ['created_by', 'TEXT REFERENCES users(id) ON DELETE SET NULL'],
  // SQLite cannot ADD COLUMN with a non-constant default such as datetime('now').
  // Add the column as nullable TEXT, then backfill existing rows below.
  ['status_updated_at', 'TEXT'],
]) {
  if (!orderColumns.includes(column)) {
    db.exec(`ALTER TABLE orders ADD COLUMN ${column} ${definition}`);
    console.log(`Added orders.${column}`);
  }
}
db.exec(
  "UPDATE orders SET status_updated_at = COALESCE(updated_at, created_at, datetime('now')) WHERE status_updated_at IS NULL"
);

if (!columnsOf('order_items').includes('variation')) {
  db.exec('ALTER TABLE order_items ADD COLUMN variation TEXT');
  console.log('Added order_items.variation');
}

// Idempotent current schema heals any missing feature table/defaults.
runFile('database.sql');
console.log('Schema verified.');

if (!isApplied('migrations.sql')) {
  runFile('database/migrations.sql');
  console.log('Applied database/migrations.sql');
}
db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('migrations.sql');
db.prepare('INSERT OR IGNORE INTO applied_imports (name) VALUES (?)').run('idx_products_deleted');

const upgradeTables = [
  'site_settings',
  'home_banners',
  'order_status_history',
  'email_logs',
  'customer_messages',
  'url_redirects',
];
if (!isApplied('2026-12-17-upgrade.sql') || upgradeTables.some((name) => !tableExists(name))) {
  runFile('database/2026-12-17-upgrade.sql');
  console.log('Applied database/2026-12-17-upgrade.sql');
}

for (const file of [
  'beauty-skincare-catalog.sql',
  'clothing-fashion-catalog.sql',
  'bags-accessories-catalog.sql',
  'jewellery-watches-catalog.sql',
  'shoes-footwear-catalog.sql',
  'lifestyle-personal-catalog.sql',
]) {
  if (isApplied(file)) continue;
  const catalogPath = path.join(root, 'database', file);
  if (!fs.existsSync(catalogPath)) continue;
  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec(fs.readFileSync(catalogPath, 'utf8'));
    db.exec('COMMIT;');
    console.log(`Applied database/${file}`);
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

const requiredTables = [...upgradeTables, 'products', 'categories', 'orders', 'users', 'media'];
const missing = requiredTables.filter((name) => !tableExists(name));
if (missing.length > 0) {
  console.error(`Missing required tables: ${missing.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log('Database repair complete. All required tables and columns are present.');
}
db.close();
