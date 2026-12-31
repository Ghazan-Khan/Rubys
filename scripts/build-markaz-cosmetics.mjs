// Builds database/markaz-cosmetics-2026-12-31.sql from the Markaz cosmetics CSV export.
//
// Usage: node scripts/build-markaz-cosmetics.mjs [path-to-csv-or-table.txt]
// The export may be a comma CSV or the pipe-delimited Markdown table saved by the owner.
// Products are filed under four new subcategories of "Beauty & Personal Care":
// Mehndi, Nails, Personal Care and Makeup Bundles.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultSource = '.cloud-attachments/750d71910537d8da73ecc1834c5ad1ff522c16053ab55fcad8696b32c05da706.txt';
const source = process.argv[2] || defaultSource;
const outFile = path.join(root, 'database', 'markaz-cosmetics-2026-12-31.sql');
const importName = 'markaz-cosmetics-2026-12-31.sql';
const dbPath = path.resolve(root, process.env.DATABASE_PATH || path.join('data', 'rubys.db'));

const text = fs.readFileSync(path.resolve(root, source), 'utf8').replace(/^\uFEFF/, '');

/** Parse either a Markdown pipe table (with \| escapes) or a normal CSV. */
function parseRows(content) {
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines[0].trim().startsWith('|')) {
    const tableLines = lines.filter((l) => l.trim().startsWith('|') && !/^\|\s*-/.test(l.trim()));
    const split = (line) => {
      const s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
      const cells = [];
      let cur = '';
      let quoted = false;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === '\\' && s[i + 1] === '|') {
          cur += '|';
          i++;
        } else if (ch === '"') {
          quoted = !quoted;
          cur += ch;
        } else if (ch === '|' && !quoted) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    };
    return tableLines.map(split);
  }
  // Regular RFC 4180 CSV.
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    if (inQuotes) {
      if (c === '"') {
        if (content[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\r') { /* skip */ }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length > 0) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function cleanHtmlText(html) {
  if (!html) return '';
  let t = html;
  // Drop the Markaz promo lines and link.
  t = t.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '');
  t = t.replace(/<p>\s*Delivered across Pakistan with cash on delivery\.\s*<\/p>/gi, '');
  t = t.replace(/<p>\s*View this product on Markaz\s*<\/p>/gi, '');
  t = t.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, p1) => {
    const item = p1.replace(/<[^>]+>/g, '').trim();
    return item ? ` · ${item}` : '';
  });
  t = t.replace(/<ul\b[^>]*>([\s\S]*?)<\/ul>/gi, (_m, p1) => `\n\n${p1.trim().replace(/^ · /, '')}\n\n`);
  t = t.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_m, p1) => `\n\n${p1}\n\n`);
  t = t.replace(/<br\s*\/?>/gi, '\n');
  t = t.replace(/<[^>]+>/g, ' ');
  t = t
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, '’');
  t = t.replace(/[ \t]+/g, ' ');
  t = t.replace(/·\s*·/g, '·');
  t = t.replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  return t;
}

