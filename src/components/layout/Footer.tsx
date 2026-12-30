'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { EnvelopeIcon, MapPinIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { SITE, WHATSAPP_URL } from '@/lib/constants';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon';
import TrackedWhatsAppLink from '@/components/analytics/TrackedWhatsAppLink';
import type { Category } from '@/types';

interface FooterProps {
  categories?: Category[];
  paymentLabels?: string[];
}

export default function Footer({ categories = [], paymentLabels = [] }: FooterProps) {
  const pathname = usePathname();

  // The admin dashboard has its own shell and must not inherit storefront chrome.
  if (pathname.startsWith('/admin')) return null;

  const shopLinks = categories.length
    ? categories.map((category) => ({
        label: category.name,
        href: category.path ?? `/${category.slug}`,
      }))
    : [
        { label: 'Beauty & Personal Care', href: '/beauty-personal-care' },
        { label: 'Wellness & Comfort', href: '/wellness-comfort' },
        { label: 'Jewellery & Accessories', href: '/jewellery-accessories' },
        { label: 'Hair Care & Styling', href: '/hair-care-styling' },
        { label: 'Fashion & Lifestyle', href: '/fashion-lifestyle' },
        { label: 'Home & Everyday Essentials', href: '/home-essentials' },
        { label: 'Gifts', href: '/gifts' },
        { label: 'Sale', href: '/sale' },
      ];

  const helpLinks = [
    { label: 'Track your order', href: '/track-order' },
    { label: 'Shipping & delivery', href: '/shipping-policy' },
    { label: 'Returns & exchanges', href: '/return-policy' },
    { label: 'Refund policy', href: '/refund-policy' },
    { label: 'Payment methods', href: '/payment-methods' },
    { label: 'FAQs', href: '/faq' },
  ];

  const companyLinks = [
    { label: 'About us', href: '/about-us' },
    { label: 'Contact us', href: '/contact-us' },
    { label: 'Buying guides', href: '/blog' },
    { label: 'My account', href: '/account' },
    { label: 'Wishlist', href: '/wishlist' },
  ];

  const legalLinks = [
    { label: 'Privacy policy', href: '/privacy-policy' },
    { label: 'Terms & conditions', href: '/terms-conditions' },
    { label: 'Cookie policy', href: '/cookie-policy' },
  ];

  return (
    <footer className="bg-[#292526] text-ivory/80">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center transition-opacity hover:opacity-90" aria-label="Ruby's.pk home">
              <Image
                src="/images/logo-dark.webp"
                alt="Ruby's.pk — Women's Fashion & Boutique"
                width={160}
                height={82}
                className="h-11 w-auto object-contain"
              />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory/70">
              A women&apos;s lifestyle boutique from Peshawar. We curate beauty, comfort, jewellery and fashion essentials for everyday life, and deliver them across Pakistan.
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <a
                href={`tel:${SITE.phone.replace(/\s/g, '')}`}
                className="flex items-center gap-2.5 text-ivory/75 transition hover:text-white"
              >
                <PhoneIcon className="h-4 w-4 text-rose-light" />
                {SITE.phone}
              </a>
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 text-ivory/75 transition hover:text-white">
                <EnvelopeIcon className="h-4 w-4 text-rose-light" />
                {SITE.email}
              </a>
              <p className="flex items-start gap-2.5 text-ivory/75">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-light" />
                {SITE.address}
              </p>
              <TrackedWhatsAppLink
                href={WHATSAPP_URL}
                placement="footer"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Chat on WhatsApp
              </TrackedWhatsAppLink>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-light">Shop</h2>
            <ul className="mt-5 space-y-2.5">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-ivory/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-light">Help</h2>
            <ul className="mt-5 space-y-2.5">
              {helpLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-ivory/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-light">Company</h2>
            <ul className="mt-5 space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-ivory/70 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            {paymentLabels.length > 0 && (
              <>
                <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-gold-light">We accept</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {paymentLabels.map((method) => (
                    <span
                      key={method}
                      className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-ivory/80"
                    >
                      {method}
                    </span>
                  ))}
                </div>
              </>
            )}
            <p className="mt-4 text-xs leading-relaxed text-ivory/55">
              Orders are dispatched from Peshawar within 1 business day. Delivery times vary by city.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-7 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-ivory/55">
            © {new Date().getFullYear()} Ruby&apos;s.pk. All rights reserved.
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-xs text-ivory/55 transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ivory/55">Proudly serving Pakistan · Peshawar, KPK</p>
        </div>
      </div>
    </footer>
  );
}
