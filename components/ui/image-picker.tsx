'use client';

import { ImagePlus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useState } from 'react';
import { compressImage } from '@/lib/image';

export type Picked = { url: string | null; blob: Blob | null };
type Props = {
  label: string;
  value: Picked;
  onChange: (value: Picked) => void;
  /** Lets the form hold its save button until the photo is ready. */
  onPreparing: (preparing: boolean) => void;
};

/** Compresses on selection. The parent uploads `blob` on save, so cancelled edits leave no files behind. */
export function ImagePicker({ label, value, onChange, onPreparing }: Props) {
  const inputId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value.blob) return setPreview(null);
    const url = URL.createObjectURL(value.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value.blob]);

  const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    onPreparing(true);
    setError(null);
    try {
      onChange({ ...value, blob: await compressImage(file) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This photo could not be used.');
    } finally {
      setBusy(false);
      onPreparing(false);
    }
  };

  const source = preview ?? value.url;
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-4">
        <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden bg-canvas text-ink-soft">
          {source ? (
            <Image src={source} alt="" fill sizes="96px" unoptimized={preview !== null} className="object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input id={inputId} type="file" accept="image/*" onChange={pick} disabled={busy} className="peer sr-only" />
          <label htmlFor={inputId} className="btn-outline cursor-pointer peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent-deep">
            {busy ? 'Preparing…' : source ? 'Change' : 'Add photo'}
            <span className="sr-only"> ({label})</span>
          </label>
          {source && (
            <button type="button" onClick={() => onChange({ url: null, blob: null })} aria-label={`Remove ${label.toLowerCase()}`} className="grid h-11 w-11 place-items-center rounded-full text-ink-soft hover:bg-mist">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
    </div>
  );
}
