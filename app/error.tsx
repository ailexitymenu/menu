'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="display max-w-xl text-5xl sm:text-7xl">This page did not load</h1>
      <p className="mt-5 max-w-sm text-ink-soft">Check your connection and try again. If it keeps happening, wait a minute and reload.</p>
      <button type="button" onClick={reset} className="btn-primary mt-6">Try again</button>
    </main>
  );
}