function makeSlug(name) {
  return name
    .toLowerCase()
    .replace(/['"’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sqlEscape(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function capText(value, max) {
  const s = value.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : cut.length).replace(/[,;:.\s]+$/, '')}…`;
}

// --- Existing data (for unique slugs) -------------------------------
const existingSlugs = new Set();
const existingIds = new Set();
if (fs.existsSync(dbPath)) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  for (const r of db.prepare('SELECT slug FROM products').all()) existingSlugs.add(String(r.slug));
  for (const r of db.prepare('SELECT id FROM products').all()) existingIds.add(String(r.id));
  db.close();
}

// --- Category definitions -------------------------------------------
const SUBS = [
  {
    key: 'Mehndi',
    id: 'sub-mehndi',
    name: 'Mehndi',
    slug: 'mehndi',
    emoji: '🌿',
    sort: 50,
    short: 'Bridal and party mehndi cones, henna powder and easy mehndi stickers.',
    description:
      "Shop mehndi and henna essentials at Ruby's.pk, including bridal and party mehndi cones, pure henna powder and ready-to-use mehndi stickers for weddings and festivals. Every product page lists the details we have from the supplier.",
    banner: 'Traditional henna for every celebration',
    metaTitle: "Mehndi & Henna Products in Pakistan | Ruby's.pk",
    metaDescription:
      "Buy bridal and party mehndi cones, henna powder and mehndi stickers online in Pakistan with nationwide delivery from Ruby's.pk.",
  },
  {
    key: 'Nails',
    id: 'sub-nails',
    name: 'Nails',
    slug: 'nails',
    emoji: '💅',
    sort: 60,
    short: 'Press-on nails, artificial nails, nail polish and nail care kits.',
    description:
      "Find nails and nail care at Ruby's.pk: press-on and artificial nails, nail polish sets, nail art kits and nail tools for salon-style results at home. Every product page lists the details we have from the supplier.",
    banner: 'Salon-style nails at home',
    metaTitle: "Nails, Press-On Nails & Nail Kits in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop press-on nails, artificial nails, nail polish and nail kits online in Pakistan with nationwide delivery from Ruby's.pk.",
  },
  {
    key: 'Personal Care',
    id: 'sub-personal-care',
    name: 'Personal Care',
    slug: 'personal-care',
    emoji: '🧼',
    sort: 70,
    short: 'Soaps, deodorants, foot care, hair care and everyday personal care.',
    description:
      "Shop personal care essentials at Ruby's.pk, including herbal soaps, deodorants, foot and bath care, hair care and skin creams for everyday routines. Every product page lists the details we have from the supplier.",
    banner: 'Everyday care, simply chosen',
    metaTitle: "Personal Care Products in Pakistan | Ruby's.pk",
    metaDescription:
      "Buy personal care products online in Pakistan: herbal soaps, deodorants, foot care, hair care and creams with delivery from Ruby's.pk.",
  },
  {
    key: 'Bundles',
    id: 'sub-makeup-bundles',
    name: 'Makeup Bundles',
    slug: 'makeup-bundles',
    emoji: '💄',
    sort: 80,
    short: 'Complete makeup sets and value bundles with several items in one pack.',
    description:
      "Shop makeup bundles and complete makeup kits at Ruby's.pk, with eyeshadow palettes, lipsticks, foundation, fixers and more in one set. Every product page lists the details we have from the supplier.",
    banner: 'One set, a full look',
    metaTitle: "Makeup Kits & Makeup Bundles in Pakistan | Ruby's.pk",
    metaDescription:
      "Buy makeup bundles and complete makeup kits online in Pakistan, with eyeshadow palettes, foundation, lipstick sets and more at Ruby's.pk.",
  },
];
const subByKey = new Map(SUBS.map((s) => [s.key, s]));

// --- Parse source ---------------------------------------------------
const rows = parseRows(text);
const header = rows[0].map((h) => h.trim());
const col = (name) => header.indexOf(name);
const idx = {
  type: col('Type'),
  sku: col('SKU'),
  name: col('Name'),
  short: col('Short description'),
  desc: col('Description'),
  inStock: col('In stock?'),
  price: col('Regular price'),
  categories: col('Categories'),
  images: col('Images'),
  parent: col('Parent'),
  attrName: col('Attribute 1 name'),
  attrValue: col('Attribute 1 value(s)'),
};
for (const [key, i] of Object.entries(idx)) {
  if (i < 0) throw new Error(`Missing CSV column: ${key}`);
}

const variationsByParent = new Map();
const parents = [];
for (const r of rows.slice(1)) {
  const type = (r[idx.type] || '').trim();
  if (type === 'simple' || type === 'variable') parents.push(r);
  else if (type === 'variation') {
    const p = (r[idx.parent] || '').trim();
    if (!variationsByParent.has(p)) variationsByParent.set(p, []);
    variationsByParent.get(p).push(r);
  }
}

const FACT_KEYS =
  /^(material|color|colour|package includes|product feature|texture|volume|weight|pack of|size|type|skin type|skin types|deal includes|bundle includes|note|product code|quantity|pieces|pattern)\s*:/i;

function isFactList(text) {
  return text
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((s) => FACT_KEYS.test(s));
}

function buildShortDescription(name, cleaned, sub) {
  const parts = cleaned.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  // Prefer a real prose paragraph when the supplier wrote one. Paragraphs that
  // are only "Key: Value" facts are handled as bullets below.
  const prose = parts.find(
    (p) => p.length > 40 && !p.startsWith('·') && !FACT_KEYS.test(p) && !isFactList(p)
  );
  if (prose) {
    const firstSentence = prose.split(/(?<=[.!?])\s+/)[0] || prose;
    if (firstSentence.length >= 25) return capText(firstSentence, 160);
  }
  // Otherwise use the first meaningful facts or bullets.
  const bullets = parts
    .join(' · ')
    .split('·')
    .map((s) => s.trim().replace(/[.;:]+$/, ''))
    .map((s) => s.replace(/^\s*·\s*|\s*·\s*$/g, ''))
    .filter(
      (s) =>
        s &&
        s.length > 2 &&
        s.length <= 70 &&
        !/^product code\b/i.test(s) &&
        !/^note:/i.test(s) &&
        !/^before using any new cosmetic/i.test(s) &&
        !/^pack of\b/i.test(s) &&
        !/^deal includes$/i.test(s) &&
        !/^bundle includes$/i.test(s)
    );
  if (bullets.length >= 2) return capText(bullets.slice(0, 2).join(' · '), 160);
  if (bullets.length === 1) return capText(`${name} — ${bullets[0]}`, 160);
  return capText(`${name} from our ${sub.name} collection, delivered across Pakistan.`, 160);
}

function capMetaTitle(name) {
  const suffix = " | Ruby's.pk";
  if (name.length + suffix.length <= 65) return `${name}${suffix}`;
  const limit = 65 - suffix.length;
  let cut = name.slice(0, limit);
  const space = cut.lastIndexOf(' ');
  if (space > 30) cut = cut.slice(0, space);
  return `${cut.replace(/[,;:.\s-]+$/, '')}${suffix}`;
}

const categoryStatements = SUBS.map(
  (s) =>
    `(${sqlEscape(s.id)}, ${sqlEscape(s.name)}, ${sqlEscape(s.slug)}, ${sqlEscape(s.description)}, ${sqlEscape(s.short)}, 'cat-beauty-personal-care', ${sqlEscape(s.emoji)}, ${sqlEscape(s.banner)}, 0, 'all', 1, ${s.sort}, ${sqlEscape(s.metaTitle)}, ${sqlEscape(s.metaDescription)})`
);

const productValues = [];
const imageValues = [];
const report = [];
const batchSlugs = new Set();
let prodIndex = 0;

for (const row of parents) {
  const type = (row[idx.type] || '').trim();
  const rawSku = (row[idx.sku] || '').trim();
  const name = (row[idx.name] || '').replace(/\s+/g, ' ').trim();
  const catPath = (row[idx.categories] || '').trim();
  const leaf = catPath.split('>').map((s) => s.trim()).filter(Boolean).pop() || '';
  const sub = subByKey.get(leaf);
  if (!sub) throw new Error(`No category mapping for "${catPath}" (${name})`);
  if (!rawSku || !name) throw new Error(`Row missing SKU or name: ${JSON.stringify(row.slice(0, 3))}`);

  prodIndex += 1;
  const prodId = `p-mkz-${String(prodIndex).padStart(2, '0')}`;
  if (existingIds.has(prodId)) throw new Error(`Product id already exists: ${prodId}`);

  const variations = variationsByParent.get(rawSku) || [];
  let price = Number(row[idx.price]);
  if (!Number.isFinite(price) || price <= 0) {
    const varPrices = variations.map((v) => Number(v[idx.price])).filter((n) => Number.isFinite(n) && n > 0);
    if (varPrices.length === 0) throw new Error(`No valid price for ${rawSku}`);
    price = Math.min(...varPrices);
  }
  price = Math.round(price);

  let description = cleanHtmlText(row[idx.desc]);
  if (type === 'variable') {
    const colors = variations
      .map((v) => (v[idx.attrValue] || '').trim())
      .filter(Boolean);
    const attrName = (row[idx.attrName] || 'Color').trim() || 'Color';
    const attrValue = (row[idx.attrValue] || colors.join(', ')).trim();
    if (attrValue) {
      // Colour options live in the description so the storefront attribute parser shows them.
      description = `${attrName}: ${attrValue}\n\n${description}`;
    }
  }
  const rawShort = cleanHtmlText(row[idx.short]);
  const shortDescription = rawShort && rawShort.length >= 25 ? capText(rawShort, 160) : buildShortDescription(name, description, sub);

  // Unique slug across the whole catalog and this batch.
  let baseSlug = makeSlug(name) || `markaz-product-${prodIndex}`;
  if (baseSlug.length > 140) baseSlug = baseSlug.slice(0, 140).replace(/-[^-]*$/, '');
  let slug = baseSlug;
  let n = 2;
  while (existingSlugs.has(slug) || batchSlugs.has(slug)) {
    slug = `${baseSlug}-${n}`;
    n += 1;
  }
  batchSlugs.add(slug);

  const imageUrls = (row[idx.images] || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('http'));
  const primaryImage = imageUrls[0] || null;

  // Real data only: no invented ratings, reviews, badges, discounts or best-seller flags.
  const stock = 25;
  const metaTitle = capMetaTitle(name);
  const metaDescription = shortDescription;

  productValues.push(
    `(${sqlEscape(prodId)}, ${sqlEscape(name)}, ${sqlEscape(slug)}, ${sqlEscape(rawSku)}, ${sqlEscape(description)}, ${sqlEscape(shortDescription)}, ${price}, NULL, NULL, ${sqlEscape(sub.id)}, 'Ruby''s Select', ${stock}, 0, 1, ${sqlEscape(sub.emoji)}, ${sqlEscape(primaryImage)}, NULL, 0, 0, 0, ${sqlEscape(metaTitle)}, ${sqlEscape(metaDescription)}, datetime('now'))`
  );

  imageUrls.forEach((url, i) => {
    imageValues.push(
      `(${sqlEscape(`pi-mkz-${String(prodIndex).padStart(2, '0')}-${i + 1}`)}, ${sqlEscape(prodId)}, ${sqlEscape(url)}, ${sqlEscape(name)}, ${i}, ${i === 0 ? 1 : 0})`
    );
  });

  report.push({ prodId, sku: rawSku, type, name, sub: sub.name, price, images: imageUrls.length, slug, short: shortDescription, variations: variations.length });
}

if (productValues.length === 0) throw new Error('No products found in the source file.');

const sql = `-- ============================================================
-- Ruby's.pk — Markaz cosmetics catalog import (${parents.length} products)
-- ------------------------------------------------------------
-- Generated by scripts/build-markaz-cosmetics.mjs. Do not edit by hand.
-- Source: Markaz cosmetics export (mehndi, nails, personal care, bundles).
-- Products are filed under four subcategories of Beauty & Personal Care.
-- Idempotent: every statement uses INSERT OR IGNORE and the file is
-- recorded in applied_imports so the app applies it only once.
-- ============================================================

-- Subcategories under Beauty & Personal Care -------------------
INSERT OR IGNORE INTO categories (id, name, slug, description, short_description, parent_id, emoji, banner_text, is_featured, seasonal_visibility, is_active, sort_order, meta_title, meta_description) VALUES
${categoryStatements.join(',\n')};

-- Products ------------------------------------------------------
INSERT OR IGNORE INTO products (id, name, slug, sku, description, short_description, price, sale_price, cost_price, category_id, brand, stock_quantity, is_featured, is_active, emoji, image_url, badge, rating, review_count, sold_count, meta_title, meta_description, created_at) VALUES
${productValues.join(',\n')};

-- Gallery images ------------------------------------------------
INSERT OR IGNORE INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary) VALUES
${imageValues.join(',\n')};

INSERT OR IGNORE INTO applied_imports (name) VALUES (${sqlEscape(importName)});

-- End of Markaz cosmetics import -------------------------------
`;

fs.writeFileSync(outFile, sql, 'utf8');
console.log(`Wrote ${path.relative(root, outFile)}: ${productValues.length} products, ${imageValues.length} images, ${SUBS.length} subcategories.`);
for (const r of report) {
  console.log(`${r.prodId} | ${r.sub} | Rs ${r.price} | imgs ${r.images} | ${r.name}${r.variations ? ` (${r.variations} variations)` : ''}\n    short: ${r.short}`);
}
