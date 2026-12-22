import { Plus } from 'lucide-react';
import { rupees } from '@/lib/format';
import { PRICES } from '@/lib/site';
import type { PublicTestimonial } from '@/lib/types';
import { heading, small, wrap } from './sections';

export const FAQS = [
  ['Do my customers need an app?', 'No. They point their phone camera at the code and your menu opens in the browser. It works on any smartphone with internet.'],
  ['Can I update the menu myself?', 'Yes. You get your own login. Change prices, add dishes and photos, or mark something sold out from your phone. Guests see the change on their next scan.'],
  ["What if I'm not tech-savvy?", 'If you can use WhatsApp, you can use this. If you would still rather not, message us the change and we will make it for you.'],
  ['What does Lifetime mean?', `You pay ${rupees(PRICES.lifetime)} once for one restaurant location, with no yearly fee. It stays valid for as long as Ailexity operates the service.`],
  ['What happens if I stop paying?', `On the yearly plan, if the ${rupees(PRICES.yearly)} renewal is not paid, your menu is paused and guests see a "temporarily unavailable" page. Renew and we switch the same menu and QR code back on.`],
  ['Can I change the design?', 'You can change your logo, name, tagline and colour at any time. The layout is the same for every restaurant, because it is built to load fast and read easily.'],
  ['How long does setup take?', 'We set it up in 3 days once we have your menu. A clear photo of your current menu card is enough to start.'],
  ['Do you take orders or payments?', 'No. It is a menu for viewing only. Guests order with your staff as usual, so there is no commission and nothing new for the kitchen to learn.'],
] as const;

export function Faq() {
  return (
    <section id="faq" className={`${wrap} scroll-mt-12 py-20 sm:py-28`} aria-labelledby="faq-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
        <h2 id="faq-title" className={heading}>Questions <span className="block text-accent">owners ask</span></h2>
        <div className="divide-y divide-line border-b border-t border-b-line border-t-ink">
          {FAQS.map(([question, answer]) => (
            <details key={question} className="group">
              <summary className="flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                {question}
                <Plus className="h-4 w-4 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className={`max-w-xl pb-5 pr-8 ${small}`}>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Owner quotes, managed by the super admin in the admin panel. Hidden entirely while there are none to show. */
export function Testimonials({ items }: { items: PublicTestimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section id="testimonials" className={`${wrap} scroll-mt-12 py-20 sm:py-28`} aria-labelledby="testimonials-title">
      <h2 id="testimonials-title" className={heading}>What owners <span className="text-accent">say</span></h2>
      <ul className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-3">
        {items.map(({ id, quote, name, place }) => (
          <li key={id} className="border-t border-ink pt-5">
            <figure className="flex h-full flex-col justify-between gap-10">
              <blockquote className="break-words text-lg leading-relaxed">&ldquo;{quote}&rdquo;</blockquote>
              <figcaption className="text-sm">
                <span className="block font-semibold">{name}</span>
                {place && <span className="text-ink-soft">{place}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
