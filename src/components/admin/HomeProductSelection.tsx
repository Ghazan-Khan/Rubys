'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AdminProduct, HomeContentSettings } from '@/types';

interface HomeProductSelectionProps {
  mode: 'featured' | 'new-arrivals';
}

export default function HomeProductSelection({ mode }: HomeProductSelectionProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<HomeContentSettings | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [limit, setLimit] = useState(mode === 'featured' ? 16 : 12);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isFeatured = mode === 'featured';
  const limitMax = isFeatured ? 16 : 12;
  const selectionKey = isFeatured ? 'featuredProductIds' : 'newArrivalProductIds';

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/admin/settings', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/admin/products?pageSize=100&status=active', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([settingsData, productsData]) => {
        if (!active) return;
        setSettings(settingsData.settings);
        setSelected(settingsData.settings?.[selectionKey] ?? []);
        setLimit(
          isFeatured ? settingsData.settings?.featuredLimit ?? 16 : settingsData.settings?.newArrivalsLimit ?? 12
        );
        setProducts(productsData.products ?? []);
      })
      .catch(() => {
        if (active) setError('Could not load homepage settings.');
      });
    return () => {
      active = false;
    };
  }, [selectionKey, isFeatured]);

  const byId = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const available = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      if (selected.includes(product.id)) return false;
      if (!term) return true;
      return (
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        (product.categoryName || '').toLowerCase().includes(term)
      );
    });
  }, [products, query, selected]);

  function move(index: number, direction: -1 | 1) {
    setSelected((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function save() {
    if (!settings || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const payload: Record<string, unknown> = {
        [selectionKey]: selected.slice(0, limit),
        [isFeatured ? 'featuredLimit' : 'newArrivalsLimit']: limit,
      };
      if (!isFeatured) {
        payload.newArrivalsMode = 'manual';
        payload.newArrivalsEnabled = true;
      }
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save selection.');
      setMessage('Homepage selection saved. It will appear on the storefront immediately.');
      setSettings(data.settings);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save selection.');
    } finally {
      setBusy(false);
    }
  }

  if (!settings) {
    return <p className="text-sm text-charcoal-500">Loading homepage settings…</p>;
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-charcoal-900">
          {isFeatured ? 'Featured products' : 'New arrivals'}
        </h2>
        <p className="mt-1 text-[11px] text-charcoal-500">
          {isFeatured
            ? 'Choose products manually. Selected products are shown in the order below.'
            : 'Switch this section to manual selection, then choose products and their order.'}
        </p>

        {message && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p>}
        {error && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}

        <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
          <label className="block">
            <span className="label-field">Display count</span>
            <input
              type="number"
              min={1}
              max={limitMax}
              className="input-field mt-1"
              value={limit}
              onChange={(e) => setLimit(Math.min(limitMax, Math.max(1, Number(e.target.value) || 1)))}
            />
          </label>
          <label className="block">
            <span className="label-field">Find a product</span>
            <input
              className="input-field mt-1"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, SKU or category"
            />
          </label>
          <button type="button" onClick={save} disabled={busy} className="btn-primary h-10 disabled:opacity-60">
            {busy ? 'Saving…' : 'Save selection'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-xs font-bold text-charcoal-800">Selected ({selected.length}/{limit})</h3>
          {selected.length === 0 ? (
            <p className="mt-3 text-xs text-charcoal-500">
              No manual selection yet — the homepage uses the automatic fallback.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {selected.map((id, index) => {
                const product = byId.get(id);
                return (
                  <li key={id} className="flex items-center gap-2 rounded-lg bg-gray-50 p-2">
                    <span className="w-5 text-center text-[10px] font-bold text-charcoal-400">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-charcoal-800">
                      {product?.name || id}
                    </span>
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      className="rounded px-1.5 text-xs text-charcoal-500 hover:bg-white disabled:opacity-30"
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === selected.length - 1}
                      className="rounded px-1.5 text-xs text-charcoal-500 hover:bg-white disabled:opacity-30"
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected((current) => current.filter((item) => item !== id))}
                      className="rounded px-1.5 text-xs text-rose-600 hover:bg-white"
                      aria-label="Remove"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-xs font-bold text-charcoal-800">Add products</h3>
          <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
            {available.slice(0, 100).map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => setSelected((current) => [...current, product.id])}
                disabled={selected.length >= limit}
                className="flex w-full items-center gap-2 rounded-lg border border-transparent p-2 text-left transition hover:border-ruby-100 hover:bg-ruby-50 disabled:opacity-40"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded bg-gray-50 text-base">
                  {product.emoji || '📦'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-charcoal-800">{product.name}</span>
                  <span className="block text-[10px] text-charcoal-400">{product.sku}</span>
                </span>
                <span className="text-xs font-semibold text-ruby-600">+</span>
              </button>
            ))}
            {available.length === 0 && (
              <p className="text-xs text-charcoal-500">No matching products found.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
