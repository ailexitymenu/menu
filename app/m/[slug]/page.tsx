import { Star, StickyNote } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InstagramIcon } from '@/components/icons';
import { MenuBrowser } from '@/components/menu/menu-browser';
import { MenuHeader } from '@/components/menu/menu-header';
import { ScanLogger } from '@/components/menu/scan-logger';
import { Unavailable } from '@/components/menu/unavailable';
import { WifiCard } from '@/components/menu/wifi-card';
import { themeVars } from '@/lib/color';
import { menuUrl, withBase } from '@/lib/env';
import { feedbackSummary } from '@/lib/feedback';
import { getMenu } from '@/lib/menu';

export const revalidate = 60;
// Menus are generated on first visit, then served from the ISR cache.
export const generateStaticParams = () => [];

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getMenu(params.slug);
  if (result.kind !== 'ok') return { title: 'Menu unavailable', robots: { index: false } };
  const { name, tagline, logo_url } = result.menu.restaurant;
  const title = `${name} menu`;
  const description = tagline || `See dishes, photos and prices at ${name}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: menuUrl(params.slug) },
    openGraph: {
      title,
      description,
      url: menuUrl(params.slug),
      // Social previews do not render SVG.
      ...(logo_url && !logo_url.endsWith('.svg') ? { images: [withBase(logo_url)] } : {}),
    },
  };
}

export default async function MenuPage({ params }: Props) {
  const result = await getMenu(params.slug);
  if (result.kind === 'missing') notFound();
  if (result.kind === 'suspended') return <Unavailable />;

  const { restaurant: r, categories } = result.menu;
  const footerLink =
    'flex min-h-[3.5rem] items-center gap-3 border-t border-line text-sm font-semibold hover:bg-canvas';

  return (
    <div style={themeVars(r.theme_color)} className="min-h-screen">
      <ScanLogger slug={r.slug} />
      <MenuHeader restaurant={r} categories={categories} feedback={feedbackSummary(r.id)} />

      <MenuBrowser categories={categories} />

      <footer className="px-4 pb-8 pt-10">
        <div className="mx-auto max-w-3xl">
          <div className="grid gap-x-10 border-b border-line sm:grid-cols-2">
            <Link href={`/m/${r.slug}/feedback`} className={footerLink}>
              <StickyNote className="h-5 w-5 text-[color:var(--theme-text)]" aria-hidden="true" /> Leave us feedback
            </Link>
            {r.google_review_url && /^https?:\/\//i.test(r.google_review_url) && (
              <a href={r.google_review_url} target="_blank" rel="noopener noreferrer" className={footerLink}>
                <Star className="h-5 w-5 text-[color:var(--theme-text)]" aria-hidden="true" /> Review us on Google
              </a>
            )}
            {r.instagram && (
              <a href={`https://www.instagram.com/${encodeURIComponent(r.instagram)}`} target="_blank" rel="noopener noreferrer" className={footerLink}>
                <InstagramIcon className="h-5 w-5 text-[color:var(--theme-text)]" /> Follow us on Instagram
              </a>
            )}
            {r.wifi_name && <WifiCard name={r.wifi_name} password={r.wifi_password} />}
          </div>
          <p className="mt-8 text-center text-xs text-ink-soft">
            <Link href="/" prefetch={false} target="_top" className="inline-block py-2 hover:underline">Powered by Ailexity</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
