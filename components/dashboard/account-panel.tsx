'use client';

import { useRef, useState } from 'react';
import { changePassword } from '@/app/dashboard/actions';
import { count, formatDate } from '@/lib/format';
import type { Restaurant, ScanStats } from '@/lib/types';
import { useToast } from '../ui/toast';

type Props = { restaurant: Restaurant; stats: ScanStats; canChangePassword: boolean };

export function AccountPanel({ restaurant, stats, canChangePassword }: Props) {
  const tiles = [
    { label: 'Today', value: stats.today },
    { label: 'Last 7 days', value: stats.week },
    { label: 'All time', value: stats.total },
  ];
  const lifetime = restaurant.plan === 'lifetime';
  const rows = [
    { label: 'Plan', value: lifetime ? 'Lifetime' : 'Yearly' },
    {
      label: 'Renewal date',
      value: lifetime ? 'No renewal needed' : restaurant.renewal_date ? formatDate(restaurant.renewal_date) : 'Not set',
    },
    { label: 'Menu status', value: restaurant.status === 'active' ? 'Live' : 'Paused' },
  ];
  return (
    <div className="space-y-14">
      <section aria-labelledby="scans-title">
        <h2 id="scans-title" className="title mb-5">Menu scans</h2>
        <dl className="panel grid grid-cols-3">
          {tiles.map((t) => (
            <div key={t.label} className="pt-4">
              <dt className="text-xs text-ink-soft sm:text-sm">{t.label}</dt>
              <dd className="display mt-2 text-5xl tabular-nums sm:text-6xl">{count(t.value)}</dd>
            </div>
          ))}
        </dl>
        {stats.total === 0 && <p className="mt-2 text-sm text-ink-soft">Scans appear here once guests open your menu.</p>}
      </section>
      <section aria-labelledby="plan-title">
        <h2 id="plan-title" className="title mb-5">Your plan</h2>
        <dl className="panel divide-y divide-line">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-ink-soft">{r.label}</dt>
              <dd className="text-right font-semibold">{r.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {canChangePassword && <PasswordForm />}
    </div>
  );
}

function PasswordForm() {
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await changePassword({ password: String(new FormData(event.currentTarget).get('password') ?? '') });
    if (result.ok) {
      form.current?.reset();
      toast('Password changed');
    } else setError(result.error);
    setBusy(false);
  };
  return (
    <section aria-labelledby="password-title">
      <h2 id="password-title" className="title mb-5">Change password</h2>
      <form ref={form} onSubmit={submit} className="panel flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="new-password" className="label">New password (8 characters or more)</label>
          <input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className="field" />
          {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
        </div>
        <button type="submit" disabled={busy} className="btn-outline">{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </section>
  );
}
