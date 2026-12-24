'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { HomeContentSettings } from '@/types';

export default function SettingsManager() {
  const router = useRouter();
  const [settings, setSettings] = useState<HomeContentSettings | null>(null);
  const [form, setForm] = useState({
    metaTitle: '',
    metaDescription: '',
    newArrivalsEnabled: true,
    newArrivalsMode: 'automatic',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (!active || !data.settings) return;
        setSettings(data.settings);
        setForm({
          metaTitle: data.settings.metaTitle,
          metaDescription: data.settings.metaDescription,
          newArrivalsEnabled: data.settings.newArrivalsEnabled,
          newArrivalsMode: data.settings.newArrivalsMode,
        });
      })
      .catch(() => active && setError('Could not load settings.'));
    return () => {
      active = false;
    };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save settings.');
      setSettings(data.settings);
      setMessage('Website settings saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <p className="text-sm text-charcoal-500">Loading settings…</p>;

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-bold text-charcoal-900">Website settings</h2>
      <p className="mt-1 text-[11px] text-charcoal-500">
        Homepage SEO metadata and section controls. Changes apply to the storefront immediately.
      </p>

      {message && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p>}
      {error && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}

      <form onSubmit={save} className="mt-4 space-y-4">
        <label className="block">
          <span className="label-field">Homepage meta title</span>
          <input
            className="input-field mt-1"
            value={form.metaTitle}
            onChange={(e) => setForm((current) => ({ ...current, metaTitle: e.target.value }))}
            maxLength={120}
          />
          <span className="mt-1 block text-[10px] text-charcoal-400">{form.metaTitle.length}/120 characters</span>
        </label>
        <label className="block">
          <span className="label-field">Homepage meta description</span>
          <textarea
            className="input-field mt-1 min-h-[90px]"
            value={form.metaDescription}
            onChange={(e) => setForm((current) => ({ ...current, metaDescription: e.target.value }))}
            maxLength={320}
          />
          <span className="mt-1 block text-[10px] text-charcoal-400">{form.metaDescription.length}/320 characters</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.newArrivalsEnabled}
              onChange={(e) => setForm((current) => ({ ...current, newArrivalsEnabled: e.target.checked }))}
              className="h-4 w-4 accent-ruby-600"
            />
            <span className="text-xs font-medium text-charcoal-700">Show new arrivals section</span>
          </label>
          <label className="block">
            <span className="label-field">New arrivals selection</span>
            <select
              className="input-field mt-1"
              value={form.newArrivalsMode}
              onChange={(e) => setForm((current) => ({ ...current, newArrivalsMode: e.target.value }))}
            >
              <option value="automatic">Automatic — latest products</option>
              <option value="manual">Manual selection</option>
            </select>
          </label>
        </div>

        <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
          {busy ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </section>
  );
}
