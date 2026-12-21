import Link from 'next/link';
import { BASE_PATH, withBase } from '@/lib/env';
import { SITE, contactLink } from '@/lib/site';
import { Logo } from '../logo';
import { NAV_LINKS } from './nav';

const link = 'inline-flex min-h-[2.75rem] items-center text-ink-soft hover:text-ink';

export function Footer() {
  return (
    <footer className="mx-auto max-w-7xl px-4 pb-24 text-sm sm:px-8 sm:pb-8">
      <ul className="flex flex-wrap gap-x-7 border-t border-line py-4">
        {NAV_LINKS.map((l) => <li key={l.href}><a href={`${BASE_PATH || '/'}${l.href}`} className={link}>{l.label}</a></li>)}
        <li><Link href="/login" className={link}>Restaurant sign in</Link></li>
        <li>
          <a href={contactLink('Hi Ailexity, I would like to know more about the digital menu.')} target="_blank" rel="noopener noreferrer" className={link}>
            WhatsApp
          </a>
        </li>
        <li><a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className={link}>Instagram</a></li>
        <li><Link href="/privacy" className={link}>Privacy</Link></li>
        <li><Link href="/terms" className={link}>Terms</Link></li>
        <li><a href={withBase('/demo/credits.txt')} className={link}>Photo credits</a></li>
      </ul>
      <div className="flex items-center justify-between gap-4 pt-6 font-semibold sm:pr-16">
        <p className="text-base"><Logo /></p>
        <p>Digital menus for restaurants in India</p>
      </div>
    </footer>
  );
}
