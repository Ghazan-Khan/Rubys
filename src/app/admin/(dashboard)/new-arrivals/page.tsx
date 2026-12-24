import type { Metadata } from 'next';
import HomeProductSelection from '@/components/admin/HomeProductSelection';

export const metadata: Metadata = { title: 'New Arrivals' };

export default function AdminNewArrivalsPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Homepage content</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">New Arrivals</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Set the section to manual and choose up to 12 products in the order customers should see them.
        </p>
      </div>
      <HomeProductSelection mode="new-arrivals" />
    </div>
  );
}
