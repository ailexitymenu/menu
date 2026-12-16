'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { UserError, endSessions, requireAdmin, runAction } from '@/lib/auth';
import { get, getRestaurant, run, transaction } from '@/lib/db';
import { DEFAULT_THEME } from '@/lib/color';
import { addYears, todayIST } from '@/lib/format';
import { hashPassword, temporaryPassword } from '@/lib/password.mjs';
import type { ActionResult } from '@/lib/types';
import {
  adminIdSchema, adminPatchSchema, createRestaurantSchema, type AdminPatch, type CreateRestaurantInput,
} from '@/lib/validation';

export type Credentials = { name: string; slug: string; email: string; password: string };

export async function createRestaurant(input: CreateRestaurantInput): Promise<ActionResult<Credentials>> {
  return runAction(async () => {
    await requireAdmin();
    const { name, slug, email, plan } = createRestaurantSchema.parse(input);
    const password = temporaryPassword();
    const hash = await hashPassword(password);

    transaction(() => {
      if (get('select 1 from restaurants where slug = :slug', { slug }))
        throw new UserError('That link is already used. Choose another one.');
      if (get('select 1 from users where email = :email', { email }))
        throw new UserError('That email already has an account. Use a different owner email.');
      const id = randomUUID();
      run('insert into restaurants (id, name, slug, theme_color, plan, renewal_date) values (:id, :name, :slug, :theme, :plan, :renewal)', {
        id, name, slug, theme: DEFAULT_THEME, plan, renewal: plan === 'yearly' ? addYears(todayIST(), 1) : null,
      });
      run("insert into users (id, email, password_hash, role, restaurant_id) values (:userId, :email, :hash, 'owner', :id)", {
        userId: randomUUID(), email, hash, id,
      });
    });

    revalidatePath('/admin');
    revalidatePath(`/m/${slug}`); // Clears a cached "not found" page
    return { name, slug, email, password };
  });
}

/** Gives the owner a new temporary password and signs them out everywhere. */
export async function resetOwnerPassword(input: { id: string }): Promise<ActionResult<Credentials>> {
  return runAction(async () => {
    await requireAdmin();
    const { id } = adminIdSchema.parse(input);
    const owner = get<{ userId: string; email: string; name: string; slug: string }>(
      `select u.id as userId, u.email, r.name, r.slug
       from users u join restaurants r on r.id = u.restaurant_id where r.id = :id and u.role = 'owner'`,
      { id },
    );
    if (!owner) throw new UserError('This restaurant has no owner account.');
    const password = temporaryPassword();
    run('update users set password_hash = :hash where id = :userId', { userId: owner.userId, hash: await hashPassword(password) });
    endSessions(owner.userId);
    return { name: owner.name, slug: owner.slug, email: owner.email, password };
  });
}

export async function updateRestaurant(input: { id: string; patch: AdminPatch }): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    const { id, patch } = adminPatchSchema.parse(input);
    const current = getRestaurant(id);
    if (!current) throw new UserError('This restaurant no longer exists.');
    const next = { ...current, ...patch };
    run(
      'update restaurants set plan = :plan, status = :status, setup_paid = :setup_paid, renewal_date = :renewal_date where id = :id',
      {
        id, plan: next.plan, status: next.status, setup_paid: next.setup_paid,
        renewal_date: next.renewal_date ?? (next.plan === 'yearly' ? addYears(todayIST(), 1) : null),
      },
    );
    revalidatePath(`/m/${current.slug}`);
    revalidatePath('/admin');
    return null;
  });
}

/** Records one paid renewal and moves the date forward a year. */
export async function renewRestaurant(input: { id: string }): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    const { id } = adminIdSchema.parse(input);
    const current = getRestaurant(id);
    if (!current) throw new UserError('This restaurant no longer exists.');
    run('update restaurants set renewal_date = :date, renewals_paid = renewals_paid + 1 where id = :id', {
      id, date: addYears(current.renewal_date ?? todayIST(), 1),
    });
    revalidatePath('/admin');
    return null;
  });
}
