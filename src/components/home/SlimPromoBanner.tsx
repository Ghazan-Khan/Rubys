import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import type { Banner } from '@/types';

interface SlimPromoBannerProps {
  banner: Banner | null;
  priority?: boolean;
  headingLevel?: 'h1' | 'h2';
}

export default function SlimPromoBanner({
  banner,
  priority = false,
  headingLevel = 'h2',
}: SlimPromoBannerProps) {
  const Heading = headingLevel;
  if (!banner) return null;

  const hasImage = Boolean(banner.imageUrl || banner.mobileImageUrl);

  const content = (
    <div
      className={`relative flex min-h-[116px] w-full items-center overflow-hidden rounded-3xl text-white shadow-soft sm:min-h-[136px] lg:min-h-[148px] ${
        hasImage ? 'bg-ink' : 'bg-gradient-to-r from-[#850008] via-[#B8000B] to-[#E50914]'
      }`}
    >
      {banner.imageUrl && (
        <Image
          src={banner.imageUrl}
          alt={banner.altText || "Ruby's.pk promotional banner"}
          fill
          priority={priority}
          sizes="100vw"
          className="hidden object-cover sm:block"
        />
      )}
      {banner.mobileImageUrl && (
        <Image
          src={banner.mobileImageUrl}
          alt={banner.altText || "Ruby's.pk promotional banner"}
          fill
          priority={priority}
          sizes="100vw"
          className="object-cover sm:hidden"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-6">
        <div className="max-w-2xl">
          <Heading className="font-editorial text-xl font-semibold leading-tight tracking-tight sm:text-2xl lg:text-3xl">
            {banner.title || "Ruby's.pk — fashion, beauty & jewellery"}
          </Heading>
          {banner.subtitle && (
            <p className="mt-1 text-xs text-white/85 sm:text-sm">{banner.subtitle}</p>
          )}
        </div>
        {banner.ctaLabel && (
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-white px-4 py-2 text-xs font-bold text-ink shadow-sm sm:self-auto">
            {banner.ctaLabel}
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </div>
  );

  return (
    <section className="px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {banner.destinationUrl ? (
          <Link
            href={banner.destinationUrl}
            className="block rounded-3xl transition hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-ruby-500 focus-visible:ring-offset-2"
          >
            {content}
          </Link>
        ) : (
          content
        )}
      </div>
    </section>
  );
}
