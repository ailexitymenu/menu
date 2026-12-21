'use client';

import { Download, FileText } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { isLocalSite, menuUrl } from '@/lib/env';
import { downloadTentPdf, qrDataUrl } from '@/lib/qr';
import type { Restaurant } from '@/lib/types';
import { useToast } from '../ui/toast';
import { QrPrint } from './qr-print';

export function QrPanel({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = menuUrl(restaurant.slug);

  useEffect(() => {
    let live = true;
    qrDataUrl(restaurant.slug)
      .then((data) => live && setQr(data))
      .catch(() => toast('The QR code could not be created. Refresh the page.', true));
    return () => {
      live = false;
    };
  }, [restaurant.slug, toast]);

  const pdf = async () => {
    setBusy(true);
    try {
      await downloadTentPdf(restaurant);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'The PDF could not be created.', true);
    }
    setBusy(false);
  };

  return (
    <>
      <section aria-labelledby="qr-title">
        <h2 id="qr-title" className="title mb-5">Your QR code</h2>
        {isLocalSite && (
          <p className="note mb-6">
            This code points to a test address. Set NEXT_PUBLIC_SITE_URL to the live domain before printing.
          </p>
        )}
        <div className="panel grid gap-8 pt-6 sm:grid-cols-[16rem_1fr] sm:items-center">
          <div className="mx-auto aspect-square w-full max-w-[16rem] border border-line">
            {qr ? (
              <Image src={qr} alt={`QR code for ${restaurant.name}`} width={256} height={256} unoptimized className="h-full w-full" />
            ) : (
              <div className="h-full w-full animate-pulse bg-mist" />
            )}
          </div>
          <div>
            <p className="text-sm text-ink-soft">Opens this page</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-ink underline">{url}</a>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" onClick={pdf} disabled={busy || !qr} className="btn-primary">
                <FileText className="h-4 w-4" aria-hidden="true" /> {busy ? 'Creating PDF…' : 'Download table tent (A5 PDF)'}
              </button>
              {qr && (
                <a href={qr} download={`${restaurant.slug}-qr.png`} className="btn-outline">
                  <Download className="h-4 w-4" aria-hidden="true" /> Download QR (PNG)
                </a>
              )}
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Print the PDF at 100% on thick A5 paper and fold it in half along the marks. The code stays the same when you edit your menu.
            </p>
          </div>
        </div>
      </section>
      <QrPrint restaurant={restaurant} />
    </>
  );
}
