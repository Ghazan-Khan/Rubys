#!/usr/bin/env node
/**
 * Generates database/2026-12-30-taxonomy.sql from the inventory in data/rubys.db.
 *
 * The migration reshapes the catalogue to the 7-department architecture
 * (Beauty, Wellness, Jewellery, Hair, Fashion & Lifestyle, Home & Everyday
 * Essentials, Gifts). It:
 *   - renames / creates departments and subcategories with SEO copy
 *   - moves every product to the category that matches its real content
 *   - deactivates empty or legacy categories and adds 301 redirects
 * It never deletes products, orders, customers or reviews.
 *
 * Run once against a freshly initialised database (before applying the
 * generated SQL), then commit the .sql file.
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const db = new DatabaseSync(path.join(root, 'data', 'rubys.db'));

const products = db
  .prepare(`SELECT id, name, category_id FROM products WHERE deleted_at IS NULL`)
  .all();
const byName = (pattern) => {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, 'i');
  return products.filter((p) => re.test(p.name));
};
const ids = (pattern) => byName(pattern).map((p) => p.id);
const assertIds = (pattern, expected) => {
  const found = ids(pattern);
  if (found.length !== expected) {
    throw new Error(`Pattern ${pattern} matched ${found.length} products, expected ${expected}: ${found.join(',')}`);
  }
  return found;
};

const exactName = (name) => new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i');
const q = (value) => `'${String(value).replace(/'/g, "''")}'`;

// ---------------------------------------------------------------------------
// Departments and subcategories
// ---------------------------------------------------------------------------
const departments = [
  {
    id: 'cat-beauty-personal-care',
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    emoji: '💄',
    sort: 10,
    bannerText: 'Everyday rituals, thoughtfully chosen',
    short: 'Facial care, beauty tools and personal care made for everyday routines.',
    description:
      "Discover women's beauty products in Pakistan curated for real daily routines — facial care, beauty tools, skincare accessories and fragrance. Practical pieces that make self-care feel effortless, with Cash on Delivery available where supported cities allow.",
    metaTitle: "Beauty & Personal Care for Women in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop women's beauty products in Pakistan: facial care, serums, face creams, beauty tools and fragrance. Nationwide delivery and Cash on Delivery where available.",
  },
  {
    id: 'cat-wellness-comfort',
    name: 'Wellness & Comfort',
    slug: 'wellness-comfort',
    emoji: '🕯️',
    sort: 20,
    bannerText: 'Comfort that cares',
    short: 'Gentle wellness and restful essentials for calmer everyday routines.',
    description:
      "Create a calmer routine with women's wellness and comfort essentials in Pakistan — scented candles, sleep mists and soothing pieces chosen for practical everyday use at home or while travelling.",
    metaTitle: "Women's Wellness & Comfort Products in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop women's wellness products, scented candles and sleep essentials in Pakistan at Ruby's.pk.",
  },
  {
    id: 'cat-jewelry-accessories',
    name: 'Jewellery & Accessories',
    slug: 'jewellery-accessories',
    emoji: '💍',
    sort: 30,
    bannerText: 'Little details, lasting impression',
    short: 'Everyday jewellery, bangles, earrings, rings and gem-set gift pieces.',
    description:
      'Discover women’s jewellery online in Pakistan, from bangles and bracelets to layered necklaces, adjustable rings, earrings and bridal-inspired gift sets. Find a piece for daily wear and one for the occasions that matter.',
    metaTitle: "Women's Jewellery Online in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop jewellery for women in Pakistan: bracelets, bangles, rings, necklaces, earrings and gift jewellery sets at Ruby's.pk.",
  },
  {
    id: 'cat-hair-care-styling',
    name: 'Hair Care & Styling',
    slug: 'hair-care-styling',
    emoji: '💇‍♀️',
    sort: 40,
    bannerText: 'Good hair days, made easier',
    short: 'Silk and satin hair accessories that care for your hair while you sleep and style.',
    description:
      "Upgrade your hair routine with women's hair accessories in Pakistan. Explore pure silk scrunchies and satin pillowcase sets chosen to be gentle on hair and comfortable for everyday styling and sleep.",
    metaTitle: "Hair Accessories & Satin Care for Women in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop silk and satin hair accessories, scrunchies and pillowcase sets for women in Pakistan at Ruby's.pk.",
  },
  {
    id: 'cat-fashion-loungewear',
    name: 'Fashion & Lifestyle',
    slug: 'fashion-lifestyle',
    emoji: '👗',
    sort: 50,
    bannerText: 'Dressed for your own kind of day',
    short: 'Modest fashion, nightwear, shoes, handbags and everyday style.',
    description:
      'Explore women’s fashion and lifestyle in Pakistan — modest co-ord sets, everyday abayas and hoodies, comfortable nightwear, shoes and khussas, handbags and clutches. Considered pieces for home, work and celebrations.',
    metaTitle: "Women's Fashion, Shoes & Handbags in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop women's fashion in Pakistan: modest suits, abayas, nightwear, shoes, khussas, handbags and clutches at Ruby's.pk.",
  },
  {
    id: 'cat-home-essentials',
    name: 'Home & Everyday Essentials',
    slug: 'home-essentials',
    emoji: '🏡',
    sort: 60,
    bannerText: 'Everything in its place',
    short: 'Kitchen and dining, drinkware, organisers and practical home pieces.',
    description:
      'Get organised and set the table with practical home essentials — cookware and serveware, insulated drinkware, jewellery organisers and cosy home accessories for everyday living in Pakistan.',
    metaTitle: "Home & Everyday Essentials in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop kitchen and dining, drinkware, jewellery organisers and home accessories in Pakistan at Ruby's.pk.",
  },
  {
    id: 'cat-seasonal-gifts',
    name: 'Gifts',
    slug: 'gifts',
    emoji: '🎁',
    sort: 70,
    bannerText: 'For every celebration',
    short: 'Gift jewellery sets and thoughtful presents for her.',
    description:
      "Find a thoughtful gift for her — bridal and festive jewellery sets, classic watches, evening clutches and skincare gift sets chosen from our real collection. Nationwide delivery across Pakistan.",
    metaTitle: "Gifts for Her in Pakistan | Jewellery & Skincare Gifts | Ruby's.pk",
    metaDescription:
      "Shop gifts for her in Pakistan: gift jewellery sets, watches, evening clutches and skincare gift sets at Ruby's.pk.",
  },
];

const subcategories = [
  // Beauty & Personal Care
  { id: 'sub-facial-care', parent: 'cat-beauty-personal-care', name: 'Facial Care', slug: 'facial-care', emoji: '🧴', sort: 10,
    short: 'Cleanse, hydrate and glow with considered facial essentials.',
    description: 'Shop women’s facial care products in Pakistan, from face washes and serums to moisturisers, creams, masks and facial kits. Every product page lists the details we have from the supplier.' },
  { id: 'sub-beauty-tools', parent: 'cat-beauty-personal-care', name: 'Beauty Tools & Accessories', slug: 'beauty-tools', emoji: '✨', sort: 20,
    short: 'Polishers, rollers, remover tools and masks for your routine.',
    description: 'Explore practical beauty tools and skincare accessories for women in Pakistan, including skin polishers, blackhead removers, a rose quartz facial roller and gua sha kit, and peel-off masks.' },
  { id: 'sub-makeup-fragrance', parent: 'cat-beauty-personal-care', name: 'Makeup & Fragrance', slug: 'makeup-fragrance', emoji: '💋', sort: 40,
    short: 'Lip colour and fragrance for daily wear and evenings out.',
    description: 'Find makeup and fragrance at Ruby’s.pk, including matte lipstick trios and rose oud eau de parfum.' },
  // Wellness & Comfort
  { id: 'sub-sleep-relaxation', parent: 'cat-wellness-comfort', name: 'Sleep & Relaxation', slug: 'sleep-relaxation', emoji: '🌙', sort: 10,
    short: 'Candles and sleep mists for calmer evenings.',
    description: 'Create a calm evening routine with scented soy candles and lavender chamomile sleep mist, chosen for restful, comfortable nights.' },
  // Jewellery & Accessories
  { id: 'sub-necklaces', parent: 'cat-jewelry-accessories', name: 'Necklaces', slug: 'necklaces', emoji: '📿', sort: 10,
    short: 'Layered chains, lockets, chokers and pendant sets.',
    description: 'Shop necklaces for women in Pakistan, from two-layer gold-plated chains and chokers to lockets, pendants and stainless steel designs.' },
  { id: 'sub-bracelets', parent: 'cat-jewelry-accessories', name: 'Bracelets & Bangles', slug: 'bracelets', emoji: '💫', sort: 20,
    short: 'Bangles, kara sets, bracelets and anklets.',
    description: 'Discover bangles, kara sets, bracelets and anklets for women in Pakistan — from everyday silver-plated pieces to festive gemstone sets.' },
  { id: 'sub-rings', parent: 'cat-jewelry-accessories', name: 'Rings', slug: 'rings', emoji: '💍', sort: 30,
    short: 'Adjustable rings and stacked ring sets for daily wear.',
    description: 'Shop rings for women and men in Pakistan, including adjustable stone rings, couple rings and silver-plated ring sets.' },
  { id: 'sub-earrings', parent: 'cat-jewelry-accessories', name: 'Earrings', slug: 'earrings', emoji: '🦋', sort: 40,
    short: 'Jhumkas, studs, drops and ear cuffs.',
    description: 'Find earrings for every occasion: golden jhumkas, pearl studs, crystal drops, ear cuffs and lightweight everyday pairs.' },
  // Hair Care & Styling
  { id: 'sub-hair-accessories', parent: 'cat-hair-care-styling', name: 'Hair & Satin Accessories', slug: 'hair-accessories', emoji: '🎀', sort: 10,
    short: 'Silk scrunchies, scarves and satin pillowcase sets.',
    description: 'Shop silk and satin hair accessories for women in Pakistan, including printed silk scrunchie and scarf sets and mulberry silk pillowcase sets with eye masks.' },
  // Fashion & Lifestyle
  { id: 'sub-modest-fashion', parent: 'cat-fashion-loungewear', name: "Women's Fashion", slug: 'womens-fashion', emoji: '🌸', sort: 10,
    short: 'Stitched suits, abayas, hoodies and dupattas.',
    description: 'Explore women’s fashion online in Pakistan: stitched lawn, chiffon and silk suits, abayas, winter hoodies and cardigans, and printed dupattas.' },
  { id: 'sub-nightwear', parent: 'cat-fashion-loungewear', name: 'Nightwear & Loungewear', slug: 'nightwear', emoji: '🛏️', sort: 20,
    short: 'Silk sleep sets, night suits and cosy home wear.',
    description: 'Shop nightwear and loungewear for women in Pakistan, from silk sleep sets and lace night suits to warm fleece pyjamas.' },
  { id: 'sub-handbags', parent: 'cat-fashion-loungewear', name: 'Handbags & Clutches', slug: 'handbags', emoji: '👜', sort: 30,
    short: 'Shoulder bags, totes, crossbody bags and evening clutches.',
    description: 'Find handbags and clutches for women in Pakistan: leather shoulder bags, structured totes, crossbody bags and embellished evening clutches.' },
  { id: 'sub-shoes', parent: 'cat-fashion-loungewear', name: 'Shoes & Slippers', slug: 'shoes', emoji: '👠', sort: 40,
    short: 'Khussas, sandals, pumps, sneakers and slippers.',
    description: 'Shop women’s footwear in Pakistan: embroidered khussas, block heels, formal pumps, sneakers, slides and cosy indoor slippers.' },
  { id: 'sub-shoe-comfort', parent: 'cat-fashion-loungewear', name: 'Insoles & Shoe Comfort', slug: 'shoe-comfort', emoji: '🦶', sort: 50,
    short: 'Insoles and shoe care for all-day comfort.',
    description: 'Make every pair more comfortable with orthopaedic insoles, massage insoles and shoe odour stickers.' },
  // Home & Everyday Essentials
  { id: 'sub-kitchen-dining', parent: 'cat-home-essentials', name: 'Kitchen & Dining', slug: 'kitchen-dining', emoji: '🍽️', sort: 10,
    short: 'Cookware, serveware and kitchen tools for everyday cooking.',
    description: 'Shop kitchen and dining essentials in Pakistan: cookware sets, saucepans, bowls, trays, utensils, steamers and lunch boxes for everyday use.' },
  { id: 'sub-drinkware', parent: 'cat-home-essentials', name: 'Drinkware', slug: 'drinkware', emoji: '🥤', sort: 20,
    short: 'Insulated bottles, tumblers and travel mugs.',
    description: 'Stay hydrated with insulated stainless steel tumblers, travel mugs, vacuum bottles and reusable glass drinkware.' },
  { id: 'sub-organization', parent: 'cat-home-essentials', name: 'Organization', slug: 'organization', emoji: '🧰', sort: 30,
    short: 'Jewellery boxes and organisers for calmer shelves.',
    description: 'Get organised with stackable jewellery boxes, portable jewellery cases and compact storage for everyday accessories.' },
  { id: 'sub-home-accessories', parent: 'cat-home-essentials', name: 'Home & Living', slug: 'home-accessories', emoji: '🕯️', sort: 40,
    short: 'Lamps and throws for a cosy home.',
    description: 'Add warmth to your space with a Nordic table lamp and a soft cotton throw blanket.' },
  // Gifts
  { id: 'sub-gift-jewelry', parent: 'cat-seasonal-gifts', name: 'Gift Jewellery', slug: 'gift-jewellery', emoji: '💐', sort: 10,
    short: 'Jhumar, bridal and gem-set jewellery sets to gift.',
    description: 'Shop gift jewellery for her in Pakistan: bridal sets with sparkling stones, jhumar and traditional jewellery sets.' },
  { id: 'sub-gifts-for-her', parent: 'cat-seasonal-gifts', name: 'Gifts for Her', slug: 'gifts-for-her', emoji: '🎁', sort: 20,
    short: 'Watches, clutches, skincare sets and keepsakes to gift.',
    description: 'Find a thoughtful gift for her: mesh and analog watches, embellished evening clutches, skincare gift sets and a keepsake pen set.' },
];

// ---------------------------------------------------------------------------
// Product assignments
// ---------------------------------------------------------------------------
const moves = new Map(); // productId -> categoryId
const assign = (categoryId, patterns) => {
  for (const pattern of patterns) {
    for (const p of byName(pattern)) {
      const overrideCats = new Set(['sub-gifts-for-her', 'sub-makeup-fragrance', 'sub-sleep-relaxation', 'sub-hair-accessories', 'sub-beauty-tools', 'sub-necklaces', 'sub-handbags', 'sub-kitchen-dining', 'sub-drinkware', 'sub-organization', 'sub-home-accessories', 'sub-shoes', 'sub-shoe-comfort', 'sub-rings', 'sub-earrings', 'sub-bracelets']);
      if (moves.has(p.id) && moves.get(p.id) !== categoryId && !overrideCats.has(categoryId)) {
        throw new Error(`Product ${p.id} (${p.name}) assigned twice: ${moves.get(p.id)} vs ${categoryId} via ${pattern}`);
      }
      moves.set(p.id, categoryId);
    }
  }
};

// --- Kitchen & Dining (explicit, because "Set" appears in bags and jewellery too)
for (const exact of [
  'Ceramic Bowls Set for Kitchen & Gifting',
  '3-Piece Floral Plastic Bowl Set for Kitchen & Festivals',
  'Triple Compartment Sauce Dish Black ABS for Sushi Snacks',
  'Salad Tray/Dish 1',
  '3-in-1 Multi Function Kitchen Tool with Wooden Handle',
  '12 Pcs Silicone Kitchen Utensil Set',
  'Royal Steamer Aluminium Silver Transparent Lid',
  '3 Pcs Aluminum Saucepan Set with Wooden Handles',
  'Ceramic Coffee Mug Set',
  'Non-Stick Cookware Set',
  'Double Layer Stainless Steel Lily Bowl',
  'Insulated Lunch Box Round Student Portable',
]) {
  assign('sub-kitchen-dining', [new RegExp(exact, 'i')]);
}

// --- Drinkware
assign('sub-drinkware', [
  /Vacuum Insulated Tumbler/,
  /Insulated Travel Mug Stainless Steel/,
  /Sport Vacuum Bottle/,
  /380ml Slub Glass Tumbler/,
  /Glass Water Bottle With Time Scale/,
]);

// --- Organization (jewellery boxes)
assign('sub-organization', [
  /Stackable Jewelry Box Set of 2/,
  /Jewellery Organizer Case Fashion Portable/,
  /Compact Leather Jewelry Box/,
]);

// --- Home & Living
assign('sub-home-accessories', [/Nordic Table Lamp/, /Cotton Throw Blanket/]);

// --- Handbags & Clutches (bags currently spread across four categories)
for (const pattern of [
  /Quilted Crossbody Bag with Gold Chain/,
  /Waxed Leather Retro Boston Bag/,
  /Women Phone Crossbody Bag/,
  /Women's Leather Plain Shoulder Bag/,
  /Women's Beige Rexine Shoulder Bag/,
  /White Leather Shoulder Bag for Women/,
  /Maroon Leather Shoulder Bag for Women/,
  /Women's Metal Embroidered Fancy Clutch/,
  /Women's Faux Leather Embroidered Fancy Clutch/,
  /Girl's PU Leather Plain Shoulder Bag/,
  /High Quality Shoulder Bag 3pcs Set For Girls/,
  /Mustard Leather Shoulder Bag for Daily Use/,
  /Girl's Leather Textured Shoulder Bag/,
  /Girl's Metal Printed Fancy Clutch/,
  /Structured Everyday Leather Tote/,
]) {
  assign('sub-handbags', [pattern]);
}

// --- Shoes & Slippers / Insoles
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-socks-slippers' || /Premium Leather Sneakers/i.test(p.name)) {
    if (/insolen/i.test(p.name)) continue;
    assign('sub-shoes', [exactName(p.name)]);
  }
}
// Keep the four insole products in Shoe Comfort (already there).
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-shoe-comfort') assign('sub-shoe-comfort', [exactName(p.name)]);
}

// --- Fashion: women's clothing + lingerie/nightwear
assetsFromArchivedFashion();
function assetsFromArchivedFashion() {
  const map = [
    [/Classic Cotton Crew T-Shirt/, 'sub-modest-fashion'],
    [/Slim Fit Denim Jacket/, 'sub-modest-fashion'],
    [/Elegant Summer Dress/, 'sub-modest-fashion'],
  ];
  for (const [pattern, cat] of map) assign(cat, [pattern]);
}
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-modest-fashion') assign('sub-modest-fashion', [exactName(p.name)]);
  if (!moves.has(p.id) && p.category_id === 'sub-nightwear') assign('sub-nightwear', [exactName(p.name)]);
}

// --- Jewellery split from Bracelets & Rings (by product type in the name)
const jewelleryBracelet = /bracelet|bangle|kara|anklet|^Chain$/i;
for (const p of products) {
  if (p.category_id !== 'sub-bracelets-rings' && p.id !== 'p-jw-45') continue;
  if (/earring|ear cuff|jhumka/i.test(p.name)) assign('sub-earrings', [exactName(p.name)]);
  else if (/ring/i.test(p.name) && !/earring/i.test(p.name)) assign('sub-rings', [exactName(p.name)]);
  else if (jewelleryBracelet.test(p.name)) assign('sub-bracelets', [exactName(p.name)]);
  else throw new Error(`Unclassified jewellery product: ${p.id} ${p.name}`);
}
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-necklaces') assign('sub-necklaces', [exactName(p.name)]);
  if (!moves.has(p.id) && p.category_id === 'sub-gift-jewelry') assign('sub-gift-jewelry', [exactName(p.name)]);
}
assign('sub-bracelets', [/Tulip Braclet/]);
// Stainless steel necklaces currently in Anti-Tarnish Jewellery
assign('sub-necklaces', [/Green Butterfly Stainless Steel - Necklace/, /Stainless Steel Resin Polish Necklace for Men/]);

// --- Beauty
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-facial-care') assign('sub-facial-care', [exactName(p.name)]);
}
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-beauty-tools') assign('sub-beauty-tools', [exactName(p.name)]);
}
// Keep peel-off mask and rose quartz roller in Beauty Tools & Accessories.
assign('sub-beauty-tools', [/CHIRS'S UK Blackhead Peel Off Face Mask/, /Rose Quartz Facial Roller & Gua Sha Kit/]);
// From the archived Beauty & Health category
assign('sub-facial-care', [/Vitamin C Glow Serum/, /Hydrating Face Cream/]);
assign('sub-makeup-fragrance', [/Matte Lipstick Trio/, /Eau de Parfum/]);
// Sleep mist belongs with sleep
assign('sub-sleep-relaxation', [/Lavender & Chamomile Sleep Mist/]);
// Satin pillowcase set
assign('sub-hair-accessories', [/Mulberry Silk Pillowcase & Eye Mask Set/]);
// Hair accessories (scarf & scrunchie)
for (const p of products) {
  if (!moves.has(p.id) && p.category_id === 'sub-hair-accessories') assign('sub-hair-accessories', [exactName(p.name)]);
}
// Wellness candle
assign('sub-sleep-relaxation', [/Jasmine & French Vanilla Soy Scented Candle/]);

assign('cat-archived', [/Farrier Hoof Knife/]);
// --- Gifts (curated from surplus categories and archived items)
assign('sub-gifts-for-her', [
  /Rose Gold Minimalist Mesh Watch/,
  /Signature Analog Watch/,
  /Silver Rhinestone Clutch for Weddings & Parties/,
  /Red Woven Clutch Pearl Clasp/,
  /Pearl & Crystal Embellished Evening Clutch/,
  /5 Piece Hand Cream Pack/,
  /Gold Series 6 Steps Facial Kit/,
  /Zafrani Whitening Cream Set of 2/,
  /Exfoliating & Night Cream Set for All Skin Types/,
  /Fountain Pen Gift Set/,
]);

// ---------------------------------------------------------------------------
// Validation: every product must end up in an active, published category
// ---------------------------------------------------------------------------
const publishedIds = new Set(subcategories.map((s) => s.id));
const parentById = new Map(subcategories.map((s) => [s.id, s.parent]));
for (const [categoryId] of departments.map((d) => [d.id])) publishedIds.add(categoryId);
const movedIds = new Set(moves.keys());
const remaining = products.filter((p) => !movedIds.has(p.id));
// Remaining products stay in their existing (kept) category if it is published.
const stay = [];
const dropped = [];
for (const p of remaining) {
  if (publishedIds.has(p.category_id)) {
    // A subcategory that remains published carries over its existing products.
    if (!parentById.has(p.category_id)) {
      throw new Error(`Product ${p.id} ${p.name} stays directly in department ${p.category_id}`);
    }
    stay.push(p);
  } else {
    dropped.push(p);
  }
}
console.log(`Products total: ${products.length}`);
console.log(`Moved explicitly: ${movedIds.size}`);
console.log(`Stay in kept subcategories: ${stay.length}`);
console.log(`Not published (archived / legacy): ${dropped.length}`);
for (const p of dropped) console.log(`  - ${p.id} | ${p.name} | was ${p.category_id}`);

// Safety: every published subcategory must have at least one product.
const finalCounts = new Map();
for (const p of [...products]) {
  const target = moves.get(p.id) ?? (stay.includes(p) ? p.category_id : null);
  if (target) finalCounts.set(target, (finalCounts.get(target) ?? 0) + 1);
}
for (const s of subcategories) {
  const n = finalCounts.get(s.id) ?? 0;
  if (n === 0) throw new Error(`Published subcategory ${s.id} (${s.name}) has no products`);
  console.log(`  ${s.parent} > ${s.name}: ${n}`);
}

// ---------------------------------------------------------------------------
// Emit SQL
// ---------------------------------------------------------------------------
const lines = [];
lines.push('-- Generated by scripts/build-taxonomy-2026-12-30.mjs — do not edit by hand.');
lines.push('-- Inventory-driven 7-department taxonomy. Additive and idempotent: moves products');
lines.push('-- into matching categories, adds redirects, never deletes data.');
lines.push('');

for (const d of departments) {
  lines.push(
    `INSERT INTO categories (id, name, slug, emoji, short_description, description, banner_text, meta_title, meta_description, is_featured, is_active, sort_order, parent_id)
VALUES (${q(d.id)}, ${q(d.name)}, ${q(d.slug)}, ${q(d.emoji)}, ${q(d.short)}, ${q(d.description)}, ${q(d.bannerText)}, ${q(d.metaTitle)}, ${q(d.metaDescription)}, 1, 1, ${d.sort}, NULL)
ON CONFLICT(id) DO UPDATE SET name = excluded.name, slug = excluded.slug, emoji = excluded.emoji, short_description = excluded.short_description, description = excluded.description, banner_text = excluded.banner_text, meta_title = excluded.meta_title, meta_description = excluded.meta_description, parent_id = NULL, is_active = 1, sort_order = excluded.sort_order, updated_at = datetime('now');`
  );
}
lines.push('');
for (const s of subcategories) {
  lines.push(
    `INSERT INTO categories (id, name, slug, emoji, short_description, description, banner_text, meta_title, meta_description, is_featured, is_active, sort_order, parent_id)
VALUES (${q(s.id)}, ${q(s.name)}, ${q(s.slug)}, ${q(s.emoji)}, ${q(s.short)}, ${q(s.description)}, ${q(s.short)}, ${q(`${s.name} in Pakistan | Ruby's.pk`)}, ${q(s.description)}, 0, 1, ${s.sort}, ${q(s.parent)})
ON CONFLICT(id) DO UPDATE SET name = excluded.name, slug = excluded.slug, emoji = excluded.emoji, short_description = excluded.short_description, description = excluded.description, meta_title = excluded.meta_title, meta_description = excluded.meta_description, parent_id = excluded.parent_id, is_active = 1, sort_order = excluded.sort_order, updated_at = datetime('now');`
  );
}
lines.push('');
lines.push('-- Deactivate departments and subcategories that are no longer part of the navigation.');
const deactivated = [
  'cat-footwear-accessories',
  'cat-travel-organization',
  'sub-hair-removal',
  'sub-foot-care',
  'sub-skincare-accessories',
  'sub-womens-wellness',
  'sub-heating-products',
  'sub-anti-tarnish-jewelry',
  'sub-bracelets-rings',
  'sub-satin-collection',
  'sub-hair-styling-tools',
  'sub-shapewear',
  'sub-plus-size',
  'sub-socks-slippers',
  'sub-heel-grips',
  'sub-makeup-organizers',
  'sub-jewelry-organizers',
  'sub-wardrobe-storage',
  'sub-travel-accessories',
  'sub-winter-collection',
  'sub-eid-collection',
  'sub-wedding-gifts',
  'sub-summer-collection',
];
for (const id of deactivated) {
  lines.push(`UPDATE categories SET is_active = 0, updated_at = datetime('now') WHERE id = ${q(id)};`);
}
lines.push('');
lines.push(`INSERT OR IGNORE INTO categories (id, name, slug, description, is_featured, is_active, sort_order) VALUES ('cat-archived', 'Archived', 'archived-catalog', 'Products kept out of the public navigation.', 0, 0, 999);`);
lines.push('');
lines.push('-- Move products to the category that matches their real content.');
for (const [productId, categoryId] of moves) {
  lines.push(`UPDATE products SET category_id = ${q(categoryId)}, updated_at = datetime('now') WHERE id = ${q(productId)};`);
}
lines.push('');
lines.push('-- Keep products that are not part of the women\u2019s lifestyle range out of the navigation.');
for (const p of dropped) {
  lines.push(`UPDATE products SET category_id = 'cat-archived' WHERE id = ${q(p.id)};`);
}
lines.push('');
lines.push('-- 301 redirects from the previous category URLs.');
const redirects = [
  ['/jewelry-accessories', '/jewellery-accessories'],
  ['/jewelry-accessories/anti-tarnish-jewelry', '/jewellery-accessories/necklaces'],
  ['/jewelry-accessories/bracelets-rings', '/jewellery-accessories/bracelets'],
  ['/jewelry-accessories/gift-jewelry', '/gifts/gift-jewellery'],
  ['/fashion-loungewear', '/fashion-lifestyle'],
  ['/fashion-loungewear/modest-fashion', '/fashion-lifestyle/womens-fashion'],
  ['/fashion-loungewear/shapewear', '/fashion-lifestyle/womens-fashion'],
  ['/fashion-loungewear/plus-size', '/fashion-lifestyle/womens-fashion'],
  ['/fashion-loungewear/nightwear', '/fashion-lifestyle/nightwear'],
  ['/footwear-accessories', '/fashion-lifestyle/shoes'],
  ['/footwear-accessories/socks-slippers', '/fashion-lifestyle/shoes'],
  ['/footwear-accessories/shoe-comfort', '/fashion-lifestyle/shoe-comfort'],
  ['/footwear-accessories/heel-grips', '/fashion-lifestyle/shoes'],
  ['/travel-organization', '/home-essentials/organization'],
  ['/travel-organization/jewelry-organizers', '/home-essentials/organization'],
  ['/travel-organization/makeup-organizers', '/home-essentials/organization'],
  ['/travel-organization/wardrobe-storage', '/home-essentials/organization'],
  ['/travel-organization/travel-accessories', '/home-essentials/drinkware'],
  ['/seasonal-gifts', '/gifts'],
  ['/seasonal-gifts/wedding-gifts', '/gifts/gifts-for-her'],
  ['/seasonal-gifts/eid-collection', '/gifts'],
  ['/seasonal-gifts/winter-collection', '/gifts'],
  ['/seasonal-gifts/summer-collection', '/gifts'],
  ['/beauty-personal-care/hair-removal', '/beauty-personal-care'],
  ['/beauty-personal-care/foot-care', '/beauty-personal-care'],
  ['/wellness-comfort/womens-wellness', '/wellness-comfort'],
  ['/wellness-comfort/heating-products', '/wellness-comfort'],
  ['/hair-care-styling/satin-collection', '/hair-care-styling/hair-accessories'],
  ['/hair-care-styling/hair-styling-tools', '/hair-care-styling/hair-accessories'],
  // Also keep the old /category/<legacy department> links working.
  ['/category/beauty-skincare', '/beauty-personal-care'],
  ['/category/clothing-fashion', '/fashion-lifestyle'],
  ['/category/bags-accessories', '/fashion-lifestyle/handbags'],
  ['/category/jewellery-watches', '/jewellery-accessories'],
  ['/category/shoes-footwear', '/fashion-lifestyle/shoes'],
  ['/category/undergarments', '/fashion-lifestyle/womens-fashion'],
  ['/category/lifestyle-personal-care', '/wellness-comfort'],
];
for (const [from, to] of redirects) {
  lines.push(`INSERT OR REPLACE INTO url_redirects (from_path, to_path) VALUES (${q(from)}, ${q(to)});`);
}
lines.push('');

const outPath = path.join(root, 'database', '2026-12-30-taxonomy.sql');
fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`\nWrote ${path.relative(root, outPath)} (${lines.length} statements)`);
db.close();
