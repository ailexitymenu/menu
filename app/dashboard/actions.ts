'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { UserError, endSessions, getViewer, requireRestaurantAccess, runAction } from '@/lib/auth';
import { all, get, getItem, getRestaurant, run, transaction } from '@/lib/db';
import { hashPassword } from '@/lib/password.mjs';
import { isAllowedImage, removeImages } from '@/lib/storage';
import type { ActionResult, Category, Item, Restaurant } from '@/lib/types';
import {
  categorySchema, deleteSchema, importSchema, itemSchema, passwordSchema, profileSchema, reorderSchema, toggleSchema,
  type ImportInput, type ItemInput, type ProfileInput,
} from '@/lib/validation';

// Every query below is also limited to the restaurant that open() checked.

const MISSING_ITEM = 'This dish no longer exists. Refresh the page.';
const MISSING_CATEGORY = 'This category no longer exists. Refresh the page.';

/** Checks access, then returns the restaurant and a function that refreshes its public menu. */
async function open(restaurantId: string) {
  await requireRestaurantAccess(restaurantId);
  const restaurant = getRestaurant(restaurantId);
  if (!restaurant) throw new UserError('This restaurant no longer exists.');
  return { restaurant, publish: () => revalidatePath(`/m/${restaurant.slug}`) };
}

function checkImage(url: string | null, restaurantId: string) {
  if (!isAllowedImage(url, restaurantId)) throw new UserError('Please upload the photo again.');
}

const nextItemOrder = (categoryId: string) =>
  get<{ n: number }>('select coalesce(max(sort_order), 0) + 1 as n from items where category_id = :categoryId', { categoryId })?.n ?? 1;

export async function saveCategory(
  input: { restaurantId: string; id?: string; name: string },
): Promise<ActionResult<Category>> {
  return runAction(async () => {
    const { restaurantId, id, name } = categorySchema.parse(input);
    const { publish } = await open(restaurantId);
    const saved = id
      ? get<Category>('update categories set name = :name where id = :id and restaurant_id = :restaurantId returning *', { id, name, restaurantId })
      : get<Category>(
          `insert into categories (id, restaurant_id, name, sort_order)
           values (:id, :restaurantId, :name,
             (select coalesce(max(sort_order), 0) + 1 from categories where restaurant_id = :restaurantId))
           returning *`,
          { id: randomUUID(), name, restaurantId },
        );
    if (!saved) throw new UserError(MISSING_CATEGORY);
    publish();
    return saved;
  });
}

export async function deleteCategory(input: { restaurantId: string; id: string }): Promise<ActionResult> {
  return runAction(async () => {
    const { restaurantId, id } = deleteSchema.parse(input);
    const { publish } = await open(restaurantId);
    const images = transaction(() => {
      const rows = all<{ image_url: string | null }>(
        'select image_url from items where category_id = :id and restaurant_id = :restaurantId', { id, restaurantId });
      run('delete from categories where id = :id and restaurant_id = :restaurantId', { id, restaurantId });
      return rows.map((r) => r.image_url);
    });
    publish();
    await removeImages(images, restaurantId);
    return null;
  });
}

async function reorder(table: 'categories' | 'items', input: { restaurantId: string; ids: string[] }): Promise<ActionResult> {
  return runAction(async () => {
    const { restaurantId, ids } = reorderSchema.parse(input);
    const { publish } = await open(restaurantId);
    const sql = `update ${table} set sort_order = :position where id = :id and restaurant_id = :restaurantId`;
    transaction(() => ids.forEach((id, i) => run(sql, { id, restaurantId, position: i + 1 })));
    publish();
    return null;
  });
}

export async function reorderCategories(input: { restaurantId: string; ids: string[] }): Promise<ActionResult> {
  return reorder('categories', input);
}

export async function reorderItems(input: { restaurantId: string; ids: string[] }): Promise<ActionResult> {
  return reorder('items', input);
}

export async function saveItem(input: ItemInput): Promise<ActionResult<Item>> {
  return runAction(async () => {
    const { restaurantId, id: existingId, ...fields } = itemSchema.parse(input);
    const { publish } = await open(restaurantId);
    checkImage(fields.image_url, restaurantId);
    const id = existingId ?? randomUUID();

    const { before, saved } = transaction(() => {
      const category = get('select 1 from categories where id = :id and restaurant_id = :restaurantId', { id: fields.category_id, restaurantId });
      if (!category) throw new UserError(MISSING_CATEGORY);
      const current = existingId ? getItem(restaurantId, existingId) : null;
      if (existingId && !current) throw new UserError(MISSING_ITEM);

      const stays = current?.category_id === fields.category_id;
      const values = { ...fields, id, restaurantId, sort_order: stays ? current.sort_order : nextItemOrder(fields.category_id) };
      run(
        current
          ? `update items set category_id = :category_id, name = :name, description = :description, price = :price, image_url = :image_url,
               is_veg = :is_veg, is_available = :is_available, is_special = :is_special, sort_order = :sort_order
             where id = :id and restaurant_id = :restaurantId`
          : `insert into items (id, category_id, restaurant_id, name, description, price, image_url, is_veg, is_available, is_special, sort_order)
             values (:id, :category_id, :restaurantId, :name, :description, :price, :image_url, :is_veg, :is_available, :is_special, :sort_order)`,
        values,
      );
      return { before: current, saved: getItem(restaurantId, id) };
    });
    if (!saved) throw new UserError(MISSING_ITEM);

    publish();
    if (before && before.image_url !== fields.image_url) await removeImages([before.image_url], restaurantId);
    return saved;
  });
}

