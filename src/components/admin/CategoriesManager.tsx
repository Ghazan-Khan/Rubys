'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  banner_text: string | null;
  emoji: string | null;
  meta_title: string | null;
  meta_description: string | null;
  sort_order: number;
  is_active: number;
  product_count?: number;
}

export default function CategoriesManager() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/categories', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => active && setCategories(data.categories || []))
      .catch(() => active && setError('Could not load categories.'));
    return () => {
      active = false;
    };
  }, []);

  function update(id: string, patch: Partial<CategoryRow>) {
    setCategories((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  async function save(row: CategoryRow) {
    setBusyId(row.id);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          bannerText: row.banner_text,
          emoji: row.emoji,
          metaTitle: row.meta_title,
          metaDescription: row.meta_description,
          sortOrder: row.sort_order,
          isActive: Boolean(row.is_active),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save category.');
      setMessage(`${row.name} saved. Old URLs redirect to the new address automatically.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-4">
      {message && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p>}
      {error && <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}

      {categories.map((row) => (
        <section key={row.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-charcoal-900">{row.name}</h2>
              <p className="text-[11px] text-charcoal-500">
                /category/{row.slug} · {row.product_count ?? 0} products
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-charcoal-700">
              <input
                type="checkbox"
                checked={Boolean(row.is_active)}
                onChange={(e) => update(row.id, { is_active: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 accent-ruby-600"
              />
              Active
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="label-field">Name</span>
              <input className="input-field mt-1" value={row.name} maxLength={80}
                onChange={(e) => update(row.id, { name: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">URL slug</span>
              <input className="input-field mt-1" value={row.slug} maxLength={80}
                onChange={(e) => update(row.id, { slug: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Emoji</span>
              <input className="input-field mt-1" value={row.emoji || ''} maxLength={8}
                onChange={(e) => update(row.id, { emoji: e.target.value })} />
            </label>
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="label-field">Description</span>
              <textarea className="input-field mt-1 min-h-[60px]" value={row.description || ''}
                onChange={(e) => update(row.id, { description: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Banner text</span>
              <input className="input-field mt-1" value={row.banner_text || ''} maxLength={120}
                onChange={(e) => update(row.id, { banner_text: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Sort order</span>
              <input type="number" className="input-field mt-1" value={row.sort_order}
                onChange={(e) => update(row.id, { sort_order: Number(e.target.value) })} />
            </label>
            <label className="block">
              <span className="label-field">Meta title</span>
              <input className="input-field mt-1" value={row.meta_title || ''} maxLength={120}
                onChange={(e) => update(row.id, { meta_title: e.target.value })} />
            </label>
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="label-field">Meta description</span>
              <textarea className="input-field mt-1 min-h-[60px]" value={row.meta_description || ''}
                onChange={(e) => update(row.id, { meta_description: e.target.value })} />
            </label>
          </div>

          <button type="button" onClick={() => save(row)} disabled={busyId === row.id}
            className="btn-primary mt-4 disabled:opacity-60">
            {busyId === row.id ? 'Saving…' : 'Save category'}
          </button>
        </section>
      ))}
    </div>
  );
}
