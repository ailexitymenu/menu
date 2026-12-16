'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { createRestaurant, type Credentials } from '@/app/admin/actions';
import { SITE_URL } from '@/lib/env';
import { slugify } from '@/lib/format';
import type { Plan } from '@/lib/types';
import { Modal } from '../ui/modal';
import { CredentialsModal } from './credentials-modal';

export function CreateRestaurant() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" /> Add restaurant
      </button>
      {open && <CreateDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Credentials | null>(null);

  if (created) return <CredentialsModal title={`${created.name} is ready`} details={created} onClose={onClose} />;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = await createRestaurant({
      name,
      slug: slug ?? slugify(name),
      email: String(form.get('email') ?? ''),
      plan: form.get('plan') as Plan,
    });
    setBusy(false);
    if (result.ok) setCreated(result.data);
    else setError(result.error);
  };

  return (
    <Modal title="Add restaurant" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="r-name" className="label">Restaurant name</label>
          <input id="r-name" required maxLength={80} autoFocus value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="r-slug" className="label">Menu link</label>
          <input
            id="r-slug"
            required
            maxLength={60}
            value={slug ?? slugify(name)}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            aria-describedby="r-slug-hint"
            className="field"
          />
          <p id="r-slug-hint" className="mt-1 break-all text-sm text-ink-soft">
            {SITE_URL}/m/{slug ?? slugify(name)}. This cannot be changed here once QR codes are printed.
          </p>
        </div>
        <div>
          <label htmlFor="r-email" className="label">Owner email</label>
          <input id="r-email" name="email" type="email" required autoComplete="off" className="field" />
        </div>
        <div>
          <label htmlFor="r-plan" className="label">Plan</label>
          <select id="r-plan" name="plan" className="field">
            <option value="yearly">Yearly</option>
            <option value="lifetime">Lifetime</option>
          </select>
        </div>
        {error && <p role="alert" className="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Creating…' : 'Create restaurant'}</button>
      </form>
    </Modal>
  );
}
