'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics';

interface TrackedWhatsAppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  /** Where the link appears, for example "floating_button" or "product_page". */
  placement: string;
  children: ReactNode;
}

/** WhatsApp link that records a whatsapp_click event after analytics consent. */
export default function TrackedWhatsAppLink({
  href,
  placement,
  children,
  onClick,
  ...rest
}: TrackedWhatsAppLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        trackEvent('whatsapp_click', { placement });
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
