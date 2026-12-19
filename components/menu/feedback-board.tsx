'use client';

import { Plus, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { postFeedback } from '@/app/m/[slug]/feedback/actions';
import type { FeedbackNote, FeedbackSummary } from '@/lib/types';
import { Modal } from '../ui/modal';

// Sticky-note papers and push-pin colours. Each note picks from these by its id, so it keeps its look.
const PAPERS = ['#FFF3A1', '#FFD5E1', '#CDE9FF', '#D8F4C7', '#FFE2BA'];
const PINS = ['#E5484D', '#3E63DD', '#2F9E62', '#F25623', '#8E4EC6'];
const LABELS = ['Tap a star', 'Poor', 'Could be better', 'Good', 'Very good', 'Loved it'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST = 5.5 * 60 * 60 * 1000;

const hash = (text: string) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Date in India, written by hand on the note: "12 Dec", with the year only when it is not this year. */
function noteDate(iso: string) {
  const d = new Date(Date.parse(iso) + IST);
  const thisYear = new Date(Date.now() + IST).getUTCFullYear();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${d.getUTCFullYear() === thisYear ? '' : ` ${d.getUTCFullYear()}`}`;
}

function Stars({ value, className }: { value: number; className: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true" className={`${className} ${n <= value ? 'fill-ink text-ink' : 'text-ink/25'}`} />
      ))}
    </span>
  );
}

function StickyNote({ note, fresh }: { note: FeedbackNote; fresh: boolean }) {
  const h = hash(note.id);
  const style = {
    '--tilt': `${((h % 9) - 4) * 0.8}deg`,
    transform: 'rotate(var(--tilt))',
    backgroundColor: PAPERS[h % PAPERS.length],
    backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.3), rgba(255,255,255,0) 30%, rgba(0,0,0,0.04))',
  } as React.CSSProperties;
  return (
    <article
      style={style}
      className={`relative flex min-h-[9.5rem] flex-col px-3.5 pb-2.5 pt-6 shadow-[0_1px_1px_rgba(0,0,0,0.12),0_14px_18px_-12px_rgba(0,0,0,0.6)] ${fresh ? 'animate-note-in' : ''}`}
    >
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1.5 h-3.5 w-3.5 -translate-x-1/2 rounded-full shadow-[0_2px_2px_rgba(0,0,0,0.4)]"
        style={{ background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.8) 0 1.5px, ${PINS[(h >> 4) % PINS.length]} 2.5px)` }}
      />
      <Stars value={note.rating} className="h-3.5 w-3.5" />
      <p className="mt-1.5 flex-1 whitespace-pre-line break-words font-hand text-[1.35rem] font-medium leading-[1.12] text-ink">
        {note.message}
      </p>
      <p className="mt-2 break-words text-right font-hand text-lg font-bold leading-tight text-ink/80">— {note.name}</p>
      <p className="text-right text-[0.6875rem] text-ink/50" suppressHydrationWarning>{noteDate(note.created_at)}</p>
    </article>
  );
}

const ROW = 4; // px: the grid's row height once the notes are measured

/**
 * Packs notes of different lengths together like on a real board, without the gaps a plain grid leaves under
 * short notes. Each note spans as many 4px rows as it is tall, so the grid still fills left to right and the
 * newest notes stay at the top (CSS columns would fill top to bottom instead). Until this runs, the list is an
 * ordinary grid.
 */
function useMasonry(list: React.RefObject<HTMLUListElement>, notes: FeedbackNote[]) {
  useEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const items = [...ul.children] as HTMLElement[];
    // Fires once at the start and again when a note changes size: the font loading, or a new screen width.
    const observer = new ResizeObserver(() => {
      for (const li of items) li.style.gridRowEnd = `span ${Math.ceil(li.offsetHeight / ROW)}`;
      ul.dataset.masonry = '';
    });
    items.forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, [list, notes]);
}

type Props = { slug: string; initialNotes: FeedbackNote[]; initialSummary: FeedbackSummary };

