'use client';

import { Camera, ChevronDown, Pencil, Plus, Sparkles, Trash2, UtensilsCrossed } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import {
  deleteCategory, deleteItem, reorderCategories, reorderItems, saveCategory, toggleItem,
} from '@/app/dashboard/actions';
import { rupees } from '@/lib/format';
import type { Category, Item } from '@/lib/types';
import { DietMark } from '../icons';
import { ConfirmModal, Modal } from '../ui/modal';
import { SortableList } from '../ui/sortable-list';
import { useToast } from '../ui/toast';
import { ItemForm } from './item-form';
import { MenuScan } from './menu-scan';

type Dialog =
  | { kind: 'scan' }
  | { kind: 'category'; category: Category | null }
  | { kind: 'item'; item: Item | null; categoryId: string }
  | { kind: 'delete-category'; category: Category }
  | { kind: 'delete-item'; item: Item };

type Props = {
  restaurantId: string;
  categories: Category[];
  items: Item[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  setItems: React.Dispatch<React.SetStateAction<Item[]>>;
  menuScan: boolean;
};

const iconButton = 'grid h-11 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-mist';

export function MenuEditor({ restaurantId, categories, items, setCategories, setItems, menuScan }: Props) {
  const toast = useToast();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const close = () => setDialog(null);

  const toggle = async (item: Item, field: 'is_available' | 'is_special') => {
    const value = !item[field];
    const apply = (v: boolean) =>
      setItems((list) => list.map((i) => (i.id === item.id ? { ...i, [field]: v } : i)));
    apply(value);
    const result = await toggleItem({ restaurantId, id: item.id, field, value });
    if (!result.ok) {
      apply(!value);
      toast(result.error, true);
    }
  };

  const moveCategories = async (next: Category[]) => {
    const previous = categories;
    setCategories(next);
    const result = await reorderCategories({ restaurantId, ids: next.map((c) => c.id) });
    if (!result.ok) {
      setCategories(previous);
      toast(result.error, true);
    }
  };

  const moveItems = async (categoryId: string, next: Item[]) => {
    const previous = items;
    setItems((list) => [...list.filter((i) => i.category_id !== categoryId), ...next]);
    const result = await reorderItems({ restaurantId, ids: next.map((i) => i.id) });
    if (!result.ok) {
      setItems(previous);
      toast(result.error, true);
    }
  };

  return (
    <section aria-labelledby="menu-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 id="menu-title" className="title">Your menu</h2>
        <div className="flex flex-wrap gap-2">
          {menuScan && (
            <button type="button" className="btn-outline" onClick={() => setDialog({ kind: 'scan' })}>
              <Camera className="h-4 w-4" aria-hidden="true" /> Scan menu card
            </button>
          )}
          <button type="button" className="btn-primary" onClick={() => setDialog({ kind: 'category', category: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add category
          </button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="panel py-14 text-center">
          <UtensilsCrossed className="mx-auto h-8 w-8 text-ink-soft" aria-hidden="true" />
          <p className="mt-3 font-semibold">Start with a category</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-soft">Add one such as Starters or Drinks, then add dishes inside it.</p>
          {menuScan && (
            <>
              <p className="mx-auto mt-6 max-w-xs text-sm text-ink-soft">Have a printed menu? Take photos and add every dish at once.</p>
              <button type="button" className="btn-primary mt-3" onClick={() => setDialog({ kind: 'scan' })}>
                <Camera className="h-4 w-4" aria-hidden="true" /> Scan menu card
              </button>
            </>
          )}
        </div>
      )}

      <SortableList items={categories} onReorder={moveCategories} className="space-y-8">
        {(category, categoryHandle) => {
          const dishes = items.filter((i) => i.category_id === category.id);
          const open = !closed[category.id];
          return (
            <div className="panel">
              <div className="flex items-center gap-1 py-2">
                {categoryHandle}
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setClosed((c) => ({ ...c, [category.id]: open }))}
                  className="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
                  <span className="display min-w-0 break-words text-2xl">{category.name}</span>
                  <span className="shrink-0 text-sm text-ink-soft">{dishes.length} {dishes.length === 1 ? 'dish' : 'dishes'}</span>
                </button>
                <button type="button" aria-label={`Rename ${category.name}`} className={iconButton} onClick={() => setDialog({ kind: 'category', category })}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" aria-label={`Delete ${category.name}`} className={iconButton} onClick={() => setDialog({ kind: 'delete-category', category })}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {open && (
                <div className="border-t border-line">
                  <SortableList items={dishes} onReorder={(next) => moveItems(category.id, next)} className="divide-y divide-line">
                    {(item, handle) => (
                      <DishRow
                        item={item}
                        handle={handle}
                        onToggle={(field) => toggle(item, field)}
                        onEdit={() => setDialog({ kind: 'item', item, categoryId: category.id })}
                        onDelete={() => setDialog({ kind: 'delete-item', item })}
                      />
                    )}
                  </SortableList>
                  <button
                    type="button"
                    onClick={() => setDialog({ kind: 'item', item: null, categoryId: category.id })}
                    className="flex min-h-[3.25rem] w-full items-center gap-2 border-t border-line px-2 text-left text-sm font-semibold text-ink hover:bg-canvas"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /> Add dish to {category.name}
                  </button>
                </div>
              )}
            </div>
          );
        }}
      </SortableList>

      {dialog?.kind === 'scan' && (
        <MenuScan
          restaurantId={restaurantId}
          existing={categories}
          existingItems={items}
          onClose={close}
          onImported={(added) => {
            setCategories((list) => [...list, ...added.categories]);
            setItems((list) => [...list, ...added.items]);
            close();
            toast(`${added.items.length} ${added.items.length === 1 ? 'dish' : 'dishes'} added. Your menu is updated.`);
          }}
        />
      )}
      {dialog?.kind === 'category' && (
        <CategoryForm
          restaurantId={restaurantId}
          category={dialog.category}
          onClose={close}
          onSaved={(saved) => {
            setCategories((list) => (list.some((c) => c.id === saved.id) ? list.map((c) => (c.id === saved.id ? saved : c)) : [...list, saved]));
            close();
            toast('Category saved');
          }}
        />
      )}
      {dialog?.kind === 'item' && (
        <ItemForm
          restaurantId={restaurantId}
          categories={categories}
          categoryId={dialog.categoryId}
          item={dialog.item}
          onClose={close}
          onSaved={(saved) => {
            setItems((list) => {
              const old = list.find((i) => i.id === saved.id);
              return old?.category_id === saved.category_id
                ? list.map((i) => (i.id === saved.id ? saved : i))
                : [...list.filter((i) => i.id !== saved.id), saved];
            });
            close();
            toast('Dish saved. Your menu is updated.');
          }}
        />
      )}
      {dialog?.kind === 'delete-category' && (
        <ConfirmModal
          title={`Delete ${dialog.category.name}?`}
          body={`This also deletes every dish inside it (${items.filter((i) => i.category_id === dialog.category.id).length}). It cannot be undone.`}
          action="Delete category"
          onClose={close}
          onConfirm={async () => {
            const { id } = dialog.category;
            const result = await deleteCategory({ restaurantId, id });
            if (!result.ok) return toast(result.error, true);
            setCategories((list) => list.filter((c) => c.id !== id));
            setItems((list) => list.filter((i) => i.category_id !== id));
            toast('Category deleted');
          }}
        />
      )}
      {dialog?.kind === 'delete-item' && (
        <ConfirmModal
          title={`Delete ${dialog.item.name}?`}
          body="It will disappear from your menu. If it is only unavailable today, mark it sold out instead."
          action="Delete dish"
          onClose={close}
          onConfirm={async () => {
            const { id } = dialog.item;
            const result = await deleteItem({ restaurantId, id });
            if (!result.ok) return toast(result.error, true);
            setItems((list) => list.filter((i) => i.id !== id));
            toast('Dish deleted');
          }}
        />
      )}
    </section>
  );
}

