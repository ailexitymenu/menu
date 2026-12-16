import Link from 'next/link';
import { Logo } from '../logo';

/** Shell for the placeholder legal pages. */
export function LegalPage({ title, topics }: { title: string; topics: string[] }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/" className="text-lg"><Logo /></Link>
      <h1 className="display mt-16 text-6xl">{title}</h1>
      <p className="note mt-8">[Placeholder: replace this page with your reviewed policy before launch.]</p>
      <p className="mt-8">This page should cover:</p>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-soft">{topics.map((t) => <li key={t}>{t}</li>)}</ul>
    </main>
  );
}
