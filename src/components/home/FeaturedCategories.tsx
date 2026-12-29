import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import type { Category } from '@/types';

const GRADIENTS: Record<string, string> = {
  'cat-beauty-personal-care': 'from-[#F8EDEB] to-[#E8CFCB]/60',
  'cat-wellness-comfort': 'from-[#FAF5EF] to-[#E8CFCB]/40',
  'cat-jewelry-accessories': 'from-[#FBF6E9] to-[#C6A15B]/20',
  'cat-hair-care-styling': 'from-[#F7EFF3] to-[#E8CFCB]/50',
  'cat-fashion-loungewear': 'from-[#F6ECE9] to-[#B76E79]/20',
  'cat-footwear-accessories': 'from-[#F3EFEA] to-[#C6A15B]/20',
  'cat-travel-organization': 'from-[#F5F1EC] to-[#E8CFCB]/40',
  'cat-seasonal-gifts': 'from-[#FAECEB] to-[#C6A15B]/20',
};

export default function FeaturedCategories({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-rose">Curated For Her</p>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink sm:text-3xl">
              Shop by category
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Eight thoughtfully curated departments for everyday beauty, comfort, style and celebration.
            </p>
          </div>
          <Link href="/shop" className="btn-secondary text-sm">
            View everything
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.path ?? `/${category.slug}`}
              className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 ring-1 ring-black/[0.03] transition duration-300 hover:-translate-y-1 hover:shadow-lg ${GRADIENTS[category.id] || 'from-ivory to-blush/40'}`}
            >
              <div className="flex items-start justify-between">
                <span className="text-3xl transition-transform duration-300 group-hover:scale-110">
                  {category.emoji ?? '✦'}
                </span>
                <ArrowUpRightIcon className="h-4 w-4 text-muted transition group-hover:text-rose" />
              </div>
              <h3 className="font-editorial mt-5 text-base font-semibold leading-snug text-ink group-hover:text-rose">
                {category.name}
              </h3>
              <p className="mt-1 text-[11px] font-medium text-muted">
                {category.productCount ?? 0} products
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
