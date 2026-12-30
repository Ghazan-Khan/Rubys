import { SITE } from '@/lib/constants';
import { effectivePrice } from '@/lib/format';
import { getProducts } from '@/lib/products';

export const dynamic = 'force-dynamic';

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanText(value: string | null | undefined, max = 5000): string {
  return (value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * Google Merchant Center product feed (RSS 2.0 with the g: namespace).
 * Uses the same live prices, stock and images as the product pages.
 * Submit this URL in Merchant Center: <site>/merchant-feed.xml
 */
export async function GET() {
  const base = SITE.url.replace(/\/$/, '');
  const all = [];
  for (let offset = 0; offset < 600; offset += 60) {
    const page = getProducts({ limit: 60, offset, sort: 'featured' });
    all.push(...page);
    if (page.length < 60) break;
  }

  const items = all
    .filter((product) => product.imageUrl && /^https?:\/\//i.test(product.imageUrl))
    .map((product) => {
      const price = effectivePrice(product.price, product.salePrice);
      const link = `${base}/product/${product.slug}`;
      const description = cleanText(
        product.metaDescription || product.shortDescription || product.description || product.name
      );
      const title = cleanText(product.name, 150);
      return `    <item>
      <g:id>${xmlEscape(product.sku)}</g:id>
      <title>${xmlEscape(title)}</title>
      <description>${xmlEscape(description)}</description>
      <link>${xmlEscape(link)}</link>
      <g:link>${xmlEscape(link)}</g:link>
      <g:image_link>${xmlEscape(product.imageUrl as string)}</g:image_link>
      <g:price>${price.toFixed(2)} PKR</g:price>${
        product.salePrice && product.salePrice < product.price
          ? `\n      <g:sale_price>${price.toFixed(2)} PKR</g:sale_price>`
          : ''
      }
      <g:availability>${product.stockQuantity > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:condition>new</g:condition>
      <g:brand>${xmlEscape(product.brand || "Ruby's Select")}</g:brand>
      <g:identifier_exists>yes</g:identifier_exists>${
        product.categoryName ? `\n      <g:product_type>${xmlEscape(product.categoryName)}</g:product_type>` : ''
      }
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${xmlEscape(SITE.name)} — Product Feed</title>
    <link>${xmlEscape(base)}</link>
    <description>${xmlEscape("Women's beauty, jewellery, fashion and home essentials from Ruby's.pk, Pakistan.")}</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=1800',
    },
  });
}
