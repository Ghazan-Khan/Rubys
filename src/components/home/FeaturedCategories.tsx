import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import type { Category } from '@/types';

const GRADIENTS: Record<string, string> = {
  'cat-beauty-personal-care': 'from-[#FBEFF0] to-[#F4E4E5]',
  'cat-wellness-comfort': 'from-[#FFF9F5] to-[#F4E4E5]',
  'cat-jewelry-accessories': 'from-[#FBF4E8] to-[#F1E5CE]',
  'cat-hair-care-styling': 'from-[#FBF0F2] to-[#F4E4E5]',
  'cat-fashion-loungewear': 'from-[#FBF1EE] to-[#F2DDE0]',
  'cat-footwear-accessories': 'from-[#F7F1EA] to-[#EFE3D3]',
  'cat-travel-organization': 'from-[#FAF5F0] to-[#F4E4E5]',
  'cat-seasonal-gifts': 'from-[#FBF0EF] to-[#F1E3C9]',
};

export default function FeaturedCategories({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section id="collections" className="scroll-mt-32 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Curated for her</p>
            <h2 className="section-title mt-2">Shop by category</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Eight departments for everyday beauty, comfort, style and celebration.
            </p>
          </div>
          <Link href="/shop" className="btn-secondary hidden sm:inline-flex">
            View everything
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.path ?? `/${category.slug}`}
              className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br p-5 ring-1 ring-ink/[0.04] transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-6 ${GRADIENTS[category.id] || 'from-ivory to-blush/70'}`}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 text-2xl shadow-sm transition-transform duration-300 group-hover:scale-105" aria-hidden="true">
                  {category.emoji ?? '✦'}
                </span>
                <ArrowUpRightIcon className="h-4 w-4 text-ink/35 transition group-hover:text-ruby-700" />
              </div>
              <h3 className="mt-7 font-editorial text-lg font-semibold leading-snug text-ink group-hover:text-ruby-700">
                {category.name}
              </h3>
              {category.shortDescription && (
                <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{category.shortDescription}</p>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ruby-700">
                Shop now
                <ArrowUpRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <Link href="/shop" className="btn-secondary w-full">
            View everything
          </Link>
        </div>
      </div>
    </section>
  );
}
