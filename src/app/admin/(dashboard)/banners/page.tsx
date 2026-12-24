import type { Metadata } from 'next';
import BannersManager from '@/components/admin/BannersManager';

export const metadata: Metadata = { title: 'Homepage Banners' };

export default function AdminBannersPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Homepage content</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Homepage Banners</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Manage the slim top banner and the independent second banner. Upload images through the media library.
        </p>
      </div>
      <BannersManager />
    </div>
  );
}
