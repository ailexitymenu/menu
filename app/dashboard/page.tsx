import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { DashboardShell } from '@/components/dashboard/shell';
import { getViewer } from '@/lib/auth';
import { getRestaurant, listCategories, listItems } from '@/lib/db';
import { listFeedback } from '@/lib/feedback';
import { isScanConfigured } from '@/lib/menu-scan';
import { getScanStats } from '@/lib/stats';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: { r?: string | string[] } };

/** Owners see their own restaurant. Admins open any restaurant with ?r={id}. */
export default async function DashboardPage({ searchParams }: Props) {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  const isAdmin = viewer.role === 'admin';
  const requested = z.uuid().safeParse(searchParams.r);
  const id = isAdmin ? (requested.success ? requested.data : null) : viewer.restaurantId;
  if (!id) redirect('/admin');

  const restaurant = getRestaurant(id);
  if (!restaurant) redirect(isAdmin ? '/admin' : '/login');

  return (
    <DashboardShell
      key={id}
      restaurant={restaurant}
      categories={listCategories(id)}
      items={listItems(id)}
      stats={getScanStats(id)}
      asAdmin={isAdmin}
      menuScan={isScanConfigured()}
      feedback={listFeedback(id)}
    />
  );
}
