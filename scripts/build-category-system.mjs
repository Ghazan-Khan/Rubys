#!/usr/bin/env node
/**
 * Generates database/category-system.sql from the canonical taxonomy definition.
 * The generated SQL is additive and idempotent; src/lib/db.ts applies it once
 * using the applied_imports ledger.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TAXONOMY = [
  {
    id: 'cat-beauty-personal-care',
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    emoji: '💄',
    bannerText: 'Everyday rituals, thoughtfully chosen',
    short: 'Beauty tools, skincare essentials and personal care made for everyday routines.',
    description:
      "Discover women's beauty products in Pakistan curated for real daily routines — from facial care and beauty tools to gentle hair removal and foot care. Practical, affordable pieces that make self-care feel effortless, with Cash on Delivery available across supported cities.",
    metaTitle: "Beauty & Personal Care for Women in Pakistan | Ruby's.pk",
    metaDescription:
      "Shop women's beauty products in Pakistan: beauty tools, facial care, hair removal and foot care essentials. Thoughtfully selected with nationwide delivery and Cash on Delivery.",
    faqs: [
      { q: 'What beauty essentials can I find in this collection?', a: 'You will find facial care, beauty tools, hair removal and foot care items selected for everyday personal care routines.' },
      { q: 'Are skincare products suitable for all skin types?', a: 'Check each product description for skin type and usage notes. If you have sensitive skin, patch test before regular use.' },
    ],
    subs: [
      {
        id: 'sub-beauty-tools', name: 'Beauty Tools', slug: 'beauty-tools', emoji: '✨',
        short: 'Precision tools that make everyday grooming simple.',
        description:
          'Explore practical beauty tools for women in Pakistan, including facial rollers, exfoliating tools, blackhead removers and grooming accessories. Each listing shows its material and usage details so you can choose what suits your routine.',
        metaTitle: 'Beauty Tools for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop beauty tools for women in Pakistan: facial rollers, exfoliators, blackhead removers and everyday grooming accessories at Ruby\'s.pk.',
        faqs: [
          { q: 'Which beauty tools are best for a simple routine?', a: 'Start with a gentle facial cleanser tool or ice roller and add specialised tools as your routine grows.' },
          { q: 'How do I clean reusable beauty tools?', a: 'Follow the care instructions on the product listing; most reusable tools should be wiped or washed and dried thoroughly after use.' },
        ],
      },
      {
        id: 'sub-hair-removal', name: 'Hair Removal', slug: 'hair-removal', emoji: '🌿',
        short: 'Gentle, convenient hair removal options.',
        description:
          'Find women’s hair removal essentials in Pakistan, from rechargeable lady shavers and facial hair removers to compact waxing accessories. Compare product details and choose the method that fits your comfort and routine.',
        metaTitle: 'Women\'s Hair Removal Products in Pakistan | Lady Shaver & Waxing | Ruby\'s.pk',
        metaDescription: 'Shop lady shavers, facial hair removers and waxing accessories in Pakistan. Practical women\'s hair removal products with clear details at Ruby\'s.pk.',
        faqs: [
          { q: 'Can I use a lady shaver on sensitive areas?', a: 'Check the product description for intended use and follow the included safety guidance for sensitive skin.' },
          { q: 'Do you stock rechargeable hair removal tools?', a: 'Availability changes with stock; use the In stock filter on this page to see rechargeable options ready to ship.' },
        ],
      },
      {
        id: 'sub-foot-care', name: 'Foot Care', slug: 'foot-care', emoji: '🦶',
        short: 'Soft, cared-for feet with everyday foot essentials.',
        description:
          'Explore foot care essentials for women in Pakistan, including foot grinders, heel socks, cushions and soothing care accessories. Small daily habits that keep your feet comfortable in every season.',
        metaTitle: 'Foot Care Products for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop women\'s foot care in Pakistan: foot grinders, moisturising heel socks and comfort accessories at Ruby\'s.pk.',
        faqs: [
          { q: 'What helps with dry heels?', a: 'Moisturising heel socks and regular gentle exfoliation are popular everyday options; see individual product descriptions for details.' },
          { q: 'Are electric foot grinders available?', a: 'Use the product list and filters on this page to check currently available electric foot care tools.' },
        ],
      },
      {
        id: 'sub-facial-care', name: 'Facial Care', slug: 'facial-care', emoji: '🧴',
        short: 'Cleanse, hydrate and glow with considered facial essentials.',
        description:
          'Shop women’s facial care products in Pakistan, from cleansers and serums to moisturisers, masks and facial kits. Every product page lists size, texture and skin type notes wherever provided by the supplier.',
        metaTitle: 'Facial Care & Skincare Products for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop facial cleansers, serums, moisturisers, masks and facial kits for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'How do I choose a facial moisturiser?', a: 'Match texture and skin type notes in the product description to your skin, and introduce one new product at a time.' },
          { q: 'Are facial kits suitable for home use?', a: 'Most multi-step facial kits are designed for home use; follow the step-by-step directions included with the product.' },
        ],
      },
    ],
  },
  {
    id: 'cat-wellness-comfort',
    name: 'Wellness & Comfort',
    slug: 'wellness-comfort',
    emoji: '🕯️',
    bannerText: 'Comfort that cares',
    short: 'Gentle wellness, warmth and restful everyday comfort.',
    description:
      'Create a calmer routine with women’s wellness and comfort essentials in Pakistan — heating products, sleep accessories and menstrual comfort pieces chosen for practical everyday use at home or while travelling.',
    metaTitle: 'Women\'s Wellness & Comfort Products in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop women\'s wellness products, heating comfort items, sleep masks and relaxation essentials in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'What comfort products are useful at home?', a: 'Heating belts, reusable gel packs, sleep masks and soft comfort accessories are popular everyday choices.' },
      { q: 'How do I check product dimensions before ordering?', a: 'Size and capacity details are listed in each product description wherever supplied.' },
    ],
    subs: [
      {
        id: 'sub-womens-wellness', name: "Women's Wellness", slug: 'womens-wellness', emoji: '🌸',
        short: 'Thoughtful everyday wellness accessories.',
        description:
          'Browse women’s wellness accessories in Pakistan, including menstrual comfort products and self-care pieces designed to make monthly routines more comfortable and considered.',
        metaTitle: 'Women\'s Wellness Accessories in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop women\'s wellness accessories and menstrual comfort products in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What falls under women\'s wellness?', a: 'This range includes menstrual comfort items and practical self-care accessories; see each listing for exact contents.' },
          { q: 'Are product ingredients or materials listed?', a: 'Material and usage details are included in the product description when provided by the supplier.' },
        ],
      },
      {
        id: 'sub-heating-products', name: 'Heating Products', slug: 'heating-products', emoji: '🔥',
        short: 'Soothing warmth whenever you need it.',
        description:
          'Explore heating belts, reusable hot and cold gel packs and warming comfort accessories for women in Pakistan, ideal for quiet evenings at home and seasonal self-care.',
        metaTitle: 'Heating Belts & Hot Cold Gel Packs in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop heating belts, reusable hot and cold gel packs and warming comfort accessories in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Can gel packs be used hot and cold?', a: 'Check the individual product description for heating and cooling instructions and safe usage limits.' },
          { q: 'Are heating belts reusable?', a: 'Refer to the listing for power source and reuse details; electric items should always be used according to the supplied safety notes.' },
        ],
      },
      {
        id: 'sub-sleep-relaxation', name: 'Sleep & Relaxation', slug: 'sleep-relaxation', emoji: '🌙',
        short: 'Small rituals for calmer evenings and better rest.',
        description:
          'Shop sleep masks, cooling eye masks, pillowcases and relaxation accessories in Pakistan. Simple, soft essentials to make your bedtime routine feel more restful.',
        metaTitle: 'Sleep Masks & Relaxation Accessories in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop sleep masks, cooling eye masks, satin pillowcases and relaxation accessories for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What makes a good sleep mask?', a: 'Look for soft material, a comfortable fit and light-blocking coverage; check the product description for fabric details.' },
          { q: 'Are cooling eye masks reusable?', a: 'Many gel eye masks can be chilled and reused; confirm care instructions on the specific product page.' },
        ],
      },
    ],
  },
  {
    id: 'cat-jewelry-accessories',
    name: 'Jewelry & Accessories',
    slug: 'jewelry-accessories',
    emoji: '💍',
    bannerText: 'Little details, lasting impression',
    short: 'Everyday jewellery, layered necklaces and gift-ready sets.',
    description:
      'Discover women’s jewellery online in Pakistan, from anti-tarnish stainless steel pieces and natural stone bracelets to layered necklaces, adjustable rings and bridal-inspired gift sets. Find a piece for daily wear and one for the occasions that matter.',
    metaTitle: 'Women\'s Jewelry Online in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop anti-tarnish jewelry, bracelets, rings, necklaces and gift jewelry sets for women in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'Do you offer anti-tarnish jewelry?', a: 'Yes — use the Anti-Tarnish Jewelry subcategory and the Material filter to find stainless steel and water-resistant pieces.' },
      { q: 'How should I care for fashion jewellery?', a: 'Keep pieces dry, store them separately and apply perfume or lotion before wearing to help preserve the finish.' },
    ],
    subs: [
      {
        id: 'sub-anti-tarnish-jewelry', name: 'Anti-Tarnish Jewelry', slug: 'anti-tarnish-jewelry', emoji: '🛡️',
        short: 'Stainless steel and water-resistant pieces for everyday wear.',
        description:
          'Shop anti-tarnish jewelry in Pakistan, including stainless steel and water-resistant necklaces, bracelets and rings chosen for low-maintenance daily styling.',
        metaTitle: 'Anti-Tarnish & Stainless Steel Jewelry in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop anti-tarnish and stainless steel jewelry for women in Pakistan — water-resistant everyday pieces at Ruby\'s.pk.',
        faqs: [
          { q: 'What is anti-tarnish jewelry?', a: 'Pieces made with tarnish-resistant finishes such as stainless steel, designed to keep their look with simple care.' },
          { q: 'Can I wear stainless steel jewelry daily?', a: 'Stainless steel is a practical choice for everyday wear; rinse and dry after exposure to sweat or water.' },
        ],
      },
      {
        id: 'sub-bracelets-rings', name: 'Bracelets & Rings', slug: 'bracelets-rings', emoji: '💫',
        short: 'Stackable rings, charm bracelets and stone pieces.',
        description:
          'Explore bracelets and rings for women in Pakistan — adjustable and stackable rings, natural stone bracelets, Korean-inspired charm bracelets and elegant cuffs for layering or gifting.',
        metaTitle: 'Bracelets & Rings for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop adjustable rings, stackable rings, charm bracelets and natural stone bracelets for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Are the rings adjustable?', a: 'Many listings specify adjustable or free sizing; check each product description for exact sizing details.' },
          { q: 'Can I stack bracelets and rings?', a: 'Yes, several pieces in this range are designed for layering; compare materials and finishes on each product page.' },
        ],
      },
      {
        id: 'sub-necklaces', name: 'Necklaces', slug: 'necklaces', emoji: '📿',
        short: 'Pearl, pendant and layered necklaces.',
        description:
          'Find women’s necklaces in Pakistan, from delicate pendant chains and freshwater pearl pieces to layered gold-plated sets and personalised styles for everyday or occasion wear.',
        metaTitle: 'Necklaces & Pendants for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop layered necklaces, pearl pendants and chain sets for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Do layered necklace sets come with matching earrings?', a: 'Some sets include matching earrings; the exact contents are listed under Package Includes on each product page.' },
          { q: 'How do I stop necklaces from tangling?', a: 'Store each necklace separately in a pouch or divided jewellery organiser.' },
        ],
      },
      {
        id: 'sub-gift-jewelry', name: 'Gift Jewelry', slug: 'gift-jewelry', emoji: '🎁',
        short: 'Jewellery sets ready to give.',
        description:
          'Choose gift jewellery in Pakistan for Eid, weddings and birthdays — coordinated jewellery sets, bridal-inspired pieces and elegant presentations that feel personal without the guesswork.',
        metaTitle: 'Jewelry Gift Sets for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop jewellery gift sets, bridal-inspired pieces and occasion jewellery for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Are gift jewellery sets boxed?', a: 'Packaging details vary by product; check the Package Includes field on the listing.' },
          { q: 'Can jewellery be a last-minute gift?', a: 'Use the In stock filter to see pieces ready to dispatch and review delivery information before ordering.' },
        ],
      },
    ],
  },
  {
    id: 'cat-hair-care-styling',
    name: 'Hair Care & Styling',
    slug: 'hair-care-styling',
    emoji: '💇‍♀️',
    bannerText: 'Good hair days, made easier',
    short: 'Satin essentials, claw clips and heatless styling tools.',
    description:
      'Upgrade your hair routine with women’s hair accessories and styling tools in Pakistan. Explore satin scrunchies and bonnets, sculpted claw clips, detangling brushes and heatless curling kits chosen for gentle everyday styling.',
    metaTitle: 'Hair Accessories & Styling Tools for Women in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop satin scrunchies, sleeping bonnets, claw clips and hair styling tools for women in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'Why choose satin hair accessories?', a: 'Satin and silk accessories help reduce friction on hair while you sleep or style.' },
      { q: 'Are heatless curling kits available?', a: 'Check this category for the latest heatless styling tools and use the In stock filter for immediate availability.' },
    ],
    subs: [
      {
        id: 'sub-hair-accessories', name: 'Hair Accessories', slug: 'hair-accessories', emoji: '🎀',
        short: 'Scrunchies, claw clips and everyday hair ties.',
        description:
          'Shop women’s hair accessories in Pakistan, including silk and satin scrunchies, sculpted and floral claw clips, microfiber hair towels and sectioning clips for effortless daily styling.',
        metaTitle: 'Hair Accessories for Women in Pakistan | Scrunchies & Claw Clips | Ruby\'s.pk',
        metaDescription: 'Shop silk scrunchies, satin scrunchies, claw clips and hair towels for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What hair accessories are good for daily use?', a: 'Satin scrunchies, soft claw clips and microfiber towels are gentle, practical everyday staples.' },
          { q: 'Do claw clips suit thick hair?', a: 'Check the size and grip details in each product description to match your hair type.' },
        ],
      },
      {
        id: 'sub-hair-styling-tools', name: 'Hair Styling Tools', slug: 'hair-styling-tools', emoji: '🪮',
        short: 'Brushes, curlers and styling essentials.',
        description:
          'Discover hair styling tools for women in Pakistan, from detangling brushes and oil applicator combs to heatless curling kits and multi-barrel stylers for at-home looks.',
        metaTitle: 'Hair Styling Tools for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop detangling brushes, heatless curling kits and hair styling tools for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What is a heatless curling kit?', a: 'A soft styling set that creates waves without heat; follow the directions included with the product.' },
          { q: 'How do I pick a detangling brush?', a: 'Look for flexible bristles and a comfortable grip suited to your hair length and texture.' },
        ],
      },
      {
        id: 'sub-satin-collection', name: 'Satin Collection', slug: 'satin-collection', emoji: '🌷',
        short: 'Soft satin and silk pieces for hair and sleep.',
        description:
          'Explore satin and silk collection pieces in Pakistan — sleeping bonnets, satin pillowcases and soft scrunchies designed to care for hair overnight and between styles.',
        metaTitle: 'Satin Bonnets & Pillowcases in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop satin sleeping bonnets, silk pillowcases and satin hair accessories in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What is a satin sleeping bonnet for?', a: 'It helps protect hair from friction and tangling overnight while you sleep.' },
          { q: 'How do I wash satin pillowcases?', a: 'Follow the care label; gentle washing and air drying help keep the fabric smooth.' },
        ],
      },
    ],
  },
  {
    id: 'cat-fashion-loungewear',
    name: 'Fashion & Loungewear',
    slug: 'fashion-loungewear',
    emoji: '👗',
    bannerText: 'Dressed for your own kind of day',
    short: 'Modest fashion, loungewear, nightwear and shapewear.',
    description:
      'Explore women’s fashion and loungewear in Pakistan — modest co-ord sets, everyday abayas, comfortable nightwear, seamless shapewear and plus-size styles. Considered wardrobe pieces for home, work and celebrations.',
    metaTitle: 'Women\'s Fashion & Loungewear in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop modest fashion, nightwear, loungewear, shapewear and plus-size women\'s clothing in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'How do I find my size?', a: 'Use the Available Sizes and size chart details in each product description before ordering.' },
      { q: 'Do you carry modest and plus-size styles?', a: 'Yes — browse the Modest Fashion and Plus Size subcategories for dedicated options.' },
    ],
    subs: [
      {
        id: 'sub-shapewear', name: 'Shapewear', slug: 'shapewear', emoji: '🩱',
        short: 'Seamless support under everyday outfits.',
        description:
          'Shop women’s shapewear in Pakistan, including seamless tummy-control slips, shaping briefs and smooth everyday foundation layers designed to sit comfortably under clothing.',
        metaTitle: 'Women\'s Shapewear in Pakistan | Seamless Tummy Control | Ruby\'s.pk',
        metaDescription: 'Shop seamless tummy-control slips and women\'s shapewear in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'How should shapewear fit?', a: 'It should feel snug and supportive without restricting breathing or movement; check the size details on each listing.' },
          { q: 'Is shapewear visible under clothes?', a: 'Look for seamless styles and check fabric and colour notes in the product description.' },
        ],
      },
      {
        id: 'sub-nightwear', name: 'Nightwear', slug: 'nightwear', emoji: '🌙',
        short: 'Comfortable sets, sleepwear and cosy pajamas.',
        description:
          'Shop women’s nightwear online in Pakistan — matching nightwear sets, satin night suits, cotton loungewear and cosy winter pajamas made for relaxing at home.',
        metaTitle: 'Women\'s Nightwear Online in Pakistan | Night Suits & Pajamas | Ruby\'s.pk',
        metaDescription: 'Shop matching nightwear sets, satin night suits and comfortable pajamas for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What fabrics are common in nightwear?', a: 'Cotton, satin and fleece options appear across the range; each listing states the fabric.' },
          { q: 'Are nightwear sets available in multiple sizes?', a: 'Check the Available Sizes field in the product description for each set.' },
        ],
      },
      {
        id: 'sub-modest-fashion', name: 'Modest Fashion', slug: 'modest-fashion', emoji: '🧕',
        short: 'Abayas, co-ords and graceful everyday silhouettes.',
        description:
          'Discover modest fashion in Pakistan — everyday abayas, modest co-ord sets, flowing maxi dresses and coordinated suits that balance ease, coverage and modern styling.',
        metaTitle: 'Modest Fashion for Women in Pakistan | Abayas & Co-ord Sets | Ruby\'s.pk',
        metaDescription: 'Shop everyday abayas, modest co-ord sets and graceful women\'s clothing in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What styles are in modest fashion?', a: 'Look for abayas, modest co-ord sets, maxi dresses and full-length stitched suits in this range.' },
          { q: 'Are fabric details provided?', a: 'Yes, fabric and piece count are listed in the description for each stitched outfit.' },
        ],
      },
      {
        id: 'sub-plus-size', name: 'Plus Size', slug: 'plus-size', emoji: '✨',
        short: 'Comfortable, flattering plus-size clothing.',
        description:
          'Browse plus-size women’s clothing in Pakistan, including plus-size modest styles and relaxed everyday pieces with clear sizing and fabric details on every product page.',
        metaTitle: 'Plus Size Women\'s Clothing in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop plus-size women\'s clothing and modest styles in Pakistan with clear sizing details at Ruby\'s.pk.',
        faqs: [
          { q: 'How do I check plus-size measurements?', a: 'Read the size chart and shirt or trouser measurements listed in the product description.' },
          { q: 'Can I filter by available size?', a: 'Use the Size filter on this page once sizes are listed for the products shown.' },
        ],
      },
    ],
  },
  {
    id: 'cat-footwear-accessories',
    name: 'Footwear Accessories',
    slug: 'footwear-accessories',
    emoji: '👠',
    bannerText: 'Comfort in every step',
    short: 'Heel grips, insoles, slippers and everyday comfort.',
    description:
      'Make every pair more wearable with women’s footwear accessories in Pakistan — gel heel cushions, heel grips, shoe-size adjusters, orthopedic insoles, comfort socks and non-slip indoor slippers.',
    metaTitle: 'Women\'s Footwear Accessories in Pakistan | Heel Grips & Insoles | Ruby\'s.pk',
    metaDescription: 'Shop heel grips, gel cushions, insoles, comfort socks and indoor slippers for women in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'How do heel grips help?', a: 'Heel grips add cushioning and help prevent slipping at the back of a shoe.' },
      { q: 'Are insoles available for different shoe sizes?', a: 'Many insoles list a size range in the description; check the range before ordering.' },
    ],
    subs: [
      {
        id: 'sub-shoe-comfort', name: 'Shoe Comfort', slug: 'shoe-comfort', emoji: '🦶',
        short: 'Insoles, cushions and shoe-size solutions.',
        description:
          'Explore shoe comfort accessories in Pakistan, including gel and orthopedic insoles, cushioned pads and shoe adjusters that help make favourite footwear more comfortable for longer wear.',
        metaTitle: 'Shoe Insoles & Comfort Accessories in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop gel insoles, orthopedic cushions and shoe comfort accessories for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Can insoles be trimmed to fit?', a: 'Some listings mention trim-to-fit sizing; check the product description for details.' },
          { q: 'What is the difference between gel and foam insoles?', a: 'Gel insoles focus on cushioning and shock absorption, while foam inserts often add light everyday support.' },
        ],
      },
      {
        id: 'sub-heel-grips', name: 'Heel Grips', slug: 'heel-grips', emoji: '👡',
        short: 'Stop slipping and protect heels.',
        description:
          'Find heel grips and heel protectors in Pakistan — back-counter protectors, anti-slip pads and heel cushions for new heels, flats and sandals.',
        metaTitle: 'Heel Grips & Heel Protectors in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop heel grips, back-counter protectors and gel heel cushions for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'How do I apply heel grips?', a: 'Clean and dry the inside back of the shoe, peel the backing and press firmly into place.' },
          { q: 'Will heel grips work on flats?', a: 'They are suitable for flats, pumps and sandals wherever the heel needs extra grip or cushioning.' },
        ],
      },
      {
        id: 'sub-socks-slippers', name: 'Socks & Slippers', slug: 'socks-slippers', emoji: '🧦',
        short: 'Cosy indoor slippers and everyday socks.',
        description:
          'Shop women’s comfort socks and non-slip indoor slippers in Pakistan, from plush winter slippers and quick-drying flip-flops to everyday home footwear.',
        metaTitle: 'Women\'s Socks & Indoor Slippers in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop non-slip indoor slippers, cosy winter slippers and women\'s comfort socks in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What slippers are best for indoor use?', a: 'Look for non-slip soles and soft, easy-clean materials; check the sole details in each listing.' },
          { q: 'Are slippers available in different sizes?', a: 'Check the size range in the product description, which often lists UK or EU sizing.' },
        ],
      },
    ],
  },
  {
    id: 'cat-travel-organization',
    name: 'Travel & Organization',
    slug: 'travel-organization',
    emoji: '🧳',
    bannerText: 'Everything in its place',
    short: 'Makeup, jewellery and wardrobe organisers for calmer days.',
    description:
      'Get organised at home and on the move with women’s travel and organisation essentials in Pakistan. Explore makeup organisers, jewellery travel cases, wardrobe drawer dividers, packing cubes and handbag organisers.',
    metaTitle: 'Travel & Organization Essentials for Women in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop makeup organizers, jewelry organizers, wardrobe storage and travel accessories for women in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'What organisers work best for small spaces?', a: 'Drawer dividers, compact cosmetic pouches and stacking jewellery boxes make efficient use of limited space.' },
      { q: 'Are travel cases included in this range?', a: 'Yes, see Travel Accessories and Jewelry Organizers for portable cases and packing solutions.' },
    ],
    subs: [
      {
        id: 'sub-makeup-organizers', name: 'Makeup Organizers', slug: 'makeup-organizers', emoji: '💄',
        short: 'Vanity organisers and cosmetic pouches.',
        description:
          'Shop makeup organizers in Pakistan — structured vanity organisers, compartmentalised cosmetic pouches and rotating holders that keep daily beauty essentials neat and easy to reach.',
        metaTitle: 'Makeup Organizers & Cosmetic Pouches in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop acrylic vanity organizers, rotating makeup organizers and cosmetic pouches in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What is the difference between a vanity organiser and a cosmetic pouch?', a: 'A vanity organiser stays on a dresser for daily access, while a cosmetic pouch is made for carrying or packing products.' },
          { q: 'How do I clean acrylic organisers?', a: 'Wipe with a soft damp cloth and mild soap, then dry fully before placing products back inside.' },
        ],
      },
      {
        id: 'sub-jewelry-organizers', name: 'Jewelry Organizers', slug: 'jewelry-organizers', emoji: '💎',
        short: 'Travel cases and storage boxes for precious pieces.',
        description:
          'Explore jewelry organizers online in Pakistan, including compact travel jewellery cases, compartmentalised storage boxes and pouch organisers that help prevent tangles and scratches.',
        metaTitle: 'Jewelry Organizers & Travel Cases in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop jewellery storage boxes and portable jewellery travel cases in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What should I look for in a jewellery travel case?', a: 'Secure closures, separate compartments and a compact shape that fits your handbag or luggage.' },
          { q: 'Can these organisers hold necklaces?', a: 'Check compartment layouts in each product description for longer pieces and chain storage.' },
        ],
      },
      {
        id: 'sub-wardrobe-storage', name: 'Wardrobe Storage', slug: 'wardrobe-storage', emoji: '🗄️',
        short: 'Drawer dividers and handbag storage solutions.',
        description:
          'Organise your closet with wardrobe drawer dividers, bra and underwear organisers, handbag storage inserts, hijab organisers and scarf hangers chosen for practical everyday tidiness.',
        metaTitle: 'Wardrobe Storage & Drawer Dividers in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop wardrobe drawer dividers, handbag organisers, hijab organisers and scarf hangers in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Do drawer dividers fit standard wardrobes?', a: 'Measure your drawer first and compare with the dimensions listed in each product description.' },
          { q: 'What helps organise handbags?', a: 'Handbag inserts and structured storage bags help keep shapes and prevent dust when bags are not in use.' },
        ],
      },
      {
        id: 'sub-travel-accessories', name: 'Travel Accessories', slug: 'travel-accessories', emoji: '✈️',
        short: 'Packing cubes, bottles and on-the-go essentials.',
        description:
          'Find women’s travel accessories in Pakistan, from packing cubes and makeup travel bags to reusable water bottles, insulated tumblers and compact on-the-go essentials.',
        metaTitle: 'Women\'s Travel Accessories in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop packing cubes, travel bags, insulated bottles and women\'s travel accessories in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'Are packing cubes useful for short trips?', a: 'Yes, they separate outfits and make it easier to find items without unpacking everything.' },
          { q: 'Do you stock reusable water bottles?', a: 'Browse this subcategory for insulated bottles and tumblers with capacity listed in each description.' },
        ],
      },
    ],
  },
  {
    id: 'cat-seasonal-gifts',
    name: 'Seasonal & Gifts',
    slug: 'seasonal-gifts',
    emoji: '🎁',
    bannerText: 'For every season and celebration',
    short: 'Winter layers, Eid gifts, wedding sets and summer essentials.',
    description:
      'Shop seasonal collections and thoughtful gifts for women in Pakistan — winter shawls and thermal comfort, Eid jewellery and bangle boxes, bridal accessories and summer sun-care essentials.',
    metaTitle: 'Seasonal Collections & Gifts for Women in Pakistan | Ruby\'s.pk',
    metaDescription: 'Shop winter accessories, Eid gifts, wedding gift sets and summer essentials for women in Pakistan at Ruby\'s.pk.',
    faqs: [
      { q: 'Do you curate gifts for Eid and weddings?', a: 'Yes — explore the Eid Collection and Wedding Gifts subcategories for coordinated jewellery and accessory sets.' },
      { q: 'Are seasonal items available all year?', a: 'Seasonal ranges depend on stock; use the In stock filter to see what is currently available.' },
    ],
    subs: [
      {
        id: 'sub-winter-collection', name: 'Winter Collection', slug: 'winter-collection', emoji: '🧣',
        short: 'Warm shawls, fleece layers and winter self-care.',
        description:
          'Explore women’s winter accessories in Pakistan, including wool and fleece shawls, thermal socks and gloves, cosy indoor slippers, winter knitwear and warming self-care kits.',
        metaTitle: 'Women\'s Winter Accessories in Pakistan | Shawls & Thermal Wear | Ruby\'s.pk',
        metaDescription: 'Shop wool shawls, fleece layers, thermal socks and winter accessories for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What winter accessories are most useful?', a: 'Shawls, thermal socks, cosy slippers and warm knit layers are practical staples for Pakistani winters.' },
          { q: 'Are fabric details listed for shawls?', a: 'Yes, check the Material and Fabric fields in each product description.' },
        ],
      },
      {
        id: 'sub-eid-collection', name: 'Eid Collection', slug: 'eid-collection', emoji: '🌙',
        short: 'Festive jewellery and Eid gift boxes.',
        description:
          'Shop Eid gifts for women in Pakistan — bangle gift boxes, festive jewellery sets, khussa and jewellery pairings and personalised Eid gift ideas for loved ones.',
        metaTitle: 'Eid Gifts & Jewelry for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop Eid gift boxes, bangle sets and festive jewellery for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What makes a good Eid gift?', a: 'Coordinated bangle or jewellery sets and festive accessories are popular, easy-to-choose gifts.' },
          { q: 'Are Eid gift sets boxed?', a: 'Check Package Includes in the product details to confirm whether a gift box is included.' },
        ],
      },
      {
        id: 'sub-wedding-gifts', name: 'Wedding Gifts', slug: 'wedding-gifts', emoji: '💐',
        short: 'Bridal accessories and bridesmaid gift sets.',
        description:
          'Find wedding gifts for women in Pakistan — bridal accessory boxes, bridesmaid gift sets, wedding jewellery sets and keepsake pieces chosen for celebrations.',
        metaTitle: 'Wedding Gifts & Bridal Accessories for Women in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop bridal accessory boxes, bridesmaid gifts and wedding jewellery sets for women in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What wedding gifts can I choose from?', a: 'Bridal accessory boxes, coordinated jewellery sets and bridesmaid gifts are featured in this collection.' },
          { q: 'Can I check what is included in a gift set?', a: 'Product descriptions list the exact contents under Package Includes.' },
        ],
      },
      {
        id: 'sub-summer-collection', name: 'Summer Collection', slug: 'summer-collection', emoji: '☀️',
        short: 'Light layers, sun-care bundles and cool essentials.',
        description:
          'Explore summer essentials for women in Pakistan — lightweight accessories, UV-protection sunglasses, compact misting fans, reusable misting bottles and warm-weather bundles.',
        metaTitle: 'Women\'s Summer Accessories & Essentials in Pakistan | Ruby\'s.pk',
        metaDescription: 'Shop summer accessories, UV-protection sunglasses, misting fans and lightweight travel essentials in Pakistan at Ruby\'s.pk.',
        faqs: [
          { q: 'What is useful for summer in Pakistan?', a: 'Lightweight scarves, sun accessories, reusable bottles and cooling personal care items are popular choices.' },
          { q: 'Are UV-protection details listed?', a: 'Where provided by the supplier, eyewear and sun-care specifications appear in the product description.' },
        ],
      },
    ],
  },
];

const LEGACY_REDIRECTS = [
  ['clothing-fashion', 'fashion-loungewear'],
  ['beauty-skincare', 'beauty-personal-care'],
  ['bags-accessories', 'travel-organization'],
  ['jewellery-watches', 'jewelry-accessories'],
  ['shoes-footwear', 'footwear-accessories'],
  ['undergarments', 'fashion-loungewear/shapewear'],
  ['lifestyle-personal-care', 'wellness-comfort'],
];

// Deterministic product-to-subcategory assignment based on real product titles.
// First matching rule wins; fallbacks assign to the closest main category.
const SUB_RULES = [
  ['sub-anti-tarnish-jewelry', /stainless steel|anti.?tarnish|water.?resistant/i],
  ['sub-jewelry-organizers', /jewel(?:lery|ry) (?:box|organizer|organiser|case)|jewel(?:lery|ry) box/i],
  ['sub-makeup-organizers', /makeup organizer|cosmetic pouch|vanity organizer/i],
  ['sub-wardrobe-storage', /drawer divider|storage bag|hanger organizer|bra organizer|scarf hanger|handbag organizer/i],
  ['sub-bracelets-rings', /ring|bangle|bracelet|anklet|kara|ear ?cuff/i],
  ['sub-necklaces', /necklace|pendant|locket|choker/i],
  ['sub-gift-jewelry', /jewel(?:lery|ry) set|bridal|jhumar|earring/i],
  ['sub-hair-accessories', /scrunchie|claw clip|hair clip|hair towel|scarf/i],
  ['sub-satin-collection', /satin|silk pillowcase|bonnet/i],
  ['sub-hair-styling-tools', /curler|detangl|comb|styling brush|hair oil applicator/i],
  ['sub-shapewear', /shapewear|tummy.?control|seamless underwear/i],
  ['sub-nightwear', /night suit|nightwear|nightgown|pajama|sleep set|loungewear/i],
  ['sub-modest-fashion', /abaya|modest|kurti|stitched|maxi|dupatta|lehenga|dress|suit|hoodie|cardigan|jacket|t-shirt/i],
  ['sub-foot-care', /foot grinder|heel sock|foot care|pedicure/i],
  ['sub-hair-removal', /lady shaver|hair removal|wax heater|facial hair trimmer/i],
  ['sub-beauty-tools', /blackhead|vacuum|skin polisher|beauty tool|ice roller|gua sha|facial roller/i],
  ['sub-facial-care', /facial|face wash|face cream|serum|mask|exfoliat|lipstick|lip tint|eye cream|mist|night cream|whitening|glow|cream|gel|oil/i],
  ['sub-sleep-relaxation', /sleep mask|eye mask|pillowcase|sleep mist|candle|relaxation/i],
  ['sub-heating-products', /heating belt|gel pack|hot.?cold/i],
  ['sub-womens-wellness', /wellness|menstrual|yoga mat|mindful|journal/i],
  ['sub-shoe-comfort', /insole|shoe grip|foot odor|shoe cushion/i],
  ['sub-heel-grips', /heel grip|heel protector|back.?counter/i],
  ['sub-socks-slippers', /slipper|flip.?flop|sock|sandal|khussa|pump|flat|sneaker|jogger|slide|loafer|mule|heel/i],
  ['sub-travel-accessories', /water bottle|tumbler|travel mug|lunch box|packing cube|travel bag|insulated/i],
  ['sub-eid-collection', /eid/i],
  ['sub-wedding-gifts', /wedding|bridesmaid|bridal/i],
  ['sub-winter-collection', /winter|fleece|wool|thermal|shawl/i],
  ['sub-summer-collection', /summer|uv.?protection|misting|sunglasses/i],
];

const MAIN_FALLBACKS = [
  ['cat-beauty-personal-care', /beauty|skin|face|cream|serum|wash|oil|gel|lip|makeup|mask|shaver|wax|foot/i],
  ['cat-jewelry-accessories', /jewel|necklace|ring|bangle|bracelet|earring|watch|chain|choker|pendant/i],
  ['cat-hair-care-styling', /hair|scrunchie|clip|satin|silk|comb|brush/i],
  ['cat-fashion-loungewear', /women|dress|suit|kurti|abaya|hoodie|shirt|night|pajama|fleece|maxi|dupatta/i],
  ['cat-footwear-accessories', /shoe|insole|slipper|sandal|khussa|heel|sock|pump|flat/i],
  ['cat-travel-organization', /organizer|organiser|storage|bag|bottle|tumbler|travel|pouch|box/i],
  ['cat-wellness-comfort', /wellness|comfort|sleep|candle|heating|warm|pillow|mist/i],
];

function esc(value) {
  return String(value ?? '').replace(/'/g, "''");
}

const mains = TAXONOMY.map((t, index) => ({
  id: t.id,
  name: t.name,
  slug: t.slug,
  parent: null,
  emoji: t.emoji,
  sort: (index + 1) * 10,
  featured: 1,
  short: t.short,
  description: t.description,
  bannerText: t.bannerText,
  metaTitle: t.metaTitle,
  metaDescription: t.metaDescription,
}));

const subs = TAXONOMY.flatMap((t) =>
  t.subs.map((s, index) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    parent: t.id,
    emoji: s.emoji,
    sort: (index + 1) * 10,
    featured: index === 0 ? 1 : 0,
    short: s.short,
    description: s.description,
    bannerText: t.bannerText,
    metaTitle: s.metaTitle,
    metaDescription: s.metaDescription,
  }))
);

const faqs = TAXONOMY.flatMap((t) => [
  ...t.faqs.map((f, i) => ({ categoryId: t.id, q: f.q, a: f.a, sort: i + 1 })),
  ...t.subs.flatMap((s) =>
    s.faqs.map((f, i) => ({ categoryId: s.id, q: f.q, a: f.a, sort: i + 1 }))
  ),
]);

const lines = [
  '-- Generated by scripts/build-category-system.mjs — do not edit by hand.',
  '-- Canonical 8-department taxonomy, 29 subcategories, unique SEO copy and genuine FAQs.',
  '',
  '-- Deactivate the legacy flat departments before inserting the new hierarchy.',
  "UPDATE categories SET is_active = 0, sort_order = 99 WHERE is_active = 1 AND parent_id IS NULL;",
  '',
  'INSERT OR IGNORE INTO categories (id, name, slug, parent_id, emoji, short_description, description, banner_text, meta_title, meta_description, is_featured, is_active, sort_order) VALUES',
];

const allCategories = [...mains, ...subs];
lines.push(
  allCategories
    .map(
      (c) =>
        `  ('${esc(c.id)}', '${esc(c.name)}', '${esc(c.slug)}', ${c.parent ? `'${esc(c.parent)}'` : 'NULL'}, '${esc(c.emoji)}', '${esc(c.short)}', '${esc(c.description)}', '${esc(c.bannerText)}', '${esc(c.metaTitle)}', '${esc(c.metaDescription)}', ${c.featured}, 1, ${c.sort})`
    )
    .join(',\n') + ';'
);

lines.push(
  '',
  '-- Keep legacy department URLs alive with permanent redirects to the new departments.',
  'INSERT OR REPLACE INTO url_redirects (from_path, to_path) VALUES'
);
lines.push(
  LEGACY_REDIRECTS.map(([from, to]) => `  ('/category/${from}', '/${to}')`).join(',\n') + ';'
);

lines.push(
  '',
  '-- Assign real products into the new hierarchy from their existing titles.',
  '-- Product names can contain apostrophes, so the mapping is applied with a JSON rule table below.'
);

// Emit a deterministic mapping statement for every active legacy product via SQL CASE
// built from Node's actual database contents (generated at build time, committed as static SQL).
const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(path.join(root, 'data', 'rubys.db'), { readOnly: true });
const products = db
  .prepare(
    `SELECT p.id, p.name, c.slug AS legacy_cat FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1 AND p.deleted_at IS NULL AND c.is_active = 1`
  )
  .all();
db.close();

const subIds = new Set(subs.map((s) => s.id));
const mainIds = new Set(mains.map((m) => m.id));
const assignments = [];
for (const product of products) {
  let target = null;
  for (const [id, pattern] of SUB_RULES) {
    if (pattern.test(product.name)) {
      target = id;
      break;
    }
  }
  if (!target) {
    for (const [id, pattern] of MAIN_FALLBACKS) {
      if (pattern.test(product.name)) {
        target = id;
        break;
      }
    }
  }
  if (!target || (!subIds.has(target) && !mainIds.has(target))) {
    const byLegacy = {
      'beauty-skincare': 'cat-beauty-personal-care',
      'clothing-fashion': 'cat-fashion-loungewear',
      'bags-accessories': 'cat-travel-organization',
      'jewellery-watches': 'cat-jewelry-accessories',
      'shoes-footwear': 'cat-footwear-accessories',
      undergarments: 'cat-fashion-loungewear',
    };
    target = byLegacy[product.legacy_cat] ?? 'cat-wellness-comfort';
  }
  assignments.push([product.id, target]);
}

for (let i = 0; i < assignments.length; i += 100) {
  const chunk = assignments.slice(i, i + 100);
  lines.push(
    '',
    `UPDATE products SET category_id = CASE id`,
    ...chunk.map(([id, target]) => `  WHEN '${esc(id)}' THEN '${esc(target)}'`),
    `END WHERE id IN (${chunk.map(([id]) => `'${esc(id)}'`).join(',')});`
  );
}

lines.push(
  '',
  '-- Unique, policy-safe FAQs per category and subcategory.',
  'INSERT OR IGNORE INTO category_faqs (id, category_id, question, answer, sort_order) VALUES'
);
lines.push(
  faqs
    .map(
      (f, i) =>
        `  ('faq-cat-${String(i + 1).padStart(3, '0')}', '${esc(f.categoryId)}', '${esc(f.q)}', '${esc(f.a)}', ${f.sort})`
    )
    .join(',\n') + ';'
);

lines.push('');

const out = path.join(root, 'database', 'category-system.sql');
fs.writeFileSync(out, lines.join('\n'), 'utf8');
console.log(
  `Generated ${path.relative(root, out)}: ${mains.length} main categories, ${subs.length} subcategories, ${faqs.length} FAQs, ${assignments.length} product assignments.`
);
