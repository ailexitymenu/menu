'use client';

import { ExternalLink, MessageSquareQuote, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  deleteTestimonial, reorderTestimonials, saveTestimonial, setTestimonialVisible,
} from '@/app/admin/testimonial-actions';
import { withBase } from '@/lib/env';
import type { ActionResult, Testimonial } from '@/lib/types';
import { MAX_TESTIMONIALS } from '@/lib/validation';
import { ConfirmModal, Modal } from '../ui/modal';
import { SortableList } from '../ui/sortable-list';
import { useToast } from '../ui/toast';

const iconButton = 'grid h-11 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-mist';

/** Quotes for "What owners say" on the landing page. Shown only to the super admin; the actions check that again. */
export function TestimonialsManager({ initial }: { initial: Testimonial[] }) {
  const toast = useToast();
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<Testimonial | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Testimonial | null>(null);

  const shown = list.filter((t) => t.is_visible).length;
  const full = list.length >= MAX_TESTIMONIALS;

  /** Shows the change at once, then keeps the server's list, or puts the old one back if it failed. */
  const apply = async (optimistic: Testimonial[], action: Promise<ActionResult<Testimonial[]>>, done?: string) => {
    const previous = list;
    setList(optimistic);
    const result = await action;
    if (result.ok) {
      setList(result.data);
      if (done) toast(done);
    } else {
      setList(previous);
      toast(result.error, true);
    }
  };

  const toggle = (t: Testimonial) =>
    apply(
      list.map((x) => (x.id === t.id ? { ...x, is_visible: !t.is_visible } : x)),
      setTestimonialVisible({ id: t.id, is_visible: !t.is_visible }),
      t.is_visible ? `Quote from ${t.name} hidden` : `Quote from ${t.name} shown on the site`,
    );
  const move = (next: Testimonial[]) => apply(next, reorderTestimonials({ ids: next.map((t) => t.id) }));

  return (
    <section aria-labelledby="testimonials-admin-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="testimonials-admin-title" className="title">Testimonials</h2>
          <span className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">Super admin only</span>
        </div>
        <button type="button" className="btn-primary" disabled={full} onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add testimonial
        </button>
      </div>

      <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
        <span>
          Shown in &ldquo;What owners say&rdquo; on the home page, in this order. Drag to reorder.
          {list.length > 0 && ` ${shown} of ${list.length} shown.`}
          {full && ` That is the most you can keep.`}
        </span>
        <a href={withBase('/#testimonials')} target="_blank" rel="noopener" className="inline-flex min-h-[2.75rem] items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline">
          See it on the site <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </p>
      {list.length > 0 && shown === 0 && (
        <p className="note mb-4">Every testimonial is hidden, so the section does not appear on the home page.</p>
      )}

      {list.length === 0 ? (
        <div className="panel py-14 text-center">
          <MessageSquareQuote className="mx-auto h-8 w-8 text-ink-soft" aria-hidden="true" />
          <p className="mt-3 font-semibold">No testimonials yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
            The section stays off the home page until you add one. Use real quotes, with the owner&apos;s permission.
          </p>
        </div>
      ) : (
        <SortableList items={list} onReorder={move} className="panel divide-y divide-line">
          {(t, handle) => (
            <div className="flex flex-wrap items-start gap-x-2 gap-y-2 bg-white py-4 sm:flex-nowrap">
              {handle}
              <div className={`min-w-0 flex-1 pt-2 ${t.is_visible ? '' : 'text-ink-soft'}`}>
                <blockquote className="break-words leading-relaxed">&ldquo;{t.quote}&rdquo;</blockquote>
                <p className="mt-2 text-sm">
                  <span className="font-semibold">{t.name}</span>
                  {t.place && <span className="text-ink-soft"> · {t.place}</span>}
                </p>
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
                <button
                  type="button"
                  aria-pressed={t.is_visible}
                  aria-label={`Show on site: quote from ${t.name}`}
                  onClick={() => toggle(t)}
                  className={`flex min-h-[2.75rem] min-w-[6.5rem] items-center justify-center rounded-full px-4 text-sm font-medium transition-colors ${
                    t.is_visible ? 'bg-ink text-white' : 'text-ink-soft hover:bg-mist'
                  }`}
                >
                  {t.is_visible ? 'Shown' : 'Hidden'}
                </button>
                <button type="button" aria-label={`Edit quote from ${t.name}`} className={iconButton} onClick={() => setEditing(t)}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" aria-label={`Delete quote from ${t.name}`} className={iconButton} onClick={() => setDeleting(t)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </SortableList>
      )}

      {editing && (
        <TestimonialForm
          testimonial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(next) => {
            setList(next);
            toast(editing === 'new' ? 'Testimonial added' : 'Testimonial saved');
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmModal
          title="Delete this testimonial?"
          body={`The quote from ${deleting.name} will be removed from the site for good. To take it down for a while, hide it instead.`}
          action="Delete testimonial"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const result = await deleteTestimonial({ id: deleting.id });
            if (!result.ok) return toast(result.error, true);
            setList(result.data);
            toast('Testimonial deleted');
          }}
        />
      )}
    </section>
  );
}

type FormProps = {
  testimonial: Testimonial | null;
  onSaved: (list: Testimonial[]) => void;
  onClose: () => void;
};

function TestimonialForm({ testimonial, onSaved, onClose }: FormProps) {
  const [quote, setQuote] = useState(testimonial?.quote ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await saveTestimonial({
      id: testimonial?.id,
      quote,
      name: String(form.get('name') ?? ''),
      place: String(form.get('place') ?? ''),
      is_visible: form.get('is_visible') === 'on',
    });
    setBusy(false);
    if (result.ok) onSaved(result.data);
    else setError(result.error);
  };

  return (
    <Modal title={testimonial ? 'Edit testimonial' : 'Add testimonial'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="t-quote" className="label">Quote</label>
          <textarea
            id="t-quote"
            required
            autoFocus
            rows={5}
            maxLength={400}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            aria-describedby="t-quote-hint"
            className="field resize-y leading-relaxed"
          />
          <p id="t-quote-hint" className="mt-1 flex justify-between gap-3 text-sm text-ink-soft">
            <span>In the owner&apos;s words. Quotation marks are added for you.</span>
            <span className="tabular-nums">{quote.length}/400</span>
          </p>
        </div>
        <div>
          <label htmlFor="t-name" className="label">Owner name</label>
          <input id="t-name" name="name" required maxLength={60} defaultValue={testimonial?.name ?? ''} autoComplete="off" className="field" />
        </div>
        <div>
          <label htmlFor="t-place" className="label">Restaurant and city <span className="font-normal text-ink-soft">(optional)</span></label>
          <input
            id="t-place"
            name="place"
            maxLength={80}
            defaultValue={testimonial?.place ?? ''}
            placeholder="Spice Route, Pune"
            autoComplete="off"
            className="field"
          />
        </div>
        <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-3 text-sm font-medium">
          <input type="checkbox" name="is_visible" defaultChecked={testimonial?.is_visible ?? true} className="h-5 w-5 accent-ink" />
          Show on the home page
        </label>
        {error && <p role="alert" className="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? 'Saving…' : testimonial ? 'Save changes' : 'Add testimonial'}
        </button>
      </form>
    </Modal>
  );
}
