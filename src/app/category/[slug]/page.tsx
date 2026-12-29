import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCategoryTree, getRedirectDestination } from '@/lib/catalog';
import { firstParam } from '@/lib/catalog-params';

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: 'Category redirect', robots: { index: false, follow: true } };
}

/** Legacy /category/<slug> links permanently redirect to canonical /<main>/<sub> URLs. */
export default async function LegacyCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const fromPath = `/category/${slug}`;
  const tree = getCategoryTree();

  let destination = getRedirectDestination(fromPath);
  if (!destination) {
    const category = tree.bySlug.get(slug);
    if (category) destination = tree.paths.get(category.id) ?? null;
  }
  if (!destination) notFound();

  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    const first = firstParam(value);
    if (first) query.set(key, first);
  }
  const qs = query.toString();
  permanentRedirect(qs ? `${destination}?${qs}` : destination);
}
