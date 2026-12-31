'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/format';

// One consistent red-and-white placeholder palette for every department.
const DEFAULT_PALETTE = 'from-[#FFF1F1] via-white to-[#FFE3E3]';
const DEFAULT_ACCENT = 'bg-[#E50914]/10';

function paletteFor(_categoryName?: string | null): string {
  return DEFAULT_PALETTE;
}

function accentFor(_categoryName?: string | null): string {
  return DEFAULT_ACCENT;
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
