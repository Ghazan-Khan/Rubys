import { NextResponse } from 'next/server';
import { expandSearchTerms, getCategoryTree, getPopularSearches, logSearch } from '@/lib/catalog';
import { countProducts, getProducts } from '@/lib/products';

export const runtime = 'nodejs';
const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') ?? '').trim().slice(0, 120);
  if (!q) {
    return NextResponse.json(
      { suggestions: [], categories: [], popular: getPopularSearches(6) },
      { headers: noStore }
    );
  }

  const terms = expandSearchTerms(q);
  const products = getProducts({ searchTerms: terms, limit: 6 });
  const tree = getCategoryTree();
  const queryLower = q.toLowerCase();

  const categories = [...tree.paths.entries()]
    .map(([id, path]) => ({ category: tree.byId.get(id)!, path }))
    .filter(({ category }) => category.name.toLowerCase().includes(queryLower))
    .slice(0, 4)
    .map(({ category, path }) => ({ name: category.name, href: path, emoji: category.emoji }));

  const total = countProducts({ searchTerms: terms });
  if (searchParams.get('log') === '1') logSearch(q, total);

  return NextResponse.json(
    {
      suggestions: products.map((p) => ({
        name: p.name,
        href: `/product/${p.slug}`,
        category: p.categoryName,
        price: p.price,
        salePrice: p.salePrice,
        imageUrl: p.imageUrl,
        emoji: p.emoji,
      })),
      categories,
      total,
      searchHref: `/shop?q=${encodeURIComponent(q)}`,
    },
    { headers: noStore }
  );
}
