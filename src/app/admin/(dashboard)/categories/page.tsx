import type { Metadata } from 'next';
import CategoriesManager from '@/components/admin/CategoriesManager';

export const metadata: Metadata = { title: 'Categories' };

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Catalog</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Categories</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Edit names, URLs, descriptions, metadata and display order. Renamed URLs redirect automatically.
        </p>
      </div>
      <CategoriesManager />
    </div>
  );
}
