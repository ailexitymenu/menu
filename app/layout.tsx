import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SITE_URL } from '@/lib/env';
import { SITE } from '@/lib/site';
import './globals.css';

const body = localFont({ src: './fonts/inter-tight-latin.woff2', weight: '100 900', variable: '--font-body', display: 'swap' });
const display = localFont({ src: './fonts/barlow-condensed-bold.woff2', weight: '700', variable: '--font-display', display: 'swap' });
// The rupee sign is not in the latin file. On its own it is 1 KB; Google's full extended file is 90 KB.
const rupee = localFont({
  src: './fonts/inter-tight-rupee.woff2',
  weight: '100 900',
  variable: '--font-rupee',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+20B9' }],
});
// Barlow has no rupee sign at all, so headlines borrow it from Roboto Condensed.
const displayRupee = localFont({
  src: './fonts/roboto-condensed-rupee.woff2',
  weight: '700',
  variable: '--font-display-rupee',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+20B9' }],
});

export const metadata: Metadata = {
  // Domain only: Next adds the path to the preview image itself, so including it here would double it.
  metadataBase: new URL(new URL(SITE_URL).origin),
  title: { default: SITE.product, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#FFFFFF' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${rupee.variable} ${display.variable} ${displayRupee.variable}`}>
      <body>{children}</body>
    </html>
  );
}
