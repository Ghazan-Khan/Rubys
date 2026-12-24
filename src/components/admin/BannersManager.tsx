'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Banner } from '@/types';

interface FormState {
  slot: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  destinationUrl: string;
  imageUrl: string;
  mobileImageUrl: string;
  altText: string;
  isActive: boolean;
}

const emptyForm = (slot: string): FormState => ({
  slot,
  title: '',
  subtitle: '',
  ctaLabel: '',
  destinationUrl: '',
  imageUrl: '',
  mobileImageUrl: '',
  altText: "Ruby's.pk promotional banner",
  isActive: true,
});

export default function BannersManager() {
  const router = useRouter();
  const [forms, setForms] = useState<FormState[]>([emptyForm('home-top'), emptyForm('home-second')]);
  const [busySlot, setBusySlot] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/banners', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (!active || !data.banners) return;
        const banners = data.banners as Banner[];
        setForms(
          ['home-top', 'home-second'].map((slot) => {
            const banner = banners.find((item) => item.slot === slot);
            if (!banner) return emptyForm(slot);
            return {
              slot,
              title: banner.title || '',
              subtitle: banner.subtitle || '',
              ctaLabel: banner.ctaLabel || '',
              destinationUrl: banner.destinationUrl || '',
              imageUrl: banner.imageUrl || '',
              mobileImageUrl: banner.mobileImageUrl || '',
              altText: banner.altText || '',
              isActive: banner.isActive,
            };
          })
        );
      })
      .catch(() => active && setError('Could not load banners.'));
    return () => {
      active = false;
    };
  }, []);

  function update(slot: string, patch: Partial<FormState>) {
    setForms((current) => current.map((form) => (form.slot === slot ? { ...form, ...patch } : form)));
  }

  async function upload(slot: string, field: 'imageUrl' | 'mobileImageUrl', file: File | undefined) {
    if (!file) return;
    setBusySlot(slot);
    setError('');
    try {
      const data = new FormData();
      data.append('file', file);
      data.append('altText', "Ruby's.pk promotional banner");
      const response = await fetch('/api/admin/media', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Upload failed.');
      update(slot, { [field]: result.media.url });
      setMessage('Image uploaded. Save the banner to publish it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusySlot('');
    }
  }

  async function save(form: FormState) {
    setBusySlot(form.slot);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/admin/banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save banner.');
      setMessage('Banner saved. Check the preview below or view the storefront.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save banner.');
    } finally {
      setBusySlot('');
    }
  }

  return (
    <div className="space-y-5">
      {message && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p>}
      {error && <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}

      {forms.map((form, index) => (
        <section key={form.slot} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-charcoal-900">
                {index === 0 ? 'Top homepage banner' : 'Second homepage banner'}
              </h2>
              <p className="text-[11px] text-charcoal-500">Managed independently from the other banner.</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-charcoal-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => update(form.slot, { isActive: e.target.checked })}
                className="h-4 w-4 accent-ruby-600"
              />
              Enabled
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label-field">Headline</span>
              <input className="input-field mt-1" value={form.title} maxLength={120}
                onChange={(e) => update(form.slot, { title: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Subtitle</span>
              <input className="input-field mt-1" value={form.subtitle} maxLength={180}
                onChange={(e) => update(form.slot, { subtitle: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Button label</span>
              <input className="input-field mt-1" value={form.ctaLabel} maxLength={40}
                onChange={(e) => update(form.slot, { ctaLabel: e.target.value })} />
            </label>
            <label className="block">
              <span className="label-field">Destination URL</span>
              <input className="input-field mt-1" value={form.destinationUrl} maxLength={200}
                onChange={(e) => update(form.slot, { destinationUrl: e.target.value })}
                placeholder="/shop or https://…" />
            </label>
            <label className="block sm:col-span-2">
              <span className="label-field">Alt text</span>
              <input className="input-field mt-1" value={form.altText} maxLength={200}
                onChange={(e) => update(form.slot, { altText: e.target.value })} />
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <span className="label-field">Desktop image</span>
              <input type="file" accept="image/*" className="mt-1 block w-full text-xs"
                onChange={(e) => upload(form.slot, 'imageUrl', e.target.files?.[0])} />
              {form.imageUrl && <img src={form.imageUrl} alt="Desktop banner preview" className="mt-2 h-24 w-full rounded-lg object-cover" />}
            </div>
            <div>
              <span className="label-field">Mobile image (optional)</span>
              <input type="file" accept="image/*" className="mt-1 block w-full text-xs"
                onChange={(e) => upload(form.slot, 'mobileImageUrl', e.target.files?.[0])} />
              {form.mobileImageUrl && <img src={form.mobileImageUrl} alt="Mobile banner preview" className="mt-2 h-24 w-full rounded-lg object-cover" />}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-ruby-900 p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ruby-200">Preview</p>
            <p className="mt-1 text-base font-extrabold">{form.title || 'Banner headline'}</p>
            {form.subtitle && <p className="text-xs text-white/80">{form.subtitle}</p>}
            {form.ctaLabel && <span className="mt-2 inline-block rounded-full bg-white px-3 py-1 text-[10px] font-bold text-ruby-700">{form.ctaLabel}</span>}
          </div>

          <button type="button" onClick={() => save(form)} disabled={busySlot === form.slot}
            className="btn-primary mt-4 disabled:opacity-60">
            {busySlot === form.slot ? 'Saving…' : 'Save banner'}
          </button>
        </section>
      ))}
    </div>
  );
}
