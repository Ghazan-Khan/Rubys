'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/format';

interface Suggestion {
  name: string;
  href: string;
  category: string | null;
  price: number;
  salePrice: number | null;
  imageUrl: string | null;
  emoji: string | null;
}

interface CategorySuggestion {
  name: string;
  href: string;
  emoji: string | null;
}

interface SearchAutocompleteProps {
  id: string;
  placeholder: string;
  mobile?: boolean;
}

export default function SearchAutocomplete({ id, placeholder, mobile = false }: SearchAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [categories, setCategories] = useState<CategorySuggestion[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setCategories([]);
      setTotal(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`, {
          cache: 'no-store',
        });
        const data = await response.json();
        if (cancelled) return;
        setSuggestions(data.suggestions ?? []);
        setCategories(data.categories ?? []);
        setPopular(data.popular ?? []);
        setTotal(typeof data.total === 'number' ? data.total : null);
        setActiveIndex(-1);
      } catch {
        if (!cancelled) {
          setSuggestions([]);
          setCategories([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const links = [
    ...categories.map((c) => c.href),
    ...suggestions.map((s) => s.href),
    `/shop?q=${encodeURIComponent(query.trim())}`,
  ];

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, links.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, -1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && links[activeIndex]) {
      event.preventDefault();
      window.location.href = links[activeIndex];
    }
  }

  return (
    <div ref={wrapperRef} className={cn('relative w-full', mobile ? '' : 'max-w-xl flex-1')}>
      <form action="/shop" role="search" onSubmit={() => setOpen(false)}>
        <label htmlFor={id} className="sr-only">
          Search products
        </label>
        <input
          id={id}
          name="q"
          type="search"
          autoComplete="off"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-full border border-line bg-ivory py-2.5 pl-4 pr-12 text-sm text-ink outline-none transition focus:border-rose focus:bg-white focus:ring-2 focus:ring-blush/60"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted transition hover:text-rose"
        >
          <MagnifyingGlassIcon className="h-5 w-5" />
        </button>
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[60] max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-white p-3 shadow-xl">
          {!query.trim() ? (
            popular.length > 0 ? (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                  Popular searches
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5 px-2 pb-2">
                  {popular.map((term) => (
                    <Link
                      key={term}
                      href={`/shop?q=${encodeURIComponent(term)}`}
                      onClick={() => setOpen(false)}
                      className="rounded-full border border-line bg-ivory px-3 py-1 text-xs text-ink hover:border-rose hover:text-rose"
                    >
                      {term}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <p className="px-3 py-4 text-xs text-muted">Search for beauty tools, jewellery, shapewear and more.</p>
            )
          ) : (
            <>
              {categories.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Collections</p>
                  {categories.map((category, index) => (
                    <Link
                      key={category.href}
                      href={category.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink hover:bg-ivory',
                        activeIndex === index && 'bg-ivory'
                      )}
                    >
                      <span aria-hidden="true">{category.emoji ?? '✦'}</span>
                      {category.name}
                    </Link>
                  ))}
                </div>
              )}

              {loading && <p className="px-3 py-3 text-xs text-muted">Searching…</p>}

              {!loading && suggestions.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Products</p>
                  {suggestions.map((item, index) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm text-ink hover:bg-ivory',
                        activeIndex === categories.length + index && 'bg-ivory'
                      )}
                    >
                      <span className="line-clamp-1">{item.name}</span>
                      <span className="shrink-0 text-xs font-semibold text-rose">
                        Rs. {(item.salePrice || item.price).toLocaleString('en-PK')}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {!loading && suggestions.length === 0 && categories.length === 0 && (
                <p className="px-3 py-4 text-xs text-muted">
                  No direct matches yet. Try a broader term or browse all collections.
                </p>
              )}

              <Link
                href={`/shop?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="mt-2 block rounded-lg border-t border-line px-3 py-2.5 text-center text-xs font-semibold text-rose hover:bg-ivory"
              >
                {total != null && total > 0
                  ? `View all ${total} matching products →`
                  : 'See all search results →'}
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
