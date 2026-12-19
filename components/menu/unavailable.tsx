import Link from 'next/link';

/** Shown instead of a suspended restaurant's menu and feedback board. */
export function Unavailable() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="display text-5xl">Menu temporarily unavailable</h1>
      <p className="mt-4 max-w-sm text-ink-soft">This digital menu is taking a short break. Please ask the staff for today&apos;s menu.</p>
      <p className="mt-10 text-xs text-ink-soft"><Link href="/" prefetch={false} className="py-2 hover:underline">Powered by Ailexity</Link></p>
    </main>
  );
}
