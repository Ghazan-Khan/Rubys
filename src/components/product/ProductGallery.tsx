'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import ProductArtwork from '@/components/product/ProductArtwork';
import { cn } from '@/lib/format';

export interface GalleryImage {
  url: string;
  alt: string | null;
}

interface ProductGalleryProps {
  images: GalleryImage[];
  name: string;
  emoji?: string | null;
  categoryName?: string | null;
  badge?: string | null;
  percent?: number | null;
  wishlistSlot?: React.ReactNode;
}

export default function ProductGallery({
  images,
  name,
  emoji,
  categoryName,
  badge,
  percent,
  wishlistSlot,
}: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const frameRef = useRef<HTMLDivElement>(null);

  const usable = images.filter((image) => !failed[image.url]);

  useEffect(() => {
    setActive(0);
    setZoomed(false);
    setFailed({});
  }, [name]);

  useEffect(() => {
    setZoomed(false);
  }, [active]);

  // Keyboard navigation for the gallery.
  useEffect(() => {
    if (usable.length < 2) return;
    function onKeyDown(event: KeyboardEvent) {
      if (!frameRef.current) return;
      const rect = frameRef.current.getBoundingClientRect();
      const visible = rect.top < window.innerHeight && rect.bottom > 0;
      if (!visible) return;
      if (event.key === 'ArrowRight') setActive((index) => (index + 1) % usable.length);
      if (event.key === 'ArrowLeft') setActive((index) => (index - 1 + usable.length) % usable.length);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [usable.length]);

  const current = usable[Math.min(active, Math.max(usable.length - 1, 0))];

  function handlePointerMove(event: React.MouseEvent<HTMLDivElement>) {
    if (!zoomed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setOrigin({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  }

  function markFailed(url: string) {
    setFailed((currentFailed) => ({ ...currentFailed, [url]: true }));
  }

  return (
    <div>
      <div
        ref={frameRef}
        className="relative overflow-hidden rounded-3xl border border-line bg-white shadow-soft"
      >
        {current ? (
          <>
            <div
              className={cn(
                'relative aspect-square w-full overflow-hidden bg-[#FFF9F5]',
                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
              )}
              onClick={() => setZoomed((value) => !value)}
              onMouseMove={handlePointerMove}
              onMouseLeave={() => setZoomed(false)}
              role="button"
              tabIndex={0}
              aria-label={zoomed ? 'Zoom out of product image' : 'Zoom in on product image'}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setZoomed((value) => !value);
                }
              }}
            >
              <Image
                key={current.url}
                src={current.url}
                alt={current.alt || name}
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                onError={() => markFailed(current.url)}
                style={{
                  transformOrigin: `${origin.x}% ${origin.y}%`,
                }}
                className={cn(
                  'object-cover transition-transform duration-200 ease-out',
                  zoomed ? 'scale-[2.1]' : 'scale-100'
                )}
              />
            </div>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomed((value) => !value);
              }}
              className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-sm ring-1 ring-line backdrop-blur transition hover:bg-white"
              aria-pressed={zoomed}
            >
              {zoomed ? 'Zoom out' : 'Zoom in'}
            </button>
          </>
        ) : (
          <ProductArtwork
            emoji={emoji}
            name={name}
            categoryName={categoryName}
            imageUrl={null}
            className="aspect-square w-full"
            emojiClassName="text-[9rem] sm:text-[12rem]"
          />
        )}

        <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
          {badge && (
            <span className="rounded-full bg-ruby-600 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {badge}
            </span>
          )}
          {percent != null && (
            <span className="w-fit rounded-full bg-charcoal-900 px-3 py-1.5 text-[10px] font-bold text-white">
              Save {percent}%
            </span>
          )}
        </div>
        {wishlistSlot && <div className="absolute right-4 top-4">{wishlistSlot}</div>}
      </div>

      {usable.length > 1 && (
        <div
          className="hide-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Product images"
        >
          {usable.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              aria-pressed={index === active}
              aria-label={`Show image ${index + 1} of ${usable.length}`}
              onClick={() => setActive(index)}
              className={cn(
                'relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#FFF9F5] transition sm:h-20 sm:w-20',
                index === active
                  ? 'border-rose ring-2 ring-blush'
                  : 'border-line hover:border-ruby-300'
              )}
            >
              <Image
                src={image.url}
                alt={image.alt || `${name} image ${index + 1}`}
                fill
                sizes="80px"
                className="object-cover"
                onError={() => markFailed(image.url)}
              />
            </button>
          ))}
        </div>
      )}

      {usable.length > 1 && (
        <p className="mt-2 text-[11px] text-muted" aria-live="polite">
          {active + 1} / {usable.length} images · Tap the image to zoom
        </p>
      )}
    </div>
  );
}
