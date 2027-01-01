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

/** Top announcement bar uses brand red (#E50914). */
const BRAND_RED = 'bg-[#E50914]';
/** Lowest header bar (category navigation) uses purple. */
const BRAND_PURPLE = 'bg-[#6D28D9]';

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
    <header className={cn('sticky top-0 z-50 text-white shadow-sm', BRAND_RED)}>
      {/* Upper announcement bar — brand red */}
      <div className={cn('border-b border-white/15', BRAND_RED)}>
        <p className="mx-auto max-w-7xl truncate px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-white sm:py-2 sm:text-xs">
          Cash on Delivery where available · Nationwide delivery across Pakistan · Easy returns on eligible products
        </p>
      </div>

      {/* Logo, search and actions — white middle bar */}
      <div className="bg-white text-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3 sm:h-[76px] sm:gap-6">
            <Link
              href="/"
              className="flex shrink-0 items-center rounded-xl bg-white px-2 py-1.5 transition-opacity hover:opacity-90"
              aria-label="Rubys.pk home"
            >
              <Image
                src="/images/logo.webp"
                alt="Rubys.pk Official Logo"
                width={1648}
                height={872}
                priority
                className="h-8 w-auto object-contain sm:h-10"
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
                className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-charcoal-800 transition hover:bg-ivory hover:text-ruby-700 sm:flex"
              >
                <UserIcon className="h-5 w-5 stroke-[1.5]" />
                <span className="text-xs font-medium">{user ? user.firstName : 'Account'}</span>
              </Link>

              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="relative rounded-full p-2.5 text-charcoal-800 transition hover:bg-ivory hover:text-ruby-700"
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
                className="relative flex items-center gap-1.5 rounded-full p-2.5 text-charcoal-800 transition hover:bg-ivory hover:text-ruby-700"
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
                className="rounded-full p-2.5 text-charcoal-800 transition hover:bg-ivory md:hidden"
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

      {/* Desktop navigation with hover / keyboard / touch mega menu — purple */}
      <div
        className={cn('relative hidden border-t border-white/20 md:block', BRAND_PURPLE)}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="hide-scrollbar flex h-11 items-center justify-start gap-2.5 overflow-x-auto whitespace-nowrap lg:gap-3">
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
                    'inline-flex shrink-0 items-center gap-1 border-b-2 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                    isOpen || isCurrent
                      ? 'border-white font-bold text-white'
                      : 'border-transparent text-white/90 hover:border-white/70 hover:text-white'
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
              href="/sale"
              onMouseEnter={() => setOpenMenu(null)}
              className={cn(
                'shrink-0 border-b-2 py-3 text-[11px] font-bold uppercase tracking-[0.05em] transition',
                pathname === '/sale' ? 'border-white text-white' : 'border-transparent text-white hover:border-white/70'
              )}
            >
              Sale
            </Link>
          </div>
        </nav>

        {activeDepartment && (
          <div
            id={`mega-${activeDepartment.id}`}
            role="region"
            aria-label={`${activeDepartment.name} menu`}
            className="absolute left-0 right-0 top-full z-50 border-b border-line bg-white text-ink shadow-lift"
            onMouseEnter={cancelClose}
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-7 lg:grid-cols-[260px_1fr] lg:px-8">
              <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-ivory to-blush/70 p-6">
                <div>
                  {activeDepartment.imageUrl ? (
                    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeDepartment.imageUrl}
                        alt={`${activeDepartment.name} collection at Ruby's.pk`}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="text-4xl" aria-hidden="true">
                      {activeDepartment.emoji ?? '✦'}
                    </span>
                  )}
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
                      {sub.imageUrl ? (
                        <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-blush/50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sub.imageUrl}
                            alt={`${sub.name} collection at Ruby's.pk`}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </span>
                      ) : (
                        <span className="text-xl" aria-hidden="true">{sub.emoji ?? '✦'}</span>
                      )}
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
                  <Link href="/contact-us" onClick={() => setOpenMenu(null)} className="hover:text-ruby-700">
                    Contact us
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
          className="max-h-[80vh] overflow-y-auto border-t border-white/20 bg-white text-ink shadow-lift md:hidden"
        >
          <div className="flex items-center justify-between bg-[#6D28D9] px-4 py-3 text-white">
            <span className="text-sm font-bold uppercase tracking-[0.14em]">Menu</span>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
              className="rounded-full p-1.5 text-white transition hover:bg-white/15"
            >
              <XMarkIcon className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </div>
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
                      className="flex flex-1 items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-ink hover:text-ruby-700"
                    >
                      {category.imageUrl ? (
                        <span className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-blush/50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={category.imageUrl}
                            alt=""
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </span>
                      ) : (
                        <span aria-hidden="true">{category.emoji ?? '✦'}</span>
                      )}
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
