'use client';

import { ExternalLink, MessageSquareText, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteFeedback } from '@/app/dashboard/actions';
import { withBase } from '@/lib/env';
import { formatDate } from '@/lib/format';
import type { FeedbackNote } from '@/lib/types';
import { ConfirmModal } from '../ui/modal';
import { useToast } from '../ui/toast';

type Props = {
  restaurantId: string;
  slug: string;
  notes: FeedbackNote[];
  setNotes: React.Dispatch<React.SetStateAction<FeedbackNote[]>>;
};

/** Guests' notes from the public feedback board. The owner can delete rude or spam notes. */
export function FeedbackPanel({ restaurantId, slug, notes, setNotes }: Props) {
  const toast = useToast();
  const [removing, setRemoving] = useState<FeedbackNote | null>(null);
  const average = notes.length ? notes.reduce((n, f) => n + f.rating, 0) / notes.length : null;

  return (
    <section aria-labelledby="feedback-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 id="feedback-title" className="title">Guest feedback</h2>
        <a href={withBase(`/m/${slug}/feedback`)} target="_blank" rel="noopener" className="btn-outline">
          <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open the board
        </a>
      </div>

      {average !== null && (
        <div className="panel mb-6 flex items-end gap-3 pt-3">
          <span className="display text-5xl tabular-nums">{average.toFixed(1)}</span>
          <p className="pb-1 text-sm text-ink-soft">average from {notes.length} {notes.length === 1 ? 'note' : 'notes'}</p>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="panel py-14 text-center">
          <MessageSquareText className="mx-auto h-8 w-8 text-ink-soft" aria-hidden="true" />
          <p className="mt-3 font-semibold">No feedback yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-soft">
            Guests reach the board from the Feedback board button on your menu. Their notes appear here and on the board.
          </p>
        </div>
      ) : (
        <ul className="panel divide-y divide-line">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start gap-3 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="flex gap-0.5" role="img" aria-label={`${note.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} aria-hidden="true" className={`h-3.5 w-3.5 ${n <= note.rating ? 'fill-ink text-ink' : 'text-ink/20'}`} />
                    ))}
                  </span>
                  <span className="break-words text-sm font-semibold">{note.name}</span>
                  <span className="text-xs text-ink-soft">{formatDate(note.created_at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft">{note.message}</p>
              </div>
              <button
                type="button"
                aria-label={`Delete the note from ${note.name}`}
                onClick={() => setRemoving(note)}
                className="grid h-11 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-mist"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {removing && (
        <ConfirmModal
          title="Delete this note?"
          body={`The note from ${removing.name} will be taken off your feedback board. It cannot be undone.`}
          action="Delete note"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            const { id } = removing;
            const result = await deleteFeedback({ restaurantId, id });
            if (!result.ok) return toast(result.error, true);
            setNotes((list) => list.filter((n) => n.id !== id));
            toast('Note deleted');
          }}
        />
      )}
    </section>
  );
}
