import type { Metadata } from 'next';
import SettingsManager from '@/components/admin/SettingsManager';

export const metadata: Metadata = { title: 'Website Settings' };

export default function AdminSettingsPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Storefront control</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Website Settings</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Edit the homepage SEO title and description, plus the new arrivals section.
        </p>
      </div>
      <SettingsManager />
    </div>
  );
}
