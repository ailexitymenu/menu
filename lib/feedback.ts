import 'server-only';
import { all, get } from './db';
import type { FeedbackNote, FeedbackSummary } from './types';

/** The board shows the newest notes first. 500 keeps one page light; older notes stay in the database. */
export const BOARD_LIMIT = 500;

export const listFeedback = (restaurantId: string, limit = BOARD_LIMIT) =>
  all<FeedbackNote>(
    `select id, name, rating, message, created_at from feedback
     where restaurant_id = :restaurantId order by created_at desc limit :limit`,
    { restaurantId, limit },
  );

export function feedbackSummary(restaurantId: string): FeedbackSummary {
  const row = get<{ count: number; average: number | null }>(
    'select count(*) as count, avg(rating) as average from feedback where restaurant_id = :restaurantId',
    { restaurantId },
  );
  return { count: row?.count ?? 0, average: row?.average == null ? null : Math.round(row.average * 10) / 10 };
}
