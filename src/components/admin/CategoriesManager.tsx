'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  short_description: string | null;
  description: string | null;
  banner_text: string | null;
  emoji: string | null;
  image_url: string | null;
  banner_image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  is_featured: number;
  seasonal_visibility: string;
  sort_order: number;
  is_active: number;
  product_count?: number;
  child_count?: number;
}

interface ProductOption {
  id: string;
  name: string;
  category_id: string | null;
}

const EMPTY_NEW = {
  name: '',
  slug: '',
  parentId: '',
  shortDescription: '',
  description: '',
  emoji: '',
  sortOrder: '50',
};

export default function CategoriesManager() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [assignTarget, setAssignTarget] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [newRow, setNewRow] = useState(EMPTY_NEW);
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const mains = useMemo(() => categories.filter((c) => !c.parent_id), [categories]);
  const childrenByParent = useMemo(() => {
    const map = new Map<string, CategoryRow[]>();
    for (const row of categories) {
      if (row.parent_id) {
        const list = map.get(row.parent_id) ?? [];
        list.push(row);
        map.set(row.parent_id, list);
      }
    }
    return map;
  }, [categories]);

  const pathFor = (row: CategoryRow) => {
    const parent = row.parent_id ? categories.find((c) => c.id === row.parent_id) : undefined;
    return parent ? `/${parent.slug}/${row.slug}` : `/${row.slug}`;
  };

  async function reload() {
    const response = await fetch('/api/admin/categories', { cache: 'no-store' });
    const data = await response.json();
    setCategories(data.categories || []);
  }

  useEffect(() => {
    let active = true;
    reload().catch(() => active && setError('Could not load categories.'));
    fetch('/api/admin/products?pageSize=60', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => active && setProducts(data.products || []))
      .catch(() => undefined);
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
          parentId: row.parent_id,
          shortDescription: row.short_description,
          description: row.description,
          bannerText: row.banner_text,
          emoji: row.emoji,
          imageUrl: row.image_url,
          bannerImageUrl: row.banner_image_url,
          metaTitle: row.meta_title,
          metaDescription: row.meta_description,
          isFeatured: Boolean(row.is_featured),
          seasonalVisibility: row.seasonal_visibility || 'all',
          sortOrder: row.sort_order,
          isActive: Boolean(row.is_active),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save category.');
      setMessage(`${row.name} saved. Old URLs redirect to the new address automatically.`);
      await reload();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
    } finally {
      setBusyId('');
    }
  }

  async function createCategory(event: React.FormEvent) {
    event.preventDefault();
    setBusyId('new');
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRow.name,
          slug: newRow.slug || undefined,
          parentId: newRow.parentId || undefined,
          shortDescription: newRow.shortDescription,
          description: newRow.description,
          emoji: newRow.emoji,
          sortOrder: Number(newRow.sortOrder),
          isActive: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not create category.');
      setNewRow(EMPTY_NEW);
      setMessage('Category created.');
      await reload();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create category.');
    } finally {
      setBusyId('');
    }
  }

  async function uploadImage(row: CategoryRow, kind: 'imageUrl' | 'bannerImageUrl', file: File) {
    setBusyId(row.id);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('altText', row.name);
      const response = await fetch('/api/admin/media', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Upload failed.');
      update(row.id, { [kind]: data.media.url });
      setMessage('Image uploaded. Save the category to apply it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyId('');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id, reassignTo: reassignTo || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not delete category.');
      setMessage(`${deleteTarget.name} deleted. ${data.reassignedProducts ?? 0} products reassigned and old URLs redirected.`);
      setDeleteTarget(null);
      setReassignTo('');
      await reload();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete category.');
    } finally {
      setBusyId('');
    }
  }

  async function assignSelected() {
    if (!assignTarget || selectedProducts.length === 0) return;
    setBusyId(assignTarget);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: assignTarget, assignProductIds: selectedProducts }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Assignment failed.');
      setMessage(`${selectedProducts.length} products assigned.`);
      setSelectedProducts([]);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setBusyId('');
    }
  }

  const filteredProducts = products.filter((p) =>
    productQuery.trim() ? p.name.toLowerCase().includes(productQuery.trim().toLowerCase()) : true
  );

  function renderCard(row: CategoryRow, nested = false) {
    return (
      <section
        key={row.id}
        className={`rounded-2xl border bg-white p-5 shadow-sm ${nested ? 'border-line bg-ivory/40' : 'border-gray-100'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-charcoal-900">
              {nested ? '↳ ' : ''}{row.name}
            </h2>
            <p className="text-[11px] text-charcoal-500">
              {pathFor(row)} · {row.product_count ?? 0} products
              {row.child_count ? ` · ${row.child_count} subcategories` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 text-xs font-medium text-charcoal-700">
              <input type="checkbox" checked={Boolean(row.is_active)}
                onChange={(e) => update(row.id, { is_active: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 accent-ruby-600" /> Active
            </label>
            <label className="flex items-center gap-1.5 text-xs font-medium text-charcoal-700">
              <input type="checkbox" checked={Boolean(row.is_featured)}
                onChange={(e) => update(row.id, { is_featured: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 accent-ruby-600" /> Featured
            </label>
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(row);
                setReassignTo('');
              }}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="label-field">Name</span>
            <input className="input-field mt-1" value={row.name} maxLength={120}
              onChange={(e) => update(row.id, { name: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">URL slug</span>
            <input className="input-field mt-1" value={row.slug} maxLength={120}
              onChange={(e) => update(row.id, { slug: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Parent department</span>
            <select
              className="input-field mt-1"
              value={row.parent_id || ''}
              disabled={!row.parent_id && (row.child_count ?? 0) > 0}
              onChange={(e) => update(row.id, { parent_id: e.target.value || null })}
            >
              {row.parent_id ? <option value="">No parent (main department)</option> : null}
              {mains.filter((m) => m.id !== row.id).map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label-field">Emoji</span>
            <input className="input-field mt-1" value={row.emoji || ''} maxLength={8}
              onChange={(e) => update(row.id, { emoji: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Sort order</span>
            <div className="mt-1 flex gap-1">
              <input type="number" className="input-field" value={row.sort_order}
                onChange={(e) => update(row.id, { sort_order: Number(e.target.value) })} />
              <button type="button" title="Move earlier" className="rounded-lg border border-gray-300 px-2 text-xs"
                onClick={() => update(row.id, { sort_order: Math.max(0, Number(row.sort_order) - 10) })}>↑</button>
              <button type="button" title="Move later" className="rounded-lg border border-gray-300 px-2 text-xs"
                onClick={() => update(row.id, { sort_order: Number(row.sort_order) + 10 })}>↓</button>
            </div>
          </label>
          <label className="block">
            <span className="label-field">Seasonal visibility</span>
            <select className="input-field mt-1" value={row.seasonal_visibility || 'all'}
              onChange={(e) => update(row.id, { seasonal_visibility: e.target.value })}>
              {['all', 'winter', 'summer', 'eid', 'wedding'].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2 lg:col-span-3">
            <span className="label-field">Short description (cards)</span>
            <input className="input-field mt-1" value={row.short_description || ''} maxLength={220}
              onChange={(e) => update(row.id, { short_description: e.target.value })} />
          </label>
          <label className="block sm:col-span-2 lg:col-span-3">
            <span className="label-field">Description (landing page)</span>
            <textarea className="input-field mt-1 min-h-[60px]" value={row.description || ''}
              onChange={(e) => update(row.id, { description: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Banner text</span>
            <input className="input-field mt-1" value={row.banner_text || ''} maxLength={120}
              onChange={(e) => update(row.id, { banner_text: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Thumbnail URL</span>
            <input className="input-field mt-1" value={row.image_url || ''}
              onChange={(e) => update(row.id, { image_url: e.target.value })} />
            <label className="mt-1 inline-block cursor-pointer text-[11px] font-semibold text-ruby-600 hover:underline">
              Upload thumbnail
              <input type="file" accept="image/*" className="hidden" disabled={busyId === row.id}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage(row, 'imageUrl', file);
                }} />
            </label>
          </label>
          <label className="block">
            <span className="label-field">Banner image URL</span>
            <input className="input-field mt-1" value={row.banner_image_url || ''}
              onChange={(e) => update(row.id, { banner_image_url: e.target.value })} />
            <label className="mt-1 inline-block cursor-pointer text-[11px] font-semibold text-ruby-600 hover:underline">
              Upload banner
              <input type="file" accept="image/*" className="hidden" disabled={busyId === row.id}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage(row, 'bannerImageUrl', file);
                }} />
            </label>
          </label>
          <label className="block">
            <span className="label-field">SEO title</span>
            <input className="input-field mt-1" value={row.meta_title || ''} maxLength={120}
              onChange={(e) => update(row.id, { meta_title: e.target.value })} />
          </label>
          <label className="block sm:col-span-2">
            <span className="label-field">Meta description</span>
            <textarea className="input-field mt-1 min-h-[60px]" value={row.meta_description || ''} maxLength={320}
              onChange={(e) => update(row.id, { meta_description: e.target.value })} />
          </label>
        </div>

        <button type="button" onClick={() => save(row)} disabled={busyId === row.id}
          className="btn-primary mt-4 disabled:opacity-60">
          {busyId === row.id ? 'Saving…' : 'Save category'}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {message && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-charcoal-900">Create a category or subcategory</h2>
        <form onSubmit={createCategory} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="label-field">Name</span>
            <input required className="input-field mt-1" value={newRow.name} maxLength={120}
              onChange={(e) => setNewRow({ ...newRow, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Parent (optional)</span>
            <select className="input-field mt-1" value={newRow.parentId}
              onChange={(e) => setNewRow({ ...newRow, parentId: e.target.value })}>
              <option value="">Main department</option>
              {mains.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label-field">Slug (auto if blank)</span>
            <input className="input-field mt-1" value={newRow.slug} maxLength={120}
              onChange={(e) => setNewRow({ ...newRow, slug: e.target.value })} />
          </label>
          <label className="block">
            <span className="label-field">Emoji</span>
            <input className="input-field mt-1" value={newRow.emoji} maxLength={8}
              onChange={(e) => setNewRow({ ...newRow, emoji: e.target.value })} />
          </label>
          <label className="block sm:col-span-2">
            <span className="label-field">Short description</span>
            <input className="input-field mt-1" value={newRow.shortDescription} maxLength={220}
              onChange={(e) => setNewRow({ ...newRow, shortDescription: e.target.value })} />
          </label>
          <label className="block sm:col-span-2 lg:col-span-2">
            <span className="label-field">Sort order</span>
            <input type="number" className="input-field mt-1" value={newRow.sortOrder}
              onChange={(e) => setNewRow({ ...newRow, sortOrder: e.target.value })} />
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" disabled={busyId === 'new'} className="btn-primary disabled:opacity-60">
              {busyId === 'new' ? 'Creating…' : 'Create category'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-charcoal-900">Assign products to a category</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label-field">Destination category</span>
            <select className="input-field mt-1" value={assignTarget}
              onChange={(e) => setAssignTarget(e.target.value)}>
              <option value="">Choose category…</option>
              {categories.filter((c) => c.is_active).map((c) => (
                <option key={c.id} value={c.id}>{c.parent_id ? '↳ ' : ''}{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label-field">Find products</span>
            <input className="input-field mt-1" value={productQuery} placeholder="Search by product name…"
              onChange={(e) => setProductQuery(e.target.value)} />
          </label>
        </div>
        <div className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-line">
          {filteredProducts.map((product) => (
            <label key={product.id} className="flex cursor-pointer items-center gap-2 border-b border-line px-3 py-2 text-xs last:border-0">
              <input type="checkbox" checked={selectedProducts.includes(product.id)}
                onChange={(e) => setSelectedProducts((current) =>
                  e.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id)
                )} className="accent-ruby-600" />
              <span className="line-clamp-1">{product.name}</span>
            </label>
          ))}
          {filteredProducts.length === 0 && <p className="p-3 text-xs text-muted">No products loaded.</p>}
        </div>
        <button type="button" onClick={assignSelected}
          disabled={!assignTarget || selectedProducts.length === 0 || busyId === assignTarget}
          className="btn-secondary mt-3 text-xs disabled:opacity-50">
          Assign {selectedProducts.length} selected products
        </button>
      </section>

      {mains.map((main) => (
        <div key={main.id} className="space-y-3">
          {renderCard(main)}
          {(childrenByParent.get(main.id) ?? []).map((sub) => renderCard(sub, true))}
        </div>
      ))}
      {categories.filter((c) => c.parent_id && !mains.some((m) => m.id === c.parent_id)).map((orphan) => renderCard(orphan, true))}

      {deleteTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-charcoal-900">Delete “{deleteTarget.name}”?</h3>
            <p className="mt-2 text-xs leading-6 text-charcoal-600">
              This category has {deleteTarget.product_count ?? 0} products and {deleteTarget.child_count ?? 0} subcategories.
              Choose a replacement category to reassign them safely. Deleted URLs will redirect to the replacement.
            </p>
            <select className="input-field mt-4" value={reassignTo} onChange={(e) => setReassignTo(e.target.value)}>
              <option value="">Choose replacement…</option>
              {categories.filter((c) => c.id !== deleteTarget.id).map((c) => (
                <option key={c.id} value={c.id}>{c.parent_id ? '↳ ' : ''}{c.name}</option>
              ))}
            </select>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-secondary text-xs" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button
                type="button"
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                disabled={busyId === deleteTarget.id}
                onClick={confirmDelete}
              >
                {busyId === deleteTarget.id ? 'Deleting…' : 'Delete & reassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
