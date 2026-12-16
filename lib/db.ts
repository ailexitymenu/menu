import 'server-only';
import type { Database } from 'better-sqlite3';
import { openDatabase } from './open-db.mjs';
import type { Category, Item, Restaurant } from './types';

type Value = string | number | boolean | null;
type Params = Record<string, Value>;

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as typeof globalThis & { menuDb?: Database };
const db = () => (store.menuDb ??= openDatabase());

/** SQLite has no boolean type. */
const bind = (params: Params) =>
  Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'boolean' ? Number(v) : v]));

export const all = <T>(sql: string, params: Params = {}) => db().prepare(sql).all(bind(params)) as T[];
export const get = <T>(sql: string, params: Params = {}) => db().prepare(sql).get(bind(params)) as T | undefined;
/** Returns the number of rows changed. */
export const run = (sql: string, params: Params = {}) => db().prepare(sql).run(bind(params)).changes;
export const transaction = <T>(body: () => T): T => db().transaction(body).immediate();

type Stored<T> = { [K in keyof T]: T[K] extends boolean ? number : T[K] };

export function getRestaurant(id: string): Restaurant | null {
  const row = get<Stored<Restaurant>>('select * from restaurants where id = :id', { id });
  return row ? { ...row, setup_paid: row.setup_paid === 1 } : null;
}

export const listCategories = (restaurantId: string) =>
  all<Category>('select * from categories where restaurant_id = :restaurantId order by sort_order, rowid', { restaurantId });

const toItem = (row: Stored<Item>): Item => ({
  ...row,
  is_veg: row.is_veg === 1,
  is_available: row.is_available === 1,
  is_special: row.is_special === 1,
});

export const listItems = (restaurantId: string) =>
  all<Stored<Item>>('select * from items where restaurant_id = :restaurantId order by sort_order, rowid', { restaurantId }).map(toItem);

export function getItem(restaurantId: string, id: string): Item | null {
  const row = get<Stored<Item>>('select * from items where id = :id and restaurant_id = :restaurantId', { id, restaurantId });
  return row ? toItem(row) : null;
}
