import type { Metadata } from 'next';
import HomeProductSelection from '@/components/admin/HomeProductSelection';

export const metadata: Metadata = { title: 'Featured Products' };

export default function AdminFeaturedPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Homepage content</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Featured Products</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Choose up to 16 products and set the exact order shown on the homepage.
        </p>
      </div>
      <HomeProductSelection mode="featured" />
    </div>
  );
}
