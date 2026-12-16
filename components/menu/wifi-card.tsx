'use client';

import { Check, Copy, Wifi } from 'lucide-react';
import { useState } from 'react';

export function WifiCard({ name, password }: { name: string; password: string | null }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard is unavailable on insecure pages; the password stays visible to type.
    }
  };
  return (
    <div className="flex items-center gap-3 border-t border-line py-3">
      <Wifi className="h-5 w-5 shrink-0 text-[color:var(--theme-text)]" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-semibold">{name}</p>
        {password && <p className="break-all text-ink-soft">Password: <span className="font-medium text-ink">{password}</span></p>}
      </div>
      {password && (
        <button type="button" onClick={copy} className="flex min-h-[2.75rem] items-center gap-1.5 px-2 text-sm font-semibold text-[color:var(--theme-text)]">
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}
    </div>
  );
}
