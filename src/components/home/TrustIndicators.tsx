import Link from 'next/link';
import {
  TruckIcon,
  ShieldCheckIcon,
  CreditCardIcon,
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';

export default function TrustIndicators() {
  const indicators = [
    {
      icon: TruckIcon,
      title: 'Nationwide Delivery',
      description: 'Dispatched from Peshawar. Delivery time depends on your city.',
      href: '/shipping-policy',
    },
    {
      icon: CreditCardIcon,
      title: 'Cash on Delivery',
      description: 'Available across Pakistan, with a Rs. 100 COD fee shown at checkout.',
      href: '/payment-methods',
    },
    {
      icon: ChatBubbleLeftRightIcon,
      title: 'Customer Support',
      description: 'Reach our team on WhatsApp or email during business hours.',
      href: '/contact-us',
    },
    {
      icon: ArrowPathIcon,
      title: 'Eligible Returns',
      description: 'Returns and exchanges follow our published policy.',
      href: '/return-policy',
    },
    {
      icon: ShieldCheckIcon,
      title: 'Secure Payment Options',
      description: 'COD always, plus bank transfer, JazzCash or Easypaisa when available.',
      href: '/payment-methods',
    },
  ];

  return (
    <section className="border-y border-line bg-white py-10 sm:py-12" aria-label="Why shop with Ruby's.pk">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="eyebrow">Why shop with Ruby&apos;s?</p>
          <h2 className="section-title mt-2">Clear promises, no surprises</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 lg:grid-cols-5">
          {indicators.map((indicator) => (
            <Link
              key={indicator.title}
              href={indicator.href}
              className="group flex flex-col items-center gap-3 text-center"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blush/70 text-ruby-700 transition group-hover:bg-ruby-600 group-hover:text-white">
                <indicator.icon className="h-5 w-5 stroke-[1.5]" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink group-hover:text-ruby-700">
                  {indicator.title}
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted">{indicator.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
