'use client';

import { ExternalLink, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { logout } from '@/app/login/actions';
import { withBase } from '@/lib/env';
import { daysUntil, formatDate } from '@/lib/format';
import { contactLink } from '@/lib/site';
import type { Category, FeedbackNote, Item, Restaurant, ScanStats } from '@/lib/types';
import { ToastProvider } from '../ui/toast';
import { AccountPanel } from './account-panel';
import { FeedbackPanel } from './feedback-panel';
import { MenuEditor } from './menu-editor';
import { ProfileForm } from './profile-form';
import { QrPanel } from './qr-panel';

const TABS = [
  { id: 'menu', label: 'Menu' },
  { id: 'profile', label: 'Details' },
  { id: 'qr', label: 'QR code' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'account', label: 'Scans' },
] as const;

type Props = {
  restaurant: Restaurant;
  categories: Category[];
  items: Item[];
  stats: ScanStats;
  asAdmin: boolean;
  /** Whether a Gemini key is set, so printed menus can be scanned. */
  menuScan: boolean;
  feedback: FeedbackNote[];
};

/** Local state is the source of truth after load; server actions confirm or roll back each change. */
export function DashboardShell(props: Props) {
  const { stats, asAdmin, menuScan } = props;
  const [restaurant, setRestaurant] = useState(props.restaurant);
  const [categories, setCategories] = useState(props.categories);
  const [items, setItems] = useState(props.items);
  const [feedback, setFeedback] = useState(props.feedback);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('menu');

  return (
    <ToastProvider>
      {asAdmin && (
        <div className="bg-accent px-4 py-2 text-sm font-medium text-ink">
          <p className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4">
            Editing {restaurant.name} as admin
            <Link href="/admin" className="py-1.5 font-semibold underline">Back to admin</Link>
          </p>
        </div>
      )}
      <header className="mx-auto max-w-3xl px-4 pt-3">
        <div className="bar">
          <h1 className="min-w-0 flex-1 display truncate pt-1 text-3xl sm:text-[2.75rem]">{restaurant.name}</h1>
          <a href={withBase(`/m/${restaurant.slug}`)} target="_blank" rel="noopener" className="btn-primary px-4">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> View menu
          </a>
          <form action={logout}>
            <button type="submit" aria-label="Sign out" className="grid h-11 w-11 place-items-center rounded-full hover:bg-mist">
              <LogOut className="h-5 w-5" />
            </button>
          </form>
        </div>
      </header>
      <nav aria-label="Dashboard" className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-5 px-4 sm:flex sm:gap-8">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className={`-mb-px flex min-h-[3rem] items-center justify-center border-b-2 text-sm font-medium transition-colors sm:text-[0.9375rem] ${
                tab === id ? 'border-accent text-ink' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-10">
        <StatusBanner restaurant={restaurant} />
        {tab === 'menu' && (
          <MenuEditor
            restaurantId={restaurant.id}
            categories={categories}
            items={items}
            setCategories={setCategories}
            setItems={setItems}
            menuScan={menuScan}
          />
        )}
        {tab === 'profile' && <ProfileForm restaurant={restaurant} onSaved={setRestaurant} />}
        {tab === 'qr' && <QrPanel restaurant={restaurant} />}
        {tab === 'feedback' && (
          <FeedbackPanel restaurantId={restaurant.id} slug={restaurant.slug} notes={feedback} setNotes={setFeedback} />
        )}
        {tab === 'account' && <AccountPanel restaurant={restaurant} stats={stats} canChangePassword={!asAdmin} />}
      </main>
    </ToastProvider>
  );
}

function StatusBanner({ restaurant: r }: { restaurant: Restaurant }) {
  let message: string | null = null;
  if (r.status === 'suspended') {
    message = 'Your menu is paused, so guests see a “temporarily unavailable” page.';
  } else if (r.plan === 'yearly' && r.renewal_date) {
    const days = daysUntil(r.renewal_date);
    if (days < 0) message = `Your renewal was due on ${formatDate(r.renewal_date)}. Renew to keep your menu live.`;
    else if (days === 0) message = 'Your renewal is due today.';
    else if (days <= 30) message = `Your renewal is due in ${days} ${days === 1 ? 'day' : 'days'}, on ${formatDate(r.renewal_date)}.`;
  }
  if (!message) return null;
  return (
    <div role="status" className="note mb-8 flex flex-wrap items-center justify-between gap-3">
      <p className="font-medium">{message}</p>
      <a href={contactLink(`Hi Ailexity, I would like to renew the menu for ${r.name}.`)} target="_blank" rel="noopener noreferrer" className="btn bg-accent-deep px-4 text-white">
        Message Ailexity
      </a>
    </div>
  );
}
