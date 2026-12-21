'use client';

import { useEffect } from 'react';
import { withBase } from '@/lib/env';

/** Counts one scan per browser tab session. Stores nothing about the visitor. */
export function ScanLogger({ slug }: { slug: string }) {
  useEffect(() => {
    if (window.self !== window.top) return; // Landing page preview
    const key = `scan:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // Storage can be blocked in private mode; the server still rate-limits.
    }
    fetch(withBase('/api/scan'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => undefined);
  }, [slug]);
  return null;
}
