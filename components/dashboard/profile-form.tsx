'use client';

import { useState } from 'react';
import { saveProfile } from '@/app/dashboard/actions';
import { DEFAULT_THEME, themeVars } from '@/lib/color';
import { uploadImage } from '@/lib/image';
import type { Restaurant } from '@/lib/types';
import { BrandName } from '../menu/menu-header';
import { ImagePicker, type Picked } from '../ui/image-picker';
import { useToast } from '../ui/toast';

const SWATCHES = [DEFAULT_THEME, '#F25623', '#4D4D4D', '#1E3A5F', '#1F5F47', '#8C2F1B'];

type Field = { name: keyof Restaurant & string; label: string; hint?: string; type?: string; max: number; placeholder?: string };
const groups: { title: string; fields: Field[] }[] = [
  {
    title: 'Contact',
    fields: [
      { name: 'phone', label: 'Phone number', type: 'tel', max: 20, placeholder: '+91 98xxx xxxxx' },
      { name: 'whatsapp', label: 'WhatsApp number', type: 'tel', max: 20, placeholder: '+91 98xxx xxxxx' },
      { name: 'instagram', label: 'Instagram username', max: 200, placeholder: 'yourcafe' },
      { name: 'google_review_url', label: 'Google review link', max: 500, placeholder: 'https://g.page/r/…' },
    ],
  },
  {
    title: 'Guest Wi-Fi',
    fields: [
      { name: 'wifi_name', label: 'Network name', max: 60 },
      { name: 'wifi_password', label: 'Password', max: 80, hint: 'Shown to everyone who opens your menu. Use a guest network.' },
    ],
  },
];

export function ProfileForm({ restaurant, onSaved }: { restaurant: Restaurant; onSaved: (r: Restaurant) => void }) {
  const toast = useToast();
  const [logo, setLogo] = useState<Picked>({ url: restaurant.logo_url, blob: null });
  const [color, setColor] = useState(restaurant.theme_color);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '');
    setBusy(true);
    setError(null);
    try {
      let logoUrl = logo.url;
      if (logo.blob) {
        logoUrl = await uploadImage(restaurant.id, logo.blob);
        setLogo({ url: logoUrl, blob: null });
      }
      const result = await saveProfile({
        restaurantId: restaurant.id,
        name: value('name'),
        tagline: value('tagline'),
        logo_url: logoUrl,
        theme_color: color,
        phone: value('phone'),
        whatsapp: value('whatsapp'),
        instagram: value('instagram'),
        google_review_url: value('google_review_url'),
        wifi_name: value('wifi_name'),
        wifi_password: value('wifi_password'),
      });
      if (result.ok) {
        onSaved(result.data);
        toast('Saved. Your menu is updated.');
      } else setError(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your changes could not be saved. Please try again.');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-10">
      <h2 className="title">Restaurant details</h2>
      <div className="panel space-y-5 pt-5">
        <ImagePicker label="Logo" value={logo} onChange={setLogo} onPreparing={setPreparing} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="p-name" className="label">Restaurant name</label>
            <input id="p-name" name="name" required maxLength={80} defaultValue={restaurant.name} className="field" />
          </div>
          <div>
            <label htmlFor="p-tagline" className="label">Tagline</label>
            <input id="p-tagline" name="tagline" maxLength={140} defaultValue={restaurant.tagline ?? ''} className="field" />
          </div>
        </div>
        <fieldset>
          <legend className="label">Menu colour</legend>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`Use colour ${s}`}
                aria-pressed={color.toLowerCase() === s.toLowerCase()}
                onClick={() => setColor(s)}
                style={{ backgroundColor: s }}
                className="h-11 w-11 rounded-full ring-offset-2 ring-offset-white aria-pressed:ring-2 aria-pressed:ring-ink"
              />
            ))}
            <label className="flex min-h-[2.75rem] items-center gap-2 rounded-full border border-line pl-2 pr-4 text-sm font-medium">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-8 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              Custom
            </label>
          </div>
          <div style={themeVars(color)} className="mt-4 border border-line bg-white px-4 pb-4 pt-5">
            <BrandName name={restaurant.name} className="text-5xl" />
            <p className="mt-3 text-sm text-ink-soft">This is how your menu header will look</p>
          </div>
        </fieldset>
      </div>
      {groups.map((group) => (
        <fieldset key={group.title} className="panel pt-5">
          <legend className="sr-only">{group.title}</legend>
          <p className="mb-3 font-semibold" aria-hidden="true">{group.title}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {group.fields.map((f) => (
              <div key={f.name}>
                <label htmlFor={`p-${f.name}`} className="label">{f.label}</label>
                <input
                  id={`p-${f.name}`}
                  name={f.name}
                  type={f.type ?? 'text'}
                  maxLength={f.max}
                  placeholder={f.placeholder}
                  autoComplete="off"
                  defaultValue={String(restaurant[f.name] ?? '')}
                  aria-describedby={f.hint ? `p-${f.name}-hint` : undefined}
                  className="field"
                />
                {f.hint && <p id={`p-${f.name}-hint`} className="mt-1 text-sm text-ink-soft">{f.hint}</p>}
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      {error && <p role="alert" className="alert">{error}</p>}
      <button type="submit" disabled={busy || preparing} className="btn-primary w-full sm:w-auto">{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}
