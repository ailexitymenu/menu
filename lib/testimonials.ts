import 'server-only';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { all } from './db';
import type { PublicTestimonial, Testimonial } from './types';

type Stored = Omit<Testimonial, 'is_visible'> & { is_visible: number };

/** Every quote, hidden ones included, in display order. For the admin panel. */
export const listTestimonials = (): Testimonial[] =>
  all<Stored>('select id, quote, name, place, is_visible, sort_order from testimonials order by sort_order, rowid').map(
    (row) => ({ ...row, is_visible: row.is_visible === 1 }),
  );

/**
 * The quotes shown on the landing page. Empty during `next build`, which never opens the database (in Docker the
 * data volume is not there yet). The cached page is rebuilt with the real quotes within a minute of the first visits
 * after a deploy, and straight away whenever the super admin changes one.
 */
export function listPublicTestimonials(): PublicTestimonial[] {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return [];
  return all<PublicTestimonial>('select id, quote, name, place from testimonials where is_visible = 1 order by sort_order, rowid');
}
