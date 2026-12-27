'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Category } from '@/types';
import { cn } from '@/lib/format';

interface CategoryBarProps {
  categories: Category[];
}

export default function CategoryBar({ categories }: CategoryBarProps) {
  const pathname = usePathname();

  // The admin dashboard has its own shell and must not inherit storefront chrome.
  if (pathname.startsWith('/admin') || categories.length === 0) return null;

  return (
    <nav aria-label="Shop categories" className="border-b border-ruby-100 bg-ruby-50">
      <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
        <span className="sticky left-0 z-10 shrink-0 bg-ruby-50 pr-1 text-[10px] font-bold uppercase tracking-[0.18em] text-ruby-700">
          Categories
        </span>
        <div className="flex items-center gap-1.5">
          {categories.map((category) => {
            const href = `/category/${category.slug}`;
            const isActive = pathname === href;
            return (
              <Link
                key={category.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition',
                  isActive
                    ? 'bg-ruby-600 text-white shadow-sm'
                    : 'bg-white text-charcoal-700 ring-1 ring-ruby-100 hover:bg-ruby-100 hover:text-ruby-700'
                )}
              >
                {category.emoji && <span aria-hidden="true">{category.emoji}</span>}
                <span>{category.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
