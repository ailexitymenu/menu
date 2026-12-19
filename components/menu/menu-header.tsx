import { Phone, Star, StickyNote } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { telLink, waLink } from '@/lib/format';
import type { FeedbackSummary, MenuCategory, PublicRestaurant } from '@/lib/types';
import { WhatsAppIcon } from '../icons';

/**
 * The restaurant name in the site's two-tone headline style: black, then the
 * menu colour on the last word, closed with a full stop.
 */
export function BrandName({ name, className = '' }: { name: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  const last = words.pop() ?? '';
  const lead = words.join(' ');
  // A name that already ends in punctuation keeps its own.
  const stop = /[.!?]$/.test(last) ? '' : '.';
  const accent = 'text-[color:var(--theme-display)]';
  return (
    <span className={`display block break-words ${className}`}>
      {lead && <span className="block">{lead}</span>}
      {lead ? (
        <span className={`block ${accent}`}>{last}{stop && <span aria-hidden="true">{stop}</span>}</span>
      ) : (
        // One-word names stay black, so only the stop carries the colour.
        <span className="block">{last}{stop && <span aria-hidden="true" className={accent}>{stop}</span>}</span>
      )}
    </span>
  );
}

const action = 'btn min-h-[2.5rem] px-4 text-sm';

type HeaderProps = { restaurant: PublicRestaurant; categories: MenuCategory[]; feedback: FeedbackSummary };

export function MenuHeader({ restaurant: r, categories, feedback }: HeaderProps) {
  const items = categories.flatMap((c) => c.items);
  const veg = items.filter((i) => i.is_veg).length;
  const facts = [
    { value: String(items.length), label: items.length === 1 ? 'Dish' : 'Dishes' },
    { value: String(categories.length), label: categories.length === 1 ? 'Section' : 'Sections' },
    ...(veg === 0 ? [] : veg === items.length ? [{ value: '100%', label: 'Veg' }] : [{ value: String(veg), label: 'Veg' }]),
  ];

  return (
    <header className="mx-auto max-w-3xl px-4 pb-3 pt-4">
      {(r.logo_url || r.phone || r.whatsapp) && (
        <div className="flex min-h-[3.25rem] items-center justify-between gap-3">
          {r.logo_url ? (
            <Image src={r.logo_url} alt="" width={52} height={52} priority className="h-[3.25rem] w-[3.25rem] shrink-0 border border-line bg-white object-cover" />
          ) : (
            <span />
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {r.phone && (
              <a href={telLink(r.phone)} className={`${action} border border-ink/25 text-ink hover:bg-mist`}>
                <Phone className="h-4 w-4" aria-hidden="true" /> Call
              </a>
            )}
            {r.whatsapp && (
              <a href={waLink(r.whatsapp)} target="_blank" rel="noopener noreferrer" className={`${action} bg-ink text-white hover:bg-ink-hover`}>
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      <h1 className="mt-9 sm:mt-12">
        <BrandName name={r.name} className="text-[clamp(3.25rem,16vw,6rem)]" />
      </h1>
      {r.tagline && <p className="mt-4 max-w-md break-words text-[0.9375rem] leading-relaxed text-ink-soft">{r.tagline}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link href={`/m/${r.slug}/feedback`} className="btn min-h-[2.5rem] border border-ink/25 px-4 text-sm text-ink hover:bg-mist">
          <StickyNote className="h-4 w-4" aria-hidden="true" /> Feedback board
        </Link>
        <p className="flex items-center gap-1.5 text-sm text-ink-soft">
          {feedback.count > 0 && feedback.average !== null ? (
            <>
              <Star className="h-4 w-4 fill-[color:var(--theme-display)] text-[color:var(--theme-display)]" aria-hidden="true" />
              <span><span className="font-semibold text-ink">{feedback.average.toFixed(1)}</span> from {feedback.count} {feedback.count === 1 ? 'guest' : 'guests'}</span>
            </>
          ) : (
            'Be the first to leave a note'
          )}
        </p>
      </div>

      {items.length > 0 && (
        <dl className="mt-8 flex justify-between gap-4 border-t border-ink">
          {facts.map((f, i) => (
            <div
              key={f.label}
              className={`flex flex-col-reverse pt-3 ${i === 0 ? 'items-start' : i === facts.length - 1 ? 'items-end' : 'items-center'}`}
            >
              <dt className="text-xs font-medium text-ink-soft">{f.label}</dt>
              <dd className="display text-[1.75rem] tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}
