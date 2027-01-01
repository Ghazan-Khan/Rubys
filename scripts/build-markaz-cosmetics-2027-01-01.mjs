// Builds database/markaz-cosmetics-2027-01-01.sql from the Markaz export CSV
// (markaz-woocommerce-2027-01-01.csv, saved as a pipe-delimited Markdown table).
//
// Usage: node scripts/build-markaz-cosmetics-2027-01-01.mjs <path-to-export>
// Existing SKUs are skipped, so the import adds only new products.
// Products go to the matching live category:
//   Cosmetics > Personal Care      -> Personal Care (sub-personal-care)
//   Cosmetics > Eye                -> Makeup & Fragrance (sub-makeup-fragrance)
//   Cosmetics > Nails              -> Nails (sub-nails)
//   Cosmetics > Skin Care          -> Facial Care (sub-facial-care)
//   Cosmetics > Makeup Accessories -> Beauty Tools & Accessories (sub-beauty-tools)
//   Women's Stitched > 3 Piece Suits -> Women's Fashion (sub-modest-fashion)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
if (!source) throw new Error('Pass the Markaz export file path.');
const outFile = path.join(root, 'database', 'markaz-cosmetics-2027-01-01.sql');
const importName = 'markaz-cosmetics-2027-01-01.sql';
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

// --- Existing data (skip products that are already in the catalog) ---
const existingSkus = new Set();
const existingSlugs = new Set();
const existingIds = new Set();
let maxProdNo = 0;
if (fs.existsSync(dbPath)) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  for (const r of db.prepare('SELECT sku, slug, id FROM products').all()) {
    existingSkus.add(String(r.sku));
    existingSlugs.add(String(r.slug));
    existingIds.add(String(r.id));
    const m = /^p-mkz-(\d+)$/.exec(String(r.id));
    if (m) maxProdNo = Math.max(maxProdNo, Number(m[1]));
  }
  db.close();
}

// --- Category mapping (leaf name in the export -> live category) -----
const CATS = {
  'Personal Care': { id: 'sub-personal-care', name: 'Personal Care', emoji: '🧼' },
  Eye: { id: 'sub-makeup-fragrance', name: 'Makeup & Fragrance', emoji: '💋' },
  Nails: { id: 'sub-nails', name: 'Nails', emoji: '💅' },
  'Skin Care': { id: 'sub-facial-care', name: 'Facial Care', emoji: '🧴' },
  'Makeup Accessories': { id: 'sub-beauty-tools', name: 'Beauty Tools & Accessories', emoji: '✨' },
  '3 Piece Suits': { id: 'sub-modest-fashion', name: "Women's Fashion", emoji: '🌸' },
};
const NIGHTWEAR = { id: 'sub-nightwear', name: 'Nightwear & Loungewear', emoji: '🛏️' };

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

/** Build "Key: Value" attribute lines from variation rows. */
function attributeLines(attrName, variations) {
  const values = variations
    .map((v) => (v[idx.attrValue] || '').trim())
    .filter(Boolean);
  const name = (attrName || '').trim();
  if (!name || name === 'Variant') return [];
  const lines = [];
  if (name === 'Size') {
    if (values.length) lines.push(`Available Sizes: ${values.join(', ')}`);
  } else if (name === 'Color' || name === 'Colour') {
    if (values.length) lines.push(`Color: ${values.join(', ')}`);
  } else if (name.includes('/')) {
    // For example "Size / Color" with values like "Medium / Blue".
    const groups = name.split('/').map((s) => s.trim());
    groups.forEach((g, gi) => {
      const seen = [];
      for (const value of values) {
        const part = value.split('/').map((s) => s.trim())[gi];
        if (part && !seen.includes(part)) seen.push(part);
      }
      if (seen.length === 0) return;
      const key = g === 'Size' ? 'Available Sizes' : g === 'Color' || g === 'Colour' ? 'Color' : g;
      lines.push(`${key}: ${seen.join(', ')}`);
    });
  } else if (values.length && values.some((v) => v !== 'Default')) {
    lines.push(`${name}: ${values.join(', ')}`);
  }
  return lines;
}

const productValues = [];
const imageValues = [];
const report = [];
const skipped = [];
const batchSlugs = new Set();
let prodIndex = maxProdNo;

