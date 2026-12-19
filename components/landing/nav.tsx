import Link from 'next/link';
import { demoRequestLink } from '@/lib/site';
import { Logo } from '../logo';
import { ScrollHeader } from './scroll-header';

export const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const link = 'py-2.5 hover:text-ink';

/** Flat over the hero, then a frosted glass pill once the page is scrolled. */
export function Nav() {
  return (
    <ScrollHeader className="group fixed inset-x-0 top-2 z-40 px-2 sm:top-3 sm:px-4">
      <div className="relative mx-auto flex h-[3.25rem] max-w-[78rem] items-center justify-between gap-3 rounded-full border border-transparent px-2 transition-[max-width,background-color,border-color,box-shadow,backdrop-filter,padding] duration-300 group-data-[scrolled]:max-w-4xl group-data-[scrolled]:border-ink/10 group-data-[scrolled]:bg-white/60 group-data-[scrolled]:pl-5 group-data-[scrolled]:pr-1.5 group-data-[scrolled]:shadow-[0_8px_32px_rgba(23,23,23,0.08),inset_0_1px_0_rgba(255,255,255,0.7)] group-data-[scrolled]:backdrop-blur-xl group-data-[scrolled]:backdrop-saturate-150 sm:px-4">
        <Link href="/" className="flex text-xl" aria-label="Ailexity home"><Logo /></Link>
        <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 text-sm text-ink-soft md:flex">
          {NAV_LINKS.map((l) => <a key={l.href} href={l.href} className={link}>{l.label}</a>)}
          <Link href="/login" className={link}>Sign in</Link>
        </nav>
        <a href={demoRequestLink} target="_blank" rel="noopener noreferrer" className="btn-primary min-h-[2.5rem] px-4 text-sm">Get Free Demo</a>
      </div>
    </ScrollHeader>
  );
}