/** A long cork board of guests' notes, with a + button to pin a new one. */
export function FeedbackBoard({ slug, initialNotes, initialSummary }: Props) {
  const [notes, setNotes] = useState(initialNotes);
  const [summary, setSummary] = useState(initialSummary);
  const [writing, setWriting] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const board = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useMasonry(list, notes);

  const pinned = (note: FeedbackNote) => {
    setNotes((list) => [note, ...list]);
    setSummary(({ count, average }) => ({
      count: count + 1,
      average: Math.round((((average ?? 0) * count + note.rating) / (count + 1)) * 10) / 10,
    }));
    setFresh(note.id);
    setWriting(false);
    requestAnimationFrame(() => board.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <>
      {summary.count > 0 && summary.average !== null && (
        <div className="mx-auto max-w-5xl px-4">
          <div className="mt-7 flex items-end gap-3 border-t border-ink pt-3">
            <span className="display text-5xl tabular-nums">{summary.average.toFixed(1)}</span>
            <div className="pb-1">
              <span className="flex gap-0.5" role="img" aria-label={`Average ${summary.average.toFixed(1)} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    aria-hidden="true"
                    className={`h-4 w-4 ${n <= Math.round(summary.average ?? 0) ? 'fill-[color:var(--theme-display)] text-[color:var(--theme-display)]' : 'text-ink/20'}`}
                  />
                ))}
              </span>
              <p className="mt-0.5 text-xs text-ink-soft">{summary.count} {summary.count === 1 ? 'note' : 'notes'} from guests</p>
            </div>
          </div>
        </div>
      )}

      <section ref={board} aria-label="Feedback board" className="mx-auto mt-6 max-w-5xl scroll-mt-3 px-2 pb-28 sm:px-4">
        <div className="corkboard min-h-[78vh] px-3 py-8 sm:px-8 sm:py-10">
          {notes.length === 0 ? (
            <div className="mx-auto max-w-[15rem] pt-10">
              <StickyNote
                fresh={false}
                note={{ id: 'empty', name: 'The team', rating: 5, message: 'No notes yet. Be the first! Tap + to pin your feedback.', created_at: new Date().toISOString() }}
              />
            </div>
          ) : (
            <ul
              ref={list}
              className="grid grid-cols-2 items-start gap-x-3 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 data-[masonry]:auto-rows-[4px]"
            >
              {notes.map((note) => (
                <li key={note.id} className="pb-8 sm:pb-10">
                  <StickyNote note={note} fresh={note.id === fresh} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <button
        type="button"
        onClick={() => setWriting(true)}
        aria-label="Leave feedback"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        className="fixed bottom-5 right-5 z-20 grid h-14 w-14 place-items-center rounded-full bg-ink text-white shadow-[0_12px_24px_-8px_rgba(0,0,0,0.6)] transition-transform hover:scale-105 hover:bg-ink-hover sm:bottom-8 sm:right-8"
      >
        <Plus className="h-7 w-7" aria-hidden="true" />
      </button>

      {writing && <FeedbackForm slug={slug} onClose={() => setWriting(false)} onPosted={pinned} />}
    </>
  );
}

type FormProps = { slug: string; onClose: () => void; onPosted: (note: FeedbackNote) => void };

function FeedbackForm({ slug, onClose, onPosted }: FormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!rating) return setError('Tap a star to rate your visit.');
    setError(null);
    setBusy(true);
    const result = await postFeedback({
      slug,
      rating,
      message,
      name: String(data.get('name') ?? ''),
      website: String(data.get('website') ?? ''),
    });
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    onPosted(result.data);
  };

  const shown = hover || rating;
  return (
    <Modal title="Leave feedback" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <fieldset>
          <legend className="label">How was your visit?</legend>
          <div className="-ml-1 flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <label
                key={n}
                onMouseEnter={() => setHover(n)}
                className="cursor-pointer rounded-full p-1 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-deep"
              >
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                <Star
                  aria-hidden="true"
                  className={`h-9 w-9 transition-colors ${n <= shown ? 'fill-[color:var(--theme-display)] text-[color:var(--theme-display)]' : 'text-ink/25'}`}
                />
                <span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span>
              </label>
            ))}
          </div>
          <p className="mt-1 text-sm text-ink-soft" aria-hidden="true">{LABELS[shown]}</p>
        </fieldset>

        <div>
          <label htmlFor="fb-name" className="label">Your name</label>
          <input id="fb-name" name="name" required maxLength={40} autoComplete="given-name" placeholder="Riya" className="field" />
        </div>

        <div>
          <label htmlFor="fb-message" className="label">Your feedback</label>
          <textarea
            id="fb-message"
            required
            maxLength={300}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What did you enjoy? What could be better?"
            className="field resize-none"
          />
          <p className="mt-1 text-right text-xs tabular-nums text-ink-soft">{message.length}/300</p>
        </div>

        {/* Hidden from people; bots that fill every field reveal themselves. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="fb-website">Website</label>
          <input id="fb-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <p className="text-xs text-ink-soft">Your name and note will be shown on this board.</p>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Pinning…' : 'Pin it to the board'}</button>
      </form>
    </Modal>
  );
}
