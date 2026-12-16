import { Phone, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InstagramIcon, WhatsAppIcon } from '@/components/icons';
import { MenuBrowser } from '@/components/menu/menu-browser';
import { ScanLogger } from '@/components/menu/scan-logger';
import { WifiCard } from '@/components/menu/wifi-card';
import { themeVars } from '@/lib/color';
import { telLink, waLink } from '@/lib/format';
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
    alternates: { canonical: `/m/${params.slug}` },
    openGraph: {
      title,
      description,
      url: `/m/${params.slug}`,
      // Social previews do not render SVG.
      ...(logo_url && !logo_url.endsWith('.svg') ? { images: [logo_url] } : {}),
    },
  };
}

export default async function MenuPage({ params }: Props) {
  const result = await getMenu(params.slug);
  if (result.kind === 'missing') notFound();
  if (result.kind === 'suspended') return <Unavailable />;

  const { restaurant: r, categories } = result.menu;
  const action =
    'flex min-h-[2.75rem] items-center gap-2 rounded-full border border-[color:color-mix(in_srgb,currentColor_40%,transparent)] px-4 text-sm font-semibold';
  const footerLink =
    'flex min-h-[3.5rem] items-center gap-3 border-t border-line text-sm font-semibold hover:bg-canvas';

  return (
    <div style={themeVars(r.theme_color)} className="min-h-screen">
      <ScanLogger slug={r.slug} />
      <header className="bg-[var(--theme)] text-[color:var(--on-theme)]">
        <div className="mx-auto max-w-3xl px-4 pb-7 pt-7">
          <div className="flex items-center gap-4">
            {r.logo_url && (
              <Image src={r.logo_url} alt="" width={64} height={64} priority className="h-16 w-16 shrink-0 bg-white object-cover" />
            )}
            <div className="min-w-0">
              <h1 className="display break-words text-[2.5rem] sm:text-6xl">{r.name}</h1>
              {r.tagline && <p className="mt-1.5 break-words text-sm leading-snug">{r.tagline}</p>}
            </div>
          </div>
          {(r.phone || r.whatsapp) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {r.phone && (
                <a href={telLink(r.phone)} className={action}><Phone className="h-4 w-4" aria-hidden="true" /> Call</a>
              )}
              {r.whatsapp && (
                <a href={waLink(r.whatsapp)} target="_blank" rel="noopener noreferrer" className={action}>
                  <WhatsAppIcon className="h-4 w-4" /> WhatsApp
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      <MenuBrowser categories={categories} />

      <footer className="px-4 pb-8 pt-10">
        <div className="mx-auto max-w-3xl">
          <div className="grid gap-x-10 border-b border-line sm:grid-cols-2">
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

function Unavailable() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="display text-5xl">Menu temporarily unavailable</h1>
      <p className="mt-4 max-w-sm text-ink-soft">This digital menu is taking a short break. Please ask the staff for today&apos;s menu.</p>
      <p className="mt-10 text-xs text-ink-soft"><Link href="/" prefetch={false} className="py-2 hover:underline">Powered by Ailexity</Link></p>
    </main>
  );
}
