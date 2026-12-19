import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FeedbackBoard } from '@/components/menu/feedback-board';
import { BrandName } from '@/components/menu/menu-header';
import { Unavailable } from '@/components/menu/unavailable';
import { themeVars } from '@/lib/color';
import { feedbackSummary, listFeedback } from '@/lib/feedback';
import { getPublicRestaurant } from '@/lib/menu';

// Only this page uses the handwriting, so only this page downloads it.
const hand = localFont({ src: '../../../fonts/caveat-latin.woff2', weight: '500 700', variable: '--font-hand', display: 'swap' });

export const revalidate = 60;
export const generateStaticParams = () => [];

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = getPublicRestaurant(params.slug);
  if (result.kind !== 'ok') return { title: 'Feedback unavailable', robots: { index: false } };
  // Guests write these notes, so keep them out of search results.
  return { title: { absolute: `${result.restaurant.name} feedback` }, robots: { index: false } };
}

export default function FeedbackPage({ params }: Props) {
  const result = getPublicRestaurant(params.slug);
  if (result.kind === 'missing') notFound();
  if (result.kind === 'suspended') return <Unavailable />;
  const r = result.restaurant;

  return (
    <div style={themeVars(r.theme_color)} className={`${hand.variable} min-h-screen`}>
      <header className="mx-auto max-w-5xl px-4 pt-4">
        <Link href={`/m/${r.slug}`} className="btn min-h-[2.5rem] border border-ink/25 px-4 text-sm text-ink hover:bg-mist">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Menu
        </Link>
        <p className="mt-9 text-sm font-semibold sm:mt-12">Feedback board</p>
        <h1 className="mt-2">
          <BrandName name={r.name} className="text-[clamp(3rem,14vw,5.5rem)]" />
        </h1>
        <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-ink-soft">
          Notes from our guests. Tap <span className="font-semibold text-ink">+</span> to pin yours.
        </p>
      </header>

      <FeedbackBoard slug={r.slug} initialNotes={listFeedback(r.id)} initialSummary={feedbackSummary(r.id)} />

      <p className="pb-8 text-center text-xs text-ink-soft">
        <Link href="/" prefetch={false} className="inline-block py-2 hover:underline">Powered by Ailexity</Link>
      </p>
    </div>
  );
}
