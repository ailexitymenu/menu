import Link from 'next/link';
import { formatDate } from '@/lib/format';
import { LEGAL, contactLink, isLegalDraft } from '@/lib/site';
import { Logo } from '../logo';

/** A heading, then paragraphs. A list inside it is shown as bullet points. */
export type LegalSection = [heading: string, ...body: (string | string[])[]];

type Props = { title: string; intro: string; sections: LegalSection[] };

/** Shared layout of the privacy and terms pages. */
export function LegalPage({ title, intro, sections }: Props) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/" className="text-lg"><Logo /></Link>
      <h1 className="display mt-16 text-6xl">{title}</h1>
      <p className="mt-4 text-sm text-ink-soft">Last updated {formatDate(LEGAL.updated)}</p>
      {isLegalDraft && <p className="note mt-8">Draft: the parts in [brackets] still need to be filled in.</p>}
      <p className="mt-8 text-lg leading-relaxed">{intro}</p>
      {sections.map(([heading, ...body]) => (
        <section key={heading} className="mt-10 space-y-3 leading-relaxed text-ink-soft">
          <h2 className="text-lg font-semibold text-ink">{heading}</h2>
          {body.map((part, i) =>
            Array.isArray(part) ? (
              <ul key={i} className="list-disc space-y-2 pl-5">{part.map((item) => <li key={item}>{item}</li>)}</ul>
            ) : (
              <p key={i}>{part}</p>
            ),
          )}
        </section>
      ))}
      <section className="mt-10 space-y-3 border-t border-line pb-10 pt-8 leading-relaxed text-ink-soft">
        <h2 className="text-lg font-semibold text-ink">Contact us</h2>
        <p>
          {LEGAL.businessName}, {LEGAL.city}. Email{' '}
          <a href={`mailto:${LEGAL.email}`} className="font-semibold text-ink underline">{LEGAL.email}</a> or{' '}
          <a href={contactLink(`Hi Ailexity, I have a question about your ${title.toLowerCase()}.`)} className="font-semibold text-ink underline">
            message us on WhatsApp
          </a>
          .
        </p>
      </section>
    </main>
  );
}