for (const row of parents) {
  const type = (row[idx.type] || '').trim();
  const rawSku = (row[idx.sku] || '').trim();
  const name = (row[idx.name] || '').replace(/\s+/g, ' ').trim();
  if (!rawSku || !name) throw new Error(`Row missing SKU or name: ${JSON.stringify(row.slice(0, 3))}`);

  if (existingSkus.has(rawSku)) {
    skipped.push({ sku: rawSku, name });
    continue;
  }

  const catPath = (row[idx.categories] || '').trim();
  const leaf = catPath.split('>').map((s) => s.trim()).filter(Boolean).pop() || '';
  let sub = CATS[leaf];
  if (!sub) throw new Error(`No category mapping for "${catPath}" (${name})`);
  // Night suits that Markaz files under stitched suits belong in Nightwear.
  if (leaf === '3 Piece Suits' && /nightwear|night suit|nightwear set|sleepwear|sleep set/i.test(name)) {
    sub = NIGHTWEAR;
  }

  prodIndex += 1;
  const prodNo = String(prodIndex).padStart(2, '0');
  const prodId = `p-mkz-${prodNo}`;
  if (existingIds.has(prodId)) throw new Error(`Product id already exists: ${prodId}`);

  const variations = variationsByParent.get(rawSku) || [];
  let price = Number(row[idx.price]);
  if (!Number.isFinite(price) || price <= 0) {
    const varPrices = variations.map((v) => Number(v[idx.price])).filter((n) => Number.isFinite(n) && n > 0);
    if (varPrices.length === 0) throw new Error(`No valid price for ${rawSku}`);
    price = Math.min(...varPrices);
  }
  price = Math.round(price);

  let description = cleanHtmlText(row[idx.desc]).replace(/^Product Description\s+/i, '');
  const rawShort = cleanHtmlText(row[idx.short]);
  // Build the short text before adding size/colour option lines, so it uses
  // real product details instead of the option list.
  const shortDescription =
    rawShort && rawShort.length >= 25 ? capText(rawShort, 160) : buildShortDescription(name, description, sub);
  if (type === 'variable') {
    const attrLines = attributeLines(row[idx.attrName], variations)
      .filter((line) => {
        const key = line.slice(0, line.indexOf(':')).trim().toLowerCase();
        return !new RegExp(`(^|\\n)\\s*(·\\s*)?${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`, 'i').test(description);
      });
    if (attrLines.length) description = `${attrLines.join('\n')}\n\n${description}`;
  }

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
  const stock = 25;
  const metaTitle = capMetaTitle(name);
  const metaDescription = shortDescription;

  productValues.push(
    `(${sqlEscape(prodId)}, ${sqlEscape(name)}, ${sqlEscape(slug)}, ${sqlEscape(rawSku)}, ${sqlEscape(description)}, ${sqlEscape(shortDescription)}, ${price}, NULL, NULL, ${sqlEscape(sub.id)}, 'Ruby''s Select', ${stock}, 0, 1, ${sqlEscape(sub.emoji)}, ${sqlEscape(primaryImage)}, NULL, 0, 0, 0, ${sqlEscape(metaTitle)}, ${sqlEscape(metaDescription)}, datetime('now'))`
  );

  imageUrls.forEach((url, i) => {
    imageValues.push(
      `(${sqlEscape(`pi-mkz-${prodNo}-${i + 1}`)}, ${sqlEscape(prodId)}, ${sqlEscape(url)}, ${sqlEscape(name)}, ${i}, ${i === 0 ? 1 : 0})`
    );
  });

  report.push({ prodId, sku: rawSku, type, name, sub: sub.name, price, images: imageUrls.length, slug, short: shortDescription, variations: variations.length });
}

if (productValues.length === 0) throw new Error('No new products found in the source file.');

const sql = `-- ============================================================
-- Ruby's.pk — Markaz catalog import (${parents.length - skipped.length} new products)
-- ------------------------------------------------------------
-- Generated by scripts/build-markaz-cosmetics-2027-01-01.mjs. Do not edit by hand.
-- Source: markaz-woocommerce-2027-01-01.csv.
-- Products are filed under the existing matching categories.
-- Idempotent: every statement uses INSERT OR IGNORE and the file is
-- recorded in applied_imports so the app applies it only once.
-- ============================================================

-- Products ------------------------------------------------------
INSERT OR IGNORE INTO products (id, name, slug, sku, description, short_description, price, sale_price, cost_price, category_id, brand, stock_quantity, is_featured, is_active, emoji, image_url, badge, rating, review_count, sold_count, meta_title, meta_description, created_at) VALUES
${productValues.join(',\n')};

-- Gallery images ------------------------------------------------
INSERT OR IGNORE INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary) VALUES
${imageValues.join(',\n')};

INSERT OR IGNORE INTO applied_imports (name) VALUES (${sqlEscape(importName)});

-- End of Markaz catalog import ----------------------------------
`;

fs.writeFileSync(outFile, sql, 'utf8');
console.log(`Wrote ${path.relative(root, outFile)}: ${productValues.length} products, ${imageValues.length} images.`);
console.log(`Skipped ${skipped.length} products that already exist:`);
for (const s of skipped) console.log(`  - ${s.sku} | ${s.name}`);
for (const r of report) {
  console.log(`${r.prodId} | ${r.sub} | Rs ${r.price} | imgs ${r.images} | ${r.name}${r.variations ? ` (${r.variations} variations)` : ''}\n    short: ${r.short}`);
}
