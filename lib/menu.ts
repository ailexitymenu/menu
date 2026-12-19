import 'server-only';
import { cache } from 'react';
import { get, listCategories, listItems } from './db';
import type { Menu, PublicRestaurant, Status } from './types';

export type RestaurantResult = { kind: 'ok'; restaurant: PublicRestaurant } | { kind: 'suspended' } | { kind: 'missing' };
export type MenuResult = { kind: 'ok'; menu: Menu } | { kind: 'suspended' } | { kind: 'missing' };

/** Selects only public columns, so plan and billing details never reach the page. */
export const getPublicRestaurant = cache((slug: string): RestaurantResult => {
  const row = get<PublicRestaurant & { status: Status }>(
    `select id, slug, name, tagline, logo_url, theme_color, phone, whatsapp, instagram,
            google_review_url, wifi_name, wifi_password, status
     from restaurants where slug = :slug`,
    { slug },
  );
  if (!row) return { kind: 'missing' };
  const { status, ...restaurant } = row;
  return status === 'suspended' ? { kind: 'suspended' } : { kind: 'ok', restaurant };
});

export const getMenu = cache((slug: string): MenuResult => {
  const result = getPublicRestaurant(slug);
  if (result.kind !== 'ok') return result;
  const { restaurant } = result;
  const items = listItems(restaurant.id);
  return {
    kind: 'ok',
    menu: {
      restaurant,
      categories: listCategories(restaurant.id)
        .map(({ id, name }) => ({ id, name, items: items.filter((i) => i.category_id === id) }))
        .filter((c) => c.items.length > 0),
    },
  };
});
