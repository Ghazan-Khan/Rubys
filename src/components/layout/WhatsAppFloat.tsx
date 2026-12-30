'use client';

import { usePathname } from 'next/navigation';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon';
import TrackedWhatsAppLink from '@/components/analytics/TrackedWhatsAppLink';
import { SITE, WHATSAPP_URL } from '@/lib/constants';

/** Sticky WhatsApp chat button for the storefront (hidden inside the admin area). */
export default function WhatsAppFloat() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) return null;

  return (
    <aside aria-label="Quick help" className="fixed bottom-5 right-5 z-40">
      <TrackedWhatsAppLink
        href={WHATSAPP_URL}
        placement="floating_button"
        aria-label={`Chat with us on WhatsApp at ${SITE.whatsapp}`}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 hover:bg-[#1eb958] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366] sm:h-14 sm:w-14"
      >
        <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
      </TrackedWhatsAppLink>
    </aside>
  );
}
