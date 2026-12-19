'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { UserError, runAction } from '@/lib/auth';
import { get } from '@/lib/db';
import { getPublicRestaurant } from '@/lib/menu';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import type { ActionResult, FeedbackNote } from '@/lib/types';
import { feedbackSchema, type FeedbackInput } from '@/lib/validation';

/** Pins a guest's note to the restaurant's public board. Anyone can post, so it is rate limited. */
export async function postFeedback(input: FeedbackInput): Promise<ActionResult<FeedbackNote>> {
  return runAction(async () => {
    const { slug, name, rating, message, website } = feedbackSchema.parse(input);
    const restaurant = getPublicRestaurant(slug);
    if (restaurant.kind !== 'ok') throw new UserError('This feedback board is not available.');

    // A filled hidden field means a bot: show it success, save nothing.
    if (website) return { id: randomUUID(), name, rating, message, created_at: new Date().toISOString() };

    if (!rateLimit(`feedback:${clientIp()}`, 5, 15 * 60_000))
      throw new UserError('You have pinned a few notes already. Please try again a little later.');
    if (!rateLimit(`feedback-board:${restaurant.restaurant.id}`, 120, 60 * 60_000))
      throw new UserError('The board is very busy right now. Please try again in a few minutes.');

    const note = get<FeedbackNote>(
      `insert into feedback (id, restaurant_id, name, rating, message)
       values (:id, :restaurantId, :name, :rating, :message)
       returning id, name, rating, message, created_at`,
      { id: randomUUID(), restaurantId: restaurant.restaurant.id, name, rating, message },
    );
    if (!note) throw new Error('Feedback insert returned nothing');
    revalidatePath(`/m/${slug}/feedback`);
    revalidatePath(`/m/${slug}`);
    return note;
  });
}
