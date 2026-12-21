'use client';

import { Camera, Loader2, Plus, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { importMenu } from '@/app/dashboard/actions';
import { withBase } from '@/lib/env';
import { compressImage } from '@/lib/image';
import type { Category, Item } from '@/lib/types';
import { DietMark } from '../icons';
import { Modal } from '../ui/modal';

const MAX_PAGES = 8;

type Scanned = {
  name: string;
  items: { name: string; description: string | null; ai_description: boolean; price: number | null; is_veg: boolean }[];
};
type DraftItem = {
  key: number;
  name: string;
  description: string;
  /** The description was written by AI and the owner has not changed it yet. */
  aiWritten: boolean;
  price: string;
  is_veg: boolean;
  keep: boolean;
  /** A dish with this name is already on the menu, so it starts unticked. */
  onMenu: boolean;
};
type DraftCategory = { key: number; name: string; items: DraftItem[] };

type Props = {
  restaurantId: string;
  existing: Category[];
  existingItems: Item[];
  onClose: () => void;
  onImported: (added: { categories: Category[]; items: Item[] }) => void;
};

const parsePrice = (value: string) => {
  const cleaned = value.replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return n <= 999999 ? n : null;
};

async function readPage(restaurantId: string, file: File): Promise<Scanned[]> {
  const photo = await compressImage(file, 2000, 0.85);
  const response = await fetch(withBase(`/api/menu-scan?r=${restaurantId}`), {
    method: 'POST',
    headers: { 'Content-Type': photo.type },
    body: photo,
  }).catch(() => null);
  const result = (await response?.json().catch(() => null)) as { categories?: Scanned[]; error?: string } | null | undefined;
  if (!response?.ok || !result?.categories)
    throw new Error(result?.error ?? 'The page could not be read. Check your connection and try again.');
  return result.categories;
}

/** Photo of a printed menu in, checked list of dishes out, added in one go. */
export function MenuScan({ restaurantId, existing, existingItems, onClose, onImported }: Props) {
  const [stage, setStage] = useState<'pick' | 'reading' | 'review'>('pick');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [draft, setDraft] = useState<DraftCategory[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const nextKey = useRef(1);
  // Stops a running scan from updating a closed dialog. Set on every mount: React runs effects twice in development.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const existingNames = new Set(existing.map((c) => c.name.trim().toLowerCase()));
  const dishesOnMenu = new Set(existingItems.map((i) => i.name.trim().toLowerCase()));

  /** Adds a page's sections to the draft, merging same-named sections and skipping repeats from overlapping photos. */
  const merge = (current: DraftCategory[], pages: Scanned[]) => {
    const next = current.map((c) => ({ ...c, items: [...c.items] }));
    for (const section of pages) {
      let target = next.find((c) => c.name.trim().toLowerCase() === section.name.trim().toLowerCase());
      if (!target) {
        target = { key: nextKey.current++, name: section.name, items: [] };
        next.push(target);
      }
      for (const dish of section.items) {
        const price = dish.price === null ? '' : String(dish.price);
        if (target.items.some((i) => i.name.toLowerCase() === dish.name.toLowerCase() && i.price === price)) continue;
        const onMenu = dishesOnMenu.has(dish.name.trim().toLowerCase());
        target.items.push({
          key: nextKey.current++,
          name: dish.name,
          description: dish.description ?? '',
          aiWritten: Boolean(dish.description) && dish.ai_description === true,
          price,
          is_veg: dish.is_veg,
          keep: !onMenu,
          onMenu,
        });
      }
    }
    return next;
  };

  const read = async (files: File[]) => {
    if (files.length === 0) return;
    const pages = files.slice(0, MAX_PAGES);
    setError(null);
    setProblems(files.length > MAX_PAGES ? [`Only the first ${MAX_PAGES} photos were read. Add the rest afterwards.`] : []);
    setStage('reading');
    let found = draft;
    const failed: string[] = [];
    for (const [index, file] of pages.entries()) {
      if (!open.current) return;
      setProgress({ done: index, total: pages.length });
      try {
        found = merge(found, await readPage(restaurantId, file));
      } catch (e) {
        failed.push(`${pages.length > 1 ? `Photo ${index + 1}: ` : ''}${e instanceof Error ? e.message : 'It could not be read.'}`);
      }
    }
    if (!open.current) return;
    setDraft(found);
    setProblems((p) => [...p, ...failed]);
    const dishes = found.reduce((n, c) => n + c.items.length, 0);
    if (dishes === 0) {
      setError(failed.length ? null : 'No dishes were found. Try a clearer, straighter photo in good light.');
      setStage('pick');
    } else {
      setStage('review');
    }
  };

  const updateCategory = (key: number, change: Partial<DraftCategory>) =>
    setDraft((list) => list.map((c) => (c.key === key ? { ...c, ...change } : c)));
  const updateItem = (categoryKey: number, itemKey: number, change: Partial<DraftItem>) =>
    setDraft((list) =>
      list.map((c) => (c.key === categoryKey ? { ...c, items: c.items.map((i) => (i.key === itemKey ? { ...i, ...change } : i)) } : c)),
    );

  const kept = draft.flatMap((c) => c.items.filter((i) => i.keep && i.name.trim()));
  const missingPrice = kept.filter((i) => parsePrice(i.price) === null).length;
  const aiWritten = kept.filter((i) => i.aiWritten).length;

  const save = async () => {
    setError(null);
    if (kept.length === 0) return setError('Tick at least one dish to add.');
    if (missingPrice) return setError(`Add a price for ${missingPrice} ${missingPrice === 1 ? 'dish' : 'dishes'}, or untick ${missingPrice === 1 ? 'it' : 'them'}.`);
    const categories = draft
      .map((c) => ({
        name: c.name.trim(),
        items: c.items
          .filter((i) => i.keep && i.name.trim())
          .map((i) => ({ name: i.name.trim(), description: i.description.trim(), price: parsePrice(i.price) ?? 0, is_veg: i.is_veg })),
      }))
      .filter((c) => c.items.length > 0);
    if (categories.some((c) => !c.name)) return setError('Give every category a name.');
    setSaving(true);
    const result = await importMenu({ restaurantId, categories });
    if (!open.current) return;
    if (!result.ok) {
      setSaving(false);
      return setError(result.error);
    }
    onImported(result.data);
  };

  const picker = (label: string, primary: boolean) => (
    <label className={`${primary ? 'btn-primary' : 'btn-outline'} w-full cursor-pointer`}>
      {primary ? <Camera className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />} {label}
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void read(files);
        }}
      />
    </label>
  );

  const problemList = problems.length > 0 && (
    <ul role="alert" className="note space-y-1">
      {problems.map((p) => <li key={p}>{p}</li>)}
    </ul>
  );

  return (
    <Modal title="Scan menu card" onClose={onClose}>
      {stage === 'pick' && (
        <div className="space-y-5">
          <p className="text-ink-soft">
            Take a photo of each page of your printed menu. AI reads the sections, dishes and prices, writes a short
            description for each dish, and you check everything before it is added.
          </p>
          <ul className="space-y-1.5 border-t border-line pt-4 text-sm text-ink-soft">
            <li>One page per photo, straight on, in good light</li>
            <li>Descriptions printed on your menu are kept as they are</li>
            <li>Up to {MAX_PAGES} photos at a time</li>
            <li>Photos are read by Google Gemini and are not saved</li>
          </ul>
          {problemList}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          {picker(draft.length ? 'Add more photos' : 'Choose menu photos', true)}
          {draft.length > 0 && (
            <button type="button" className="btn-outline w-full" onClick={() => setStage('review')}>Back to the dishes found</button>
          )}
        </div>
      )}

      {stage === 'reading' && (
        <div className="py-10 text-center" aria-live="polite">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-ink-soft" aria-hidden="true" />
          <p className="mt-4 font-semibold">
            Reading {progress.total > 1 ? `photo ${progress.done + 1} of ${progress.total}` : 'your menu'}…
          </p>
          <p className="mt-1 text-sm text-ink-soft">This takes about 10 to 30 seconds a photo.</p>
        </div>
      )}

      {stage === 'review' && (
        <div>
          <p className="text-sm text-ink-soft">
            Check the names, prices and descriptions. Untick anything you do not want. Photos, specials and changes can be
            added later.
          </p>
          {aiWritten > 0 && (
            <p className="mt-3 flex gap-2 border-l-2 border-ink bg-canvas px-3 py-2.5 text-sm text-ink">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                AI wrote {aiWritten} {aiWritten === 1 ? 'description' : 'descriptions'} from the dish names. Read them
                through: edit any that do not match how you make the dish, or clear them.
              </span>
            </p>
          )}
          {problemList && <div className="mt-4">{problemList}</div>}

          <div className="mt-2 space-y-6">
            {draft.map((category) => {
              const ticked = category.items.filter((i) => i.keep).length;
              const all = ticked === category.items.length;
              const merges = existingNames.has(category.name.trim().toLowerCase());
              return (
                <fieldset key={category.key} className="panel pt-3">
                  <legend className="sr-only">{category.name || 'Category'}</legend>
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`scan-cat-${category.key}`} className="text-xs font-medium text-ink-soft">
                        {merges ? 'Adds to your existing category' : 'New category'}
                      </label>
                      <input
                        id={`scan-cat-${category.key}`}
                        value={category.name}
                        maxLength={60}
                        onChange={(e) => updateCategory(category.key, { name: e.target.value })}
                        className="field display mt-1 text-xl"
                      />
                    </div>
                    <button
                      type="button"
                      className="min-h-[2.75rem] shrink-0 px-2 text-sm font-semibold underline-offset-2 hover:underline"
                      onClick={() => updateCategory(category.key, { items: category.items.map((i) => ({ ...i, keep: !all })) })}
                    >
                      {all ? 'Untick all' : 'Tick all'}
                    </button>
                  </div>

                  <ul className="mt-2 divide-y divide-line">
                    {category.items.map((item) => {
                      const noPrice = item.keep && parsePrice(item.price) === null;
                      return (
                        <li key={item.key} className={`py-2.5 ${item.keep ? '' : 'opacity-50'}`}>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={item.keep}
                              onChange={(e) => updateItem(category.key, item.key, { keep: e.target.checked })}
                              aria-label={`Add ${item.name || 'this dish'}`}
                              className="h-5 w-5 shrink-0 accent-ink"
                            />
                            <button
                              type="button"
                              aria-pressed={item.is_veg}
                              aria-label={`Veg: ${item.name || 'this dish'}`}
                              title={item.is_veg ? 'Veg. Tap for non-veg' : 'Non-veg. Tap for veg'}
                              onClick={() => updateItem(category.key, item.key, { is_veg: !item.is_veg })}
                              className="grid h-11 w-9 shrink-0 place-items-center rounded-full hover:bg-mist"
                            >
                              <DietMark veg={item.is_veg} />
                            </button>
                            <input
                              value={item.name}
                              maxLength={100}
                              aria-label="Dish name"
                              onChange={(e) => updateItem(category.key, item.key, { name: e.target.value })}
                              className="field min-w-0 flex-1 px-2 text-[0.9375rem]"
                            />
                            <div className="relative w-[5.5rem] shrink-0">
                              <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-ink-soft" aria-hidden="true">₹</span>
                              <input
                                value={item.price}
                                inputMode="decimal"
                                placeholder="Price"
                                aria-label={`Price of ${item.name || 'this dish'}`}
                                aria-invalid={noPrice || undefined}
                                onChange={(e) => updateItem(category.key, item.key, { price: e.target.value })}
                                className={`field pl-6 pr-2 text-[0.9375rem] tabular-nums ${noPrice ? 'border-red-700 bg-red-50' : ''}`}
                              />
                            </div>
                          </div>
                          {item.onMenu && <p className="ml-[4.5rem] mt-1 text-xs font-semibold text-ink">Already on your menu</p>}
                          <div className="ml-[4.5rem] mt-1.5">
                            <textarea
                              value={item.description}
                              rows={2}
                              maxLength={300}
                              placeholder="Description (optional)"
                              aria-label={`Description of ${item.name || 'this dish'}`}
                              onChange={(e) => updateItem(category.key, item.key, { description: e.target.value, aiWritten: false })}
                              className="field min-h-0 resize-none px-2 py-1.5 text-sm leading-snug"
                            />
                            {item.aiWritten && (
                              <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                                <Sparkles className="h-3 w-3" aria-hidden="true" /> Written by AI
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              );
            })}
          </div>

          <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 space-y-2 border-t border-line bg-white px-5 pb-5 pt-4">
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            {!error && missingPrice > 0 && (
              <p className="text-sm text-red-800">{missingPrice} {missingPrice === 1 ? 'dish needs' : 'dishes need'} a price.</p>
            )}
            <button type="button" className="btn-primary w-full" disabled={saving || kept.length === 0} onClick={save}>
              {saving ? 'Adding…' : `Add ${kept.length} ${kept.length === 1 ? 'dish' : 'dishes'} to your menu`}
            </button>
            <button type="button" className="btn-outline w-full" disabled={saving} onClick={() => { setError(null); setStage('pick'); }}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Scan more pages
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
