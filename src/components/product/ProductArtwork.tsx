'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/format';

const PALETTES: Record<string, string> = {
  'Clothing & Fashion': 'from-[#F4E4E5] via-[#FFF9F5] to-[#EFD4D7]',
  'Beauty & Skincare': 'from-[#F7E9EA] via-[#FFF9F5] to-[#F4E4E5]',
  'Bags & Accessories': 'from-[#F3E8D6] via-[#FFF9F5] to-[#EFE0CC]',
  'Jewellery & Watches': 'from-[#F4EAD2] via-[#FFF9F5] to-[#EFE2C8]',
  'Shoes & Footwear': 'from-[#F1E9DF] via-[#FFF9F5] to-[#EADFD2]',
  'Undergarments': 'from-[#F4E4E5] via-[#FFF9F5] to-[#F1DDE0]',
  'Lifestyle & Personal Care': 'from-[#F3EBE2] via-[#FFF9F5] to-[#EFE0D5]',
  'Fashion & Clothing': 'from-[#F4E4E5] via-[#FFF9F5] to-[#EFD4D7]',
  'Beauty & Health': 'from-[#F7E9EA] via-[#FFF9F5] to-[#F4E4E5]',
  'Home & Living': 'from-[#F3E8D6] via-[#FFF9F5] to-[#EFE0CC]',
};

const ACCENTS: Record<string, string> = {
  'Clothing & Fashion': 'bg-[#C98591]/30',
  'Beauty & Skincare': 'bg-[#C98591]/25',
  'Bags & Accessories': 'bg-[#B99A62]/25',
  'Jewellery & Watches': 'bg-[#B99A62]/30',
  'Shoes & Footwear': 'bg-[#B99A62]/20',
  'Undergarments': 'bg-[#C98591]/25',
  'Lifestyle & Personal Care': 'bg-[#C98591]/25',
  'Fashion & Clothing': 'bg-[#C98591]/30',
  'Beauty & Health': 'bg-[#C98591]/25',
  'Home & Living': 'bg-[#B99A62]/25',
};

const NEW_DEPARTMENTS = [
  'Beauty & Personal Care',
  'Wellness & Comfort',
  'Jewelry & Accessories',
  'Hair Care & Styling',
  'Fashion & Loungewear',
  'Footwear Accessories',
  'Travel & Organization',
  'Seasonal & Gifts',
];

const DEFAULT_PALETTE = 'from-[#F4E4E5] via-[#FFF9F5] to-[#F1E3D3]';
const DEFAULT_ACCENT = 'bg-[#C98591]/25';

function paletteFor(categoryName?: string | null): string {
  if (!categoryName) return DEFAULT_PALETTE;
  if (NEW_DEPARTMENTS.includes(categoryName)) return DEFAULT_PALETTE;
  return PALETTES[categoryName] || DEFAULT_PALETTE;
}

function accentFor(categoryName?: string | null): string {
  if (!categoryName) return DEFAULT_ACCENT;
  if (NEW_DEPARTMENTS.includes(categoryName)) return DEFAULT_ACCENT;
  return ACCENTS[categoryName] || DEFAULT_ACCENT;
}

interface ProductArtworkProps {
  emoji?: string | null;
  name: string;
  categoryName?: string | null;
  imageUrl?: string | null;
  className?: string;
  emojiClassName?: string;
  compact?: boolean;
  priority?: boolean;
  sizes?: string;
}

export default function ProductArtwork({
  emoji,
  name,
  categoryName,
  imageUrl,
  className,
  emojiClassName,
  compact = false,
  priority = false,
  sizes,
}: ProductArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const palette = paletteFor(categoryName);
  const accent = accentFor(categoryName);
  const showImage = Boolean(imageUrl) && !imageFailed;

  return (
    <div
      {...(showImage ? {} : { role: 'img', 'aria-label': name })}
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-gradient-to-br',
        palette,
        className
      )}
    >
      {showImage ? (
        <Image
          src={imageUrl as string}
          alt={name}
          fill
          priority={priority}
          sizes={sizes ?? (compact ? '64px' : '(min-width: 1024px) 25vw, 50vw')}
          onError={() => setImageFailed(true)}
          className="object-cover"
        />
      ) : (
        <>
          <div className={cn('absolute -right-6 -top-8 h-28 w-28 rounded-full blur-2xl', accent)} />
          <div className={cn('absolute -bottom-10 -left-8 h-32 w-32 rounded-full blur-2xl', accent)} />
          <div className="absolute inset-4 rounded-[2rem] border border-white/70" />
          <div className="absolute left-5 top-5 h-2 w-2 rounded-full bg-white/90" />
          <div className="absolute bottom-7 right-7 h-3 w-3 rounded-full bg-white/80" />
          <span
            className={cn(
              'relative select-none drop-shadow-sm transition-transform duration-300 group-hover:scale-110',
              compact ? 'text-5xl' : 'text-7xl sm:text-8xl',
              emojiClassName
            )}
          >
            {emoji || '🛍️'}
          </span>
          {!compact && (
            <span className="absolute bottom-5 left-0 right-0 px-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/45">
              {categoryName || "Ruby's Select"}
            </span>
          )}
        </>
      )}
    </div>
  );
}