/**
 * Adds dishes read from a printed menu in one go. A section whose name matches an existing
 * category (ignoring case) is added to it; any other section becomes a new category.
 */
export async function importMenu(input: ImportInput): Promise<ActionResult<{ categories: Category[]; items: Item[] }>> {
  return runAction(async () => {
    const { restaurantId, categories } = importSchema.parse(input);
    const { publish } = await open(restaurantId);

    const added = transaction(() => {
      const byName = new Map(
        all<Category>('select * from categories where restaurant_id = :restaurantId', { restaurantId })
          .map((c) => [c.name.trim().toLowerCase(), c]),
      );
      const newCategories: Category[] = [];
      const newItems: Item[] = [];
      for (const group of categories) {
        const key = group.name.toLowerCase();
        let category = byName.get(key);
        if (!category) {
          category = get<Category>(
            `insert into categories (id, restaurant_id, name, sort_order)
             values (:id, :restaurantId, :name,
               (select coalesce(max(sort_order), 0) + 1 from categories where restaurant_id = :restaurantId))
             returning *`,
            { id: randomUUID(), name: group.name, restaurantId },
          );
          if (!category) throw new Error('Category insert returned nothing');
          byName.set(key, category);
          newCategories.push(category);
        }
        let order = nextItemOrder(category.id);
        for (const item of group.items) {
          const id = randomUUID();
          run(
            `insert into items (id, category_id, restaurant_id, name, description, price, image_url, is_veg, is_available, is_special, sort_order)
             values (:id, :categoryId, :restaurantId, :name, :description, :price, null, :is_veg, 1, 0, :order)`,
            { ...item, id, categoryId: category.id, restaurantId, order: order++ },
          );
          const saved = getItem(restaurantId, id);
          if (saved) newItems.push(saved);
        }
      }
      return { categories: newCategories, items: newItems };
    });

    publish();
    return added;
  });
}

/** Takes a guest's note off the public feedback board. */
export async function deleteFeedback(input: { restaurantId: string; id: string }): Promise<ActionResult> {
  return runAction(async () => {
    const { restaurantId, id } = deleteSchema.parse(input);
    const { restaurant, publish } = await open(restaurantId);
    run('delete from feedback where id = :id and restaurant_id = :restaurantId', { id, restaurantId });
    revalidatePath(`/m/${restaurant.slug}/feedback`);
    publish();
    return null;
  });
}

export async function deleteItem(input: { restaurantId: string; id: string }): Promise<ActionResult> {
  return runAction(async () => {
    const { restaurantId, id } = deleteSchema.parse(input);
    const { publish } = await open(restaurantId);
    const deleted = get<{ image_url: string | null }>(
      'delete from items where id = :id and restaurant_id = :restaurantId returning image_url', { id, restaurantId });
    publish();
    if (deleted) await removeImages([deleted.image_url], restaurantId);
    return null;
  });
}

export async function toggleItem(
  input: { restaurantId: string; id: string; field: 'is_available' | 'is_special'; value: boolean },
): Promise<ActionResult> {
  return runAction(async () => {
    const { restaurantId, id, field, value } = toggleSchema.parse(input);
    const { publish } = await open(restaurantId);
    // `field` is safe to place in the query: the schema allows only these two column names.
    if (!run(`update items set ${field} = :value where id = :id and restaurant_id = :restaurantId`, { id, restaurantId, value }))
      throw new UserError(MISSING_ITEM);
    publish();
    return null;
  });
}

export async function saveProfile(input: ProfileInput): Promise<ActionResult<Restaurant>> {
  return runAction(async () => {
    const { restaurantId, ...fields } = profileSchema.parse(input);
    const { restaurant: before, publish } = await open(restaurantId);
    checkImage(fields.logo_url, restaurantId);
    // Plan, status, billing and the printed slug are left out on purpose: only admins change those.
    run(
      `update restaurants set name = :name, tagline = :tagline, logo_url = :logo_url, theme_color = :theme_color,
         phone = :phone, whatsapp = :whatsapp, instagram = :instagram, google_review_url = :google_review_url,
         wifi_name = :wifi_name, wifi_password = :wifi_password
       where id = :restaurantId`,
      { ...fields, restaurantId },
    );
    publish();
    if (before.logo_url !== fields.logo_url) await removeImages([before.logo_url], restaurantId);
    return { ...before, ...fields };
  });
}

export async function changePassword(input: { password: string }): Promise<ActionResult> {
  return runAction(async () => {
    const { password } = passwordSchema.parse(input);
    const viewer = await getViewer();
    if (!viewer) throw new UserError('Your session has ended. Please sign in again.');
    run('update users set password_hash = :hash where id = :id', { id: viewer.userId, hash: await hashPassword(password) });
    endSessions(viewer.userId, true);
    return null;
  });
}
