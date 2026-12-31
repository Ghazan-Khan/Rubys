import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: "Rubys.pk — Women's Fashion & Lifestyle Store",
    short_name: 'Rubys.pk',
    description:
      "Rubys.pk — Pakistan's online store for women's fashion, beauty, bags, jewellery, footwear and personal care. Cash on Delivery where available.",
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    lang: 'en-PK',
    dir: 'ltr',
    background_color: '#FFFFFF',
    theme_color: '#E50914',
    categories: ['shopping', 'lifestyle', 'fashion'],
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
