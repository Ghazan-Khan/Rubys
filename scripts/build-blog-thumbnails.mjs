// Builds real picture thumbnails for every published blog post (16:9 WebP, 1200x675).
// Source: a local photo in public/images/blog/sources/ when present, otherwise a real
// product photograph from the same store (picked from the topic).
// Output: public/images/blog/<post-slug>.webp and database/2026-12-31-blog-images.sql
// Usage: node scripts/build-blog-thumbnails.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = path.resolve(root, process.env.DATABASE_PATH || path.join('data', 'rubys.db'));
const outDir = path.join(root, 'public', 'images', 'blog');
const srcDir = path.join(outDir, 'sources');
const sqlFile = path.join(root, 'database', '2026-12-31-blog-images.sql');
const importName = '2026-12-31-blog-images.sql';

// Real product photographs used when a post has no dedicated local photo yet.
const PRODUCT_PHOTO = {
  'best-hair-accessories-for-women': 'p-mkz-29', // Herbal Hair Conditioner
  'womens-wellness-comfort-shopping-guide': 'p-bs-01', // Gold Series 6 Steps Facial Kit
  'how-to-choose-skincare-accessories': 'p-bs-23', // Viki Skin Polisher
  'how-to-care-for-anti-tarnish-jewellery': 'p-jw-17', // Silver Flower Bracelet
  'best-everyday-accessories-for-women': 'p-ba-01', // Crossbody bag
  'how-to-choose-the-right-hair-styling-tools': 'p-mkz-37', // Electric comb
  'practical-travel-accessories-for-women': 'p-jw-02', // Portable jewellery organizer case
  'best-gifts-for-women-pakistan': 'p-jw-07', // Gold plated Kundan Jhumar (gift jewellery)
};

const db = new DatabaseSync(dbPath, { readOnly: true });
const posts = db.prepare("SELECT id, slug, title FROM blog_posts WHERE status = 'published' ORDER BY id").all();
const postImage = db.prepare(`
  SELECT COALESCE(pi.image_url, p.image_url) AS url
  FROM products p
  LEFT JOIN product_images pi ON pi.id = (
    SELECT id FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1
  )
  WHERE p.id = ? AND COALESCE(pi.image_url, p.image_url) IS NOT NULL
  LIMIT 1
`);
// First product with a real photo in a category slug.
const categoryPhoto = db.prepare(`
  SELECT COALESCE(pi.image_url, p.image_url) AS url, p.id
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN product_images pi ON pi.id = (
    SELECT id FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC, id ASC LIMIT 1
  )
  WHERE c.slug = ? AND p.is_active = 1 AND p.deleted_at IS NULL
    AND COALESCE(pi.image_url, p.image_url) IS NOT NULL
  ORDER BY p.is_featured DESC, p.id ASC
  LIMIT 1
`);

// Topic-based fallbacks by category slug when the named product has no photo.
const CATEGORY_FALLBACK = {
  'best-hair-accessories-for-women': 'personal-care',
  'womens-wellness-comfort-shopping-guide': 'gifts-for-her',
  'how-to-choose-skincare-accessories': 'beauty-tools',
  'how-to-care-for-anti-tarnish-jewellery': 'bracelets',
  'best-everyday-accessories-for-women': 'handbags',
  'how-to-choose-the-right-hair-styling-tools': 'personal-care',
  'practical-travel-accessories-for-women': 'organization',
  'best-gifts-for-women-pakistan': 'gift-jewellery',
  'how-to-choose-jewellery-everyday-wear': 'necklaces',
};

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(srcDir, { recursive: true });

const lines = [];
const report = [];

for (const post of posts) {
  const localSource = path.join(srcDir, `${post.slug}.jpg`);
  let buffer = null;
  let source = '';
  if (fs.existsSync(localSource)) {
    buffer = fs.readFileSync(localSource);
    source = 'local photo';
  } else {
    let url = null;
    if (PRODUCT_PHOTO[post.slug]) {
      const row = postImage.get(PRODUCT_PHOTO[post.slug]);
      if (row) url = String(row.url);
    }
    if (!url && CATEGORY_FALLBACK[post.slug]) {
      const row = categoryPhoto.get(CATEGORY_FALLBACK[post.slug]);
      if (row) url = String(row.url);
    }
    if (url) {
      if (url.startsWith('/')) {
        buffer = fs.readFileSync(path.join(root, 'public', url.replace(/^\//, '')));
      } else {
        const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Rubys.pk blog thumbnail builder)' } });
        if (res.ok) buffer = Buffer.from(await res.arrayBuffer());
      }
      source = 'product photo';
    }
  }
  if (!buffer) {
    console.error(`SKIP (no photo): ${post.slug}`);
    continue;
  }
  const outPath = path.join(outDir, `${post.slug}.webp`);
  try {
    await sharp(buffer)
      .rotate()
      .resize(1200, 675, { fit: 'cover', position: 'centre' })
      .webp({ quality: 80 })
      .toFile(outPath);
  } catch (err) {
    console.error(`SKIP (sharp): ${post.slug} ${err.message}`);
    continue;
  }
  const publicUrl = `/images/blog/${post.slug}.webp`;
  const esc = (s) => `'${String(s).replace(/'/g, "''")}'`;
  lines.push(
    `UPDATE blog_posts SET featured_image = ${esc(publicUrl)} WHERE id = ${esc(post.id)} AND (featured_image IS NULL OR featured_image = '');`
  );
  report.push({ slug: post.slug, publicUrl, source });
}

db.close();

const sql = `-- ============================================================
-- Ruby's.pk — Blog post thumbnail pictures (${report.length} published posts)
-- ------------------------------------------------------------
-- Generated by scripts/build-blog-thumbnails.mjs. Do not edit by hand.
-- Sets blog_posts.featured_image to a local 16:9 WebP picture.
-- Existing admin-set images are kept. Idempotent.
-- ============================================================

${lines.join('\n')}

INSERT OR IGNORE INTO applied_imports (name) VALUES ('${importName}');

-- End of blog thumbnails ------------------------------------
`;
fs.writeFileSync(sqlFile, sql, 'utf8');
console.log(`Wrote ${report.length} blog thumbnails and ${path.relative(root, sqlFile)}.`);
for (const r of report) console.log(`${r.slug.padEnd(46)} ${r.publicUrl} (${r.source})`);
