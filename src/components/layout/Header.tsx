'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ShoppingCartIcon,
  HeartIcon,
  UserIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import SearchAutocomplete from '@/components/layout/SearchAutocomplete';
import InstallAppButton from '@/components/pwa/InstallAppButton';
import type { Category, User } from '@/types';
import { cn } from '@/lib/format';

interface HeaderProps {
  categories: Category[];
  user: User | null;
}

function hrefFor(category: Category): string {
  return category.path ?? `/${category.slug}`;
}

export default function Header({ categories, user }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const { itemCount, ready: cartReady } = useCart();
  const { count: wishlistCount, ready: wishlistReady } = useWishlist();
  const pathname = usePathname();

  useEffect(() => {
    setOpenMenu(null);
    setIsMenuOpen(false);
    setExpandedMobile(null);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setIsMenuOpen(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // The admin dashboard has its own shell and must not inherit storefront chrome.
  if (pathname.startsWith('/admin')) return null;

  const activeDepartment = openMenu ? categories.find((c) => c.id === openMenu) : undefined;

  function scheduleClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 120);
  }

  function cancelClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
      <div className="border-b border-line/60 bg-blush/50">
        <p className="mx-auto max-w-7xl truncate px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-ink/75 sm:py-2 sm:text-xs">
Cash on Delivery where available · Nationwide delivery across Pakistan · Easy returns on eligible products
        </p>
      </div>

      <div className="bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3 sm:h-[76px] sm:gap-6">
            <Link
              href="/"
              className="flex shrink-0 items-center px-0.5 transition-opacity hover:opacity-85"
              aria-label="Rubys.pk home"
            >
              <Image
                src="/images/logo.webp"
                alt="Rubys.pk Official Logo"
                width={1648}
                height={872}
                priority
                className="h-10 w-auto object-contain sm:h-14"
              />
            </Link>

            <div className="hidden flex-1 justify-center md:flex">
              <SearchAutocomplete
                id="site-search"
                placeholder="Search beauty, jewellery, satin, shapewear…"
              />
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1.5">
              <InstallAppButton />
              <Link
                href={user ? '/account' : '/account/login'}
                className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-ink/80 transition hover:bg-ivory hover:text-ruby-700 sm:flex"
              >
                <UserIcon className="h-5 w-5 stroke-[1.5]" />
                <span className="text-xs font-medium">{user ? user.firstName : 'Account'}</span>
              </Link>

              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="relative rounded-full p-2.5 text-ink/80 transition hover:bg-ivory hover:text-ruby-700"
              >
                <HeartIcon className="h-5 w-5 stroke-[1.5]" />
                {wishlistReady && wishlistCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ruby-600 px-1 text-[10px] font-bold text-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                aria-label="Shopping cart"
                className="relative flex items-center gap-1.5 rounded-full p-2.5 text-ink/80 transition hover:bg-ivory hover:text-ruby-700"
              >
                <ShoppingCartIcon className="h-5 w-5 stroke-[1.5]" />
                <span className="hidden text-xs font-medium sm:block">Cart</span>
                {cartReady && itemCount > 0 && (
                  <span className="absolute right-0 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ruby-600 px-1 text-[10px] font-bold text-white">
                    {itemCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                className="rounded-full p-2.5 text-ink md:hidden"
                onClick={() => setIsMenuOpen((open) => !open)}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {isMenuOpen ? <XMarkIcon className="h-6 w-6 stroke-[1.5]" /> : <Bars3Icon className="h-6 w-6 stroke-[1.5]" />}
              </button>
            </div>
          </div>

          <div className="pb-3 md:hidden">
            <SearchAutocomplete id="mobile-search" placeholder="Search products…" mobile />
          </div>
        </div>
      </div>

      {/* Desktop navigation with hover / keyboard / touch mega menu */}
      <div
        className="relative hidden border-t border-line/60 bg-white md:block"
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="hide-scrollbar flex h-11 items-center justify-start gap-4 overflow-x-auto whitespace-nowrap lg:gap-5">
            <Link
              href="/"
              onMouseEnter={() => setOpenMenu(null)}
              className={cn(
                'shrink-0 border-b-2 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition',
                pathname === '/' ? 'border-ruby-500 text-ruby-700' : 'border-transparent text-ink/80 hover:border-ruby-300 hover:text-ruby-700'
              )}
            >
              Home
            </Link>
            {categories.map((category) => {
              const isOpen = openMenu === category.id;
              const isCurrent = pathname.startsWith(hrefFor(category));
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  aria-controls={`mega-${category.id}`}
                  onMouseEnter={() => {
                    cancelClose();
                    setOpenMenu(category.id);
                  }}
                  onFocus={() => setOpenMenu(category.id)}
                  onClick={() => setOpenMenu(isOpen ? null : category.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 border-b-2 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ruby-500/40',
                    isOpen || isCurrent
                      ? 'border-ruby-500 text-ruby-700'
                      : 'border-transparent text-ink/80 hover:border-ruby-300 hover:text-ruby-700'
                  )}
                >
                  {category.name}
                  <ChevronDownIcon
                    className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')}
                  />
                </button>
              );
            })}
            <Link
              href="/shop"
              className={cn(
                'shrink-0 border-b-2 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition',
                pathname === '/shop' ? 'border-ruby-500 text-ruby-700' : 'border-transparent text-ink/80 hover:border-ruby-300 hover:text-ruby-700'
              )}
              onMouseEnter={() => setOpenMenu(null)}
            >
              Shop all
            </Link>
            <Link
              href="/sale"
              onMouseEnter={() => setOpenMenu(null)}
              className={cn(
                'shrink-0 border-b-2 py-3 text-[12px] font-bold uppercase tracking-[0.12em] transition',
                pathname === '/sale' ? 'border-ruby-500 text-ruby-700' : 'border-transparent text-ruby-700 hover:border-ruby-300'
              )}
            >
              Sale
            </Link>
            <Link
              href="/contact-us"
              onMouseEnter={() => setOpenMenu(null)}
              className={cn(
                'shrink-0 border-b-2 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition',
                pathname === '/contact-us' ? 'border-ruby-500 text-ruby-700' : 'border-transparent text-ink/80 hover:border-ruby-300 hover:text-ruby-700'
              )}
            >
              Contact Us
            </Link>
          </div>
        </nav>

        {activeDepartment && (
          <div
            id={`mega-${activeDepartment.id}`}
            role="region"
            aria-label={`${activeDepartment.name} menu`}
            className="absolute left-0 right-0 top-full z-50 border-b border-line bg-white shadow-lift"
            onMouseEnter={cancelClose}
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-7 lg:grid-cols-[260px_1fr] lg:px-8">
              <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-ivory to-blush/70 p-6">
                <div>
                  <span className="text-4xl" aria-hidden="true">
                    {activeDepartment.emoji ?? '✦'}
                  </span>
                  <h2 className="mt-3 font-editorial text-2xl font-semibold leading-tight text-ink">
                    {activeDepartment.name}
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    {activeDepartment.shortDescription || activeDepartment.description}
                  </p>
                </div>
                <Link
                  href={hrefFor(activeDepartment)}
                  onClick={() => setOpenMenu(null)}
                  className="mt-5 inline-flex w-fit items-center gap-1 text-xs font-bold uppercase tracking-wider text-ruby-700 hover:underline"
                >
                  Shop all {activeDepartment.name} →
                </Link>
              </div>

              <div>
                <p className="eyebrow mb-4">Collections</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {(activeDepartment.children ?? []).map((sub) => (
                    <Link
                      key={sub.id}
                      href={hrefFor(sub)}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-start gap-3 rounded-2xl border border-transparent p-3 transition hover:border-line hover:bg-ivory"
                    >
                      <span className="text-xl" aria-hidden="true">{sub.emoji ?? '✦'}</span>
                      <span>
                        <span className="block text-sm font-semibold text-ink group-hover:text-ruby-700">
                          {sub.name}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-4 text-muted">
                          {sub.shortDescription}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-line pt-4 text-xs font-medium text-muted">
                  <Link href="/shop" onClick={() => setOpenMenu(null)} className="hover:text-ruby-700">
                    All products
                  </Link>
                  <Link href="/wishlist" onClick={() => setOpenMenu(null)} className="hover:text-ruby-700">
                    Wishlist
                  </Link>
                  <Link href="/track-order" onClick={() => setOpenMenu(null)} className="hover:text-ruby-700">
                    Track your order
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile menu with expandable accordion categories */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[78vh] overflow-y-auto border-b border-line bg-white shadow-lift md:hidden"
        >
          <div className="space-y-1 px-4 py-3">
            <Link
              href="/"
              onClick={() => setIsMenuOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-ivory hover:text-ruby-700"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setIsMenuOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-ivory hover:text-ruby-700"
            >
              Shop all
            </Link>
            <Link
              href="/sale"
              onClick={() => setIsMenuOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-bold text-ruby-700 hover:bg-ivory"
            >
              Sale
            </Link>

            <p className="eyebrow px-3 pb-1 pt-4">Shop by category</p>
            {categories.map((category) => {
              const expanded = expandedMobile === category.id;
              const subs = category.children ?? [];
              return (
                <div key={category.id} className="rounded-xl border border-line/70 bg-ivory/60">
                  <div className="flex items-center justify-between">
                    <Link
                      href={hrefFor(category)}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex-1 px-3 py-2.5 text-sm font-semibold text-ink hover:text-ruby-700"
                    >
                      <span className="mr-2" aria-hidden="true">{category.emoji}</span>
                      {category.name}
                    </Link>
                    {subs.length > 0 && (
                      <button
                        type="button"
                        aria-label={expanded ? `Collapse ${category.name}` : `Expand ${category.name}`}
                        aria-expanded={expanded}
                        onClick={() => setExpandedMobile(expanded ? null : category.id)}
                        className="px-3 py-2.5 text-ruby-700"
                      >
                        <ChevronDownIcon
                          className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')}
                        />
                      </button>
                    )}
                  </div>
                  {expanded && subs.length > 0 && (
                    <div className="border-t border-line bg-white px-2 py-1.5">
                      {subs.map((sub) => (
                        <Link
                          key={sub.id}
                          href={hrefFor(sub)}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-ink hover:bg-ivory hover:text-ruby-700"
                        >
                          <span>{sub.name}</span>
                          <span className="text-muted">{sub.productCount ?? 0}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="border-t border-line pt-2">
              {[
                { label: user ? `My account (${user.firstName})` : 'Sign in / Create account', href: user ? '/account' : '/account/login' },
                { label: 'Wishlist', href: '/wishlist' },
                { label: 'Track order', href: '/track-order' },
                { label: 'Buying guides', href: '/blog' },
                { label: 'Contact Us', href: '/contact-us' },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-ivory hover:text-ruby-700"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
