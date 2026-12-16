import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="display max-w-xl text-5xl sm:text-7xl">We could not find that page</h1>
      <p className="mt-5 max-w-sm text-ink-soft">If you scanned a table code, please ask the staff for the menu. The link may have changed.</p>
      <Link href="/" className="btn-primary mt-6">Go to Ailexity</Link>
    </main>
  );
}
