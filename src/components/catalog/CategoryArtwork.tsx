'use client';

import { useState } from 'react';
import { cn } from '@/lib/format';

interface CategoryArtworkProps {
  image?: { url: string; alt: string };
  emoji?: string | null;
  name: string;
  className?: string;
}

export default function CategoryArtwork({ image, emoji, name, className }: CategoryArtworkProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(image?.url) && !failed;

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-ivory to-blush/50',
        className
      )}
      {...(showImage ? {} : { role: 'img', 'aria-label': name })}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image?.url}
          alt={image?.alt ?? name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <span className="text-5xl" aria-hidden="true">
          {emoji ?? '✦'}
        </span>
      )}
    </div>
  );
}
