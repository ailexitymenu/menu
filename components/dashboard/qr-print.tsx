'use client';

import { FileText, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { downloadQrPagePdf, drawQrPage, isLandscape, type PerPage } from '@/lib/qr';
import type { Restaurant } from '@/lib/types';
import { useToast } from '../ui/toast';

const OPTIONS: { perPage: PerPage; label: string; hint: string }[] = [
  { perPage: 1, label: '1 on a page', hint: 'A4 poster for the door or counter' },
  { perPage: 2, label: '2 on a page', hint: 'Cut into two A5 cards' },
  { perPage: 4, label: '4 on a page', hint: 'Cut into four A6 table cards' },
];

/** A small drawing of the page: one square for each QR code. */
function PageIcon({ perPage }: { perPage: PerPage }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center gap-0.5 border border-ink/40 bg-white p-1 ${
        isLandscape(perPage) ? 'h-7 w-10 grid-cols-2' : `h-10 w-7 ${perPage === 4 ? 'grid-cols-2' : ''}`
      }`}
    >
      {Array.from({ length: perPage }, (_, i) => (
        <span key={i} className={`bg-ink ${perPage === 1 ? 'h-3.5 w-3.5' : perPage === 2 ? 'h-3 w-3' : 'h-2 w-2'}`} />
      ))}
    </span>
  );
}

/** Prints the restaurant's QR code on A4, with 1, 2 or 4 on a page. The preview is the page that gets printed. */
export function QrPrint({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const { slug, name, theme_color } = restaurant;
  const [perPage, setPerPage] = useState<PerPage>(1);
  const [page, setPage] = useState<{ url: string; perPage: PerPage } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    let url: string | null = null;
    setPage(null);
    drawQrPage({ slug, name, theme_color }, perPage)
      .then((canvas) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png')))
      .then((blob) => {
        if (!live) return;
        if (!blob) throw new Error('The page could not be drawn.');
        url = URL.createObjectURL(blob);
        setPage({ url, perPage });
      })
      .catch(() => live && toast('The page could not be created. Refresh and try again.', true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [slug, name, theme_color, perPage, toast]);

  const pdf = async () => {
    setBusy(true);
    try {
      await downloadQrPagePdf(restaurant, perPage);
    } catch {
      toast('The PDF could not be created. Please try again.', true);
    }
    setBusy(false);
  };

  return (
    <section aria-labelledby="qr-print-title" className="mt-14">
      <h2 id="qr-print-title" className="title mb-5">Print on A4</h2>
      <div className="panel grid gap-8 pt-6 sm:grid-cols-[1fr_16rem] sm:items-start">
        <div>
          <fieldset>
            <legend className="label">QR codes on each page</legend>
            <div className="divide-y divide-line border-y border-line">
              {OPTIONS.map((option) => (
                <label
                  key={option.perPage}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-deep ${
                    option.perPage === perPage ? 'bg-canvas' : 'hover:bg-canvas/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="qr-per-page"
                    value={option.perPage}
                    checked={option.perPage === perPage}
                    onChange={() => setPerPage(option.perPage)}
                    className="h-5 w-5 shrink-0 accent-ink"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{option.label}</span>
                    <span className="block text-sm text-ink-soft">{option.hint}</span>
                  </span>
                  <span className="grid w-10 shrink-0 place-items-center"><PageIcon perPage={option.perPage} /></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" onClick={() => window.print()} disabled={!page} className="btn-primary">
              <Printer className="h-4 w-4" aria-hidden="true" /> Print
            </button>
            <button type="button" onClick={pdf} disabled={busy || !page} className="btn-outline">
              <FileText className="h-4 w-4" aria-hidden="true" /> {busy ? 'Creating PDF…' : 'Download PDF (A4)'}
            </button>
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            Choose A4 paper in the print window. Need more? Set the number of copies there.
          </p>
        </div>

        <div className="order-first grid aspect-square w-full max-w-[16rem] place-items-center justify-self-center bg-mist p-3 sm:order-none">
          {page ? (
            // A generated image: nothing for next/image to resize.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={page.url}
              alt={`Preview of the A4 page with ${page.perPage} QR ${page.perPage === 1 ? 'code' : 'codes'}`}
              className="max-h-full max-w-full bg-white shadow-[0_6px_18px_-8px_rgba(0,0,0,0.45)]"
            />
          ) : (
            <div className={`animate-pulse bg-white ${isLandscape(perPage) ? 'aspect-[297/210] w-full' : 'aspect-[210/297] h-full'}`} />
          )}
        </div>
      </div>

      {/* Sits directly in <body> and shows only on paper, where it replaces everything else (see globals.css). */}
      {page &&
        createPortal(
          <div className="print-page" aria-hidden="true">
            <style>{`@page { size: A4 ${isLandscape(page.perPage) ? 'landscape' : 'portrait'}; margin: 0; }`}</style>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.url} alt="" decoding="sync" />
          </div>,
          document.body,
        )}
    </section>
  );
}
