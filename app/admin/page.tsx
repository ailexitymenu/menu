import type { Metadata } from 'next';
import { LogOut } from 'lucide-react';
import { redirect } from 'next/navigation';
import { logout } from '@/app/login/actions';
import { CreateRestaurant } from '@/components/admin/create-restaurant';
import { GeminiSettings } from '@/components/admin/gemini-settings';
import { RestaurantTable, type AdminRow } from '@/components/admin/restaurant-table';
import { TestimonialsManager } from '@/components/admin/testimonials-manager';
import { Logo } from '@/components/logo';
import { ToastProvider } from '@/components/ui/toast';
import { getViewer, isSuperAdmin } from '@/lib/auth';
import { all } from '@/lib/db';
import { count, rupees } from '@/lib/format';
import { geminiSettingsView } from '@/lib/menu-scan';
import { PRICES } from '@/lib/site';
import { listTestimonials } from '@/lib/testimonials';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Lifetime covers setup, so a lifetime restaurant counts once rather than setup plus lifetime. */
const revenue = (r: AdminRow) =>
  (r.plan === 'lifetime' ? PRICES.lifetime : r.setup_paid ? PRICES.setup : 0) + r.renewals_paid * PRICES.yearly;

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (viewer.role !== 'admin') redirect('/dashboard');

  const rows = all<Omit<AdminRow, 'setup_paid' | 'has_owner'> & { setup_paid: number; has_owner: number }>(
    `select r.id, r.slug, r.name, r.plan, r.status, r.setup_paid, r.renewal_date, r.renewals_paid,
            (select count(*) from scans s where s.restaurant_id = r.id) as scans,
            exists (select 1 from users u where u.restaurant_id = r.id and u.role = 'owner') as has_owner
     from restaurants r order by r.created_at desc, r.rowid desc`,
  ).map((r): AdminRow => ({ ...r, setup_paid: r.setup_paid === 1, has_owner: r.has_owner === 1 }));
  const totals = [
    { label: 'Restaurants', value: count(rows.length) },
    { label: 'Active', value: count(rows.filter((r) => r.status === 'active').length) },
    { label: 'Scans', value: count(rows.reduce((n, r) => n + r.scans, 0)) },
    { label: 'Estimated revenue', value: rupees(rows.reduce((n, r) => n + revenue(r), 0)) },
  ];

  return (
    <ToastProvider>
      <header className="mx-auto max-w-6xl px-4 pt-3">
        <div className="bar">
          <h1 className="flex items-center gap-2 text-xl leading-none"><Logo /> <span className="text-ink-soft">Admin</span></h1>
          <form action={logout}>
            <button type="submit" aria-label="Sign out" className="grid h-11 w-11 place-items-center rounded-full hover:bg-mist">
              <LogOut className="h-5 w-5" />
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-16 px-4 pb-24 pt-10">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {totals.map((t, i) => (
            <div key={t.label} className="panel pt-3">
              <dt className="text-sm text-ink-soft">{t.label}</dt>
              <dd className={`display mt-3 text-5xl tabular-nums sm:text-7xl ${i === totals.length - 1 ? 'text-accent' : ''}`}>{t.value}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="restaurants-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="restaurants-title" className="title">Restaurants</h2>
            <CreateRestaurant />
          </div>
          <RestaurantTable rows={rows} />
        </section>
        {isSuperAdmin(viewer) && (
          <>
            <TestimonialsManager initial={listTestimonials()} />
            <GeminiSettings initial={geminiSettingsView()} />
          </>
        )}
      </main>
    </ToastProvider>
  );
}
