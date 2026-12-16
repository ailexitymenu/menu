'use client';

import { useState } from 'react';
import { saveItem } from '@/app/dashboard/actions';
import { uploadImage } from '@/lib/image';
import type { Category, Item } from '@/lib/types';
import { DietMark } from '../icons';
import { ImagePicker, type Picked } from '../ui/image-picker';
import { Modal } from '../ui/modal';
import { Switch } from '../ui/switch';

type Props = {
  restaurantId: string;
  categories: Category[];
  categoryId: string;
  item: Item | null;
  onSaved: (item: Item) => void;
  onClose: () => void;
};

export function ItemForm({ restaurantId, categories, categoryId, item, onSaved, onClose }: Props) {
  const [image, setImage] = useState<Picked>({ url: item?.image_url ?? null, blob: null });
  const [isVeg, setIsVeg] = useState(item?.is_veg ?? true);
  const [available, setAvailable] = useState(item?.is_available ?? true);
  const [special, setSpecial] = useState(item?.is_special ?? false);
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
      let url = image.url;
      if (image.blob) {
        url = await uploadImage(restaurantId, image.blob);
        setImage({ url, blob: null });
      }
      const result = await saveItem({
        restaurantId,
        id: item?.id,
        category_id: value('category_id'),
        name: value('name'),
        description: value('description'),
        price: parseFloat(value('price')),
        image_url: url,
        is_veg: isVeg,
        is_available: available,
        is_special: special,
      });
      if (result.ok) return onSaved(result.data);
      setError(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The dish could not be saved. Please try again.');
    }
    setBusy(false);
  };

  return (
    <Modal title={item ? 'Edit dish' : 'Add dish'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ImagePicker label="Photo" value={image} onChange={setImage} onPreparing={setPreparing} />
        <div>
          <label htmlFor="item-name" className="label">Dish name</label>
          <input id="item-name" name="name" required maxLength={100} defaultValue={item?.name} className="field" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="item-price" className="label">Price (₹)</label>
            <input id="item-price" name="price" type="number" inputMode="decimal" min="0" max="999999" step="0.01" required defaultValue={item?.price} className="field" />
          </div>
          <div>
            <label htmlFor="item-category" className="label">Category</label>
            <select id="item-category" name="category_id" defaultValue={item?.category_id ?? categoryId} className="field">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="item-description" className="label">Description <span className="font-normal text-ink-soft">(optional)</span></label>
          <textarea id="item-description" name="description" rows={2} maxLength={300} defaultValue={item?.description ?? ''} className="field" />
        </div>
        <fieldset>
          <legend className="label">Type</legend>
          <div className="grid grid-cols-2 gap-2">
            {[true, false].map((veg) => (
              <label key={String(veg)} className={`flex min-h-[2.75rem] cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium focus-within:ring-2 focus-within:ring-ink/40 ${isVeg === veg ? 'border-ink bg-mist' : 'border-line bg-white'}`}>
                <input type="radio" name="diet" checked={isVeg === veg} onChange={() => setIsVeg(veg)} className="sr-only" />
                <DietMark veg={veg} /> {veg ? 'Veg' : 'Non-veg'}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-x-6">
          <Switch label="Sold out" checked={!available} onChange={(v) => setAvailable(!v)} />
          <Switch label="Today’s special" checked={special} onChange={setSpecial} />
        </div>
        {error && <p role="alert" className="alert">{error}</p>}
        <button type="submit" disabled={busy || preparing} className="btn-primary w-full">{busy ? 'Saving…' : 'Save dish'}</button>
      </form>
    </Modal>
  );
}
