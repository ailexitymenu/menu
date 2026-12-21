'use client';

import { Store } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { renewRestaurant, resetOwnerPassword, updateRestaurant, type Credentials } from '@/app/admin/actions';
import { withBase } from '@/lib/env';
import { count, daysUntil } from '@/lib/format';
import type { ActionResult, Plan, Restaurant } from '@/lib/types';
import type { AdminPatch } from '@/lib/validation';
import { ConfirmModal } from '../ui/modal';
import { useToast } from '../ui/toast';
import { CredentialsModal } from './credentials-modal';

export type AdminRow = Pick<
  Restaurant,
  'id' | 'slug' | 'name' | 'plan' | 'status' | 'setup_paid' | 'renewal_date' | 'renewals_paid'
> & { scans: number; has_owner: boolean };

export function RestaurantTable({ rows }: { rows: AdminRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="panel py-14 text-center">
        <Store className="mx-auto h-8 w-8 text-ink-soft" aria-hidden="true" />
        <p className="mt-3 font-semibold">No restaurants yet</p>
        <p className="mt-1 text-sm text-ink-soft">Add your first one to create its menu and owner sign-in.</p>
      </div>
    );
  }
  return (
    <div className="panel overflow-x-auto [&_tr>:first-child]:pl-0" tabIndex={0} role="region" aria-label="Restaurants table">
      <table className="w-full min-w-[70rem] text-left text-sm">
        <thead className="border-b border-line text-ink-soft">
          <tr>
            {['Restaurant', 'Plan', 'Status', 'Renewal date', 'Scans', 'Setup paid', 'Actions'].map((h) => (
              <th key={h} scope="col" className={`px-4 py-3 font-medium ${h === 'Scans' ? 'text-right' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => <Row key={row.id} row={row} />)}
        </tbody>
      </table>
    </div>
  );
}

const smallButton = 'inline-flex min-h-[2.75rem] items-center whitespace-nowrap rounded-full px-3 font-semibold hover:bg-mist disabled:opacity-60';

function Row({ row }: { row: AdminRow }) {
  const toast = useToast();
  const [busy, startTransition] = useTransition();
  const [date, setDate] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [details, setDetails] = useState<Credentials | null>(null);

  const resetPassword = async () => {
    const result = await resetOwnerPassword({ id: row.id });
    if (result.ok) setDetails(result.data);
    else toast(result.error, true);
  };

  const run = (action: () => Promise<ActionResult>, done: string) =>
    startTransition(async () => {
      const result = await action();
      setDate(null);
      toast(result.ok ? done : result.error, !result.ok);
    });
  const patch = (change: AdminPatch, done: string) =>
    run(() => updateRestaurant({ id: row.id, patch: change }), `${row.name}: ${done}`);

  const active = row.status === 'active';
  const yearly = row.plan === 'yearly';
  const days = yearly && row.renewal_date ? daysUntil(row.renewal_date) : null;

  return (
    <tr className={`align-middle ${busy ? 'opacity-60' : ''}`} aria-busy={busy}>
      <th scope="row" className="max-w-[14rem] px-4 py-3 font-normal">
        <span className="block truncate font-semibold">{row.name}</span>
        <a href={withBase(`/m/${row.slug}`)} target="_blank" rel="noopener" className="block truncate text-ink underline">/m/{row.slug}</a>
      </th>
      <td className="px-4 py-3">
        <select
          aria-label={`Plan for ${row.name}`}
          value={row.plan}
          disabled={busy}
          onChange={(e) => patch({ plan: e.target.value as Plan }, 'plan changed')}
          className="min-h-[2.75rem] border-b border-line bg-white px-1"
        >
          <option value="yearly">Yearly</option>
          <option value="lifetime">Lifetime</option>
        </select>
      </td>
      <td className="px-4 py-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? 'bg-mist text-ink' : 'bg-accent text-ink'}`}>
          {active ? 'Active' : 'Suspended'}
        </span>
      </td>
      <td className="px-4 py-3">
        {yearly ? (
          <div className="flex items-center gap-1">
            <input
              type="date"
              aria-label={`Renewal date for ${row.name}`}
              value={date ?? row.renewal_date ?? ''}
              disabled={busy}
              onChange={(e) => setDate(e.target.value)}
              className={`min-h-[2.75rem] border-b bg-white px-1 ${days !== null && days <= 30 ? 'border-accent-deep text-accent-deep' : 'border-line'}`}
            />
            {date && date !== row.renewal_date ? (
              <button type="button" disabled={busy} className={`${smallButton} text-ink`} onClick={() => patch({ renewal_date: date }, 'renewal date saved')}>Save</button>
            ) : (
              <button
                type="button"
                disabled={busy}
                title="Records a paid renewal and adds one year"
                aria-label={`Renew ${row.name} for one year`}
                className={`${smallButton} text-ink`}
                onClick={() => run(() => renewRestaurant({ id: row.id }), `${row.name}: renewed for one year`)}
              >
                +1 year
              </button>
            )}
          </div>
        ) : (
          <span className="text-ink-soft">No renewal</span>
        )}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{count(row.scans)}</td>
      <td className="px-4 py-3">
        <label className="inline-flex min-h-[2.75rem] cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={row.setup_paid}
            disabled={busy}
            aria-label={`Setup paid for ${row.name}`}
            onChange={(e) => patch({ setup_paid: e.target.checked }, e.target.checked ? 'setup marked paid' : 'setup marked unpaid')}
            className="h-5 w-5 accent-ink"
          />
          {row.setup_paid ? 'Paid' : 'Not paid'}
        </label>
      </td>
      <td className="whitespace-nowrap px-2 py-3">
        <Link href={`/dashboard?r=${row.id}`} prefetch={false} className={`${smallButton} text-ink`}>Edit as owner</Link>
        <button
          type="button"
          disabled={busy}
          className={`${smallButton} ${active ? 'text-accent-deep' : 'text-ink'}`}
          onClick={() => patch({ status: active ? 'suspended' : 'active' }, active ? 'suspended' : 'activated')}
        >
          {active ? 'Suspend' : 'Activate'}
        </button>
        {row.has_owner && (
          <button type="button" disabled={busy} className={`${smallButton} text-ink-soft`} onClick={() => setResetting(true)}>
            New password
          </button>
        )}
        <div className="whitespace-normal">
          {resetting && (
            <ConfirmModal
              title={`New password for ${row.name}?`}
              body="The owner is signed out everywhere and the old password stops working."
              action="Create new password"
              busyLabel="Creating…"
              onConfirm={resetPassword}
              onClose={() => setResetting(false)}
            />
          )}
          {details && (
            <CredentialsModal title={`New password for ${details.name}`} details={details} onClose={() => setDetails(null)} />
          )}
        </div>
      </td>
    </tr>
  );
}