type DishRowProps = {
  item: Item;
  handle: React.ReactNode;
  onToggle: (field: 'is_available' | 'is_special') => void;
  onEdit: () => void;
  onDelete: () => void;
};

function DishRow({ item, handle, onToggle, onEdit, onDelete }: DishRowProps) {
  const off = 'text-ink-soft hover:bg-mist';
  const toggleButton = 'flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors sm:min-w-[8.75rem]';
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 bg-white py-3">
        {handle}
        {item.image_url && (
          <Image src={item.image_url} alt="" width={48} height={48} className={`h-12 w-12 shrink-0 object-cover ${item.is_available ? '' : 'opacity-50 grayscale'}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-start gap-1.5 text-sm font-semibold leading-snug">
            <DietMark veg={item.is_veg} className="mt-0.5 h-3.5 w-3.5" />
            <span className="min-w-0 break-words">{item.name}</span>
          </p>
          <p className="mt-0.5 text-sm tabular-nums text-ink-soft">{rupees(item.price)}</p>
        </div>
      <div className="order-last grid w-full grid-cols-2 gap-2 sm:order-none sm:flex sm:w-auto sm:gap-1">
        <button
          type="button"
          aria-pressed={!item.is_available}
          aria-label={`Sold out: ${item.name}`}
          onClick={() => onToggle('is_available')}
          className={`${toggleButton} ${item.is_available ? off : 'bg-ink text-white'}`}
        >
          {item.is_available ? 'Mark sold out' : 'Sold out'}
        </button>
        <button
          type="button"
          aria-pressed={item.is_special}
          aria-label={`Today’s special: ${item.name}`}
          onClick={() => onToggle('is_special')}
          className={`${toggleButton} ${item.is_special ? 'bg-accent text-ink' : off}`}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" /> {item.is_special ? 'Special' : 'Make special'}
        </button>
      </div>
        <button type="button" aria-label={`Edit ${item.name}`} className={iconButton} onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </button>
        <button type="button" aria-label={`Delete ${item.name}`} className={iconButton} onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
        </button>
    </div>
  );
}

type CategoryFormProps = {
  restaurantId: string;
  category: Category | null;
  onSaved: (category: Category) => void;
  onClose: () => void;
};

function CategoryForm({ restaurantId, category, onSaved, onClose }: CategoryFormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name') ?? '');
    setBusy(true);
    const result = await saveCategory({ restaurantId, id: category?.id, name });
    if (result.ok) return onSaved(result.data);
    setError(result.error);
    setBusy(false);
  };
  return (
    <Modal title={category ? 'Rename category' : 'Add category'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="category-name" className="label">Category name</label>
          <input id="category-name" name="name" required maxLength={60} autoFocus defaultValue={category?.name} placeholder="Starters" className="field" />
        </div>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save category'}</button>
      </form>
    </Modal>
  );
}
