'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { UserError, requireSuperAdmin, runAction } from '@/lib/auth';
import { get, run, transaction } from '@/lib/db';
import { listTestimonials } from '@/lib/testimonials';
import type { ActionResult, Testimonial } from '@/lib/types';
import {
  MAX_TESTIMONIALS, adminIdSchema, testimonialReorderSchema, testimonialSchema, testimonialVisibilitySchema,
  type TestimonialInput,
} from '@/lib/validation';

// Every action returns the whole list, so the admin panel always shows what the landing page will.

/** The landing page is cached. This rebuilds it on the next visit, so a change shows straight away. */
const publish = () => revalidatePath('/');
const missing = () => new UserError('This testimonial no longer exists. Reload the page.');

/** Adds a quote at the end of the list, or changes one. */
export async function saveTestimonial(input: TestimonialInput): Promise<ActionResult<Testimonial[]>> {
  return runAction(async () => {
    await requireSuperAdmin();
    const { id, ...fields } = testimonialSchema.parse(input);
    transaction(() => {
      if (id) {
        const changed = run(
          `update testimonials set quote = :quote, name = :name, place = :place, is_visible = :is_visible, updated_at = :now
           where id = :id`,
          { id, ...fields, now: new Date().toISOString() },
        );
        if (!changed) throw missing();
        return;
      }
      const count = get<{ n: number }>('select count(*) as n from testimonials')?.n ?? 0;
      if (count >= MAX_TESTIMONIALS) throw new UserError(`You can keep at most ${MAX_TESTIMONIALS} testimonials. Delete one first.`);
      run(
        `insert into testimonials (id, quote, name, place, is_visible, sort_order)
         values (:id, :quote, :name, :place, :is_visible, (select coalesce(max(sort_order), 0) + 1 from testimonials))`,
        { id: randomUUID(), ...fields },
      );
    });
    publish();
    return listTestimonials();
  });
}

export async function setTestimonialVisible(input: { id: string; is_visible: boolean }): Promise<ActionResult<Testimonial[]>> {
  return runAction(async () => {
    await requireSuperAdmin();
    const { id, is_visible } = testimonialVisibilitySchema.parse(input);
    if (!run('update testimonials set is_visible = :is_visible, updated_at = :now where id = :id', { id, is_visible, now: new Date().toISOString() }))
      throw missing();
    publish();
    return listTestimonials();
  });
}

export async function deleteTestimonial(input: { id: string }): Promise<ActionResult<Testimonial[]>> {
  return runAction(async () => {
    await requireSuperAdmin();
    const { id } = adminIdSchema.parse(input);
    if (!run('delete from testimonials where id = :id', { id })) throw missing();
    publish();
    return listTestimonials();
  });
}

/** Saves a new order. ids must list every testimonial once. */
export async function reorderTestimonials(input: { ids: string[] }): Promise<ActionResult<Testimonial[]>> {
  return runAction(async () => {
    await requireSuperAdmin();
    const { ids } = testimonialReorderSchema.parse(input);
    transaction(() => {
      const current = listTestimonials().map((t) => t.id);
      if (ids.length !== current.length || new Set(ids).size !== ids.length || !ids.every((i) => current.includes(i)))
        throw new UserError('The list was changed in another window. Reload the page and try again.');
      ids.forEach((id, position) => run('update testimonials set sort_order = :position where id = :id', { id, position }));
    });
    publish();
    return listTestimonials();
  });
}
