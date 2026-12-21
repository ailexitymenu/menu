import { ArrowRight } from 'lucide-react';
import { withBase } from '@/lib/env';
import { rupees } from '@/lib/format';
import { contactLink, demoRequestLink, PRICES, SITE } from '@/lib/site';
import { WhatsAppIcon } from '../icons';
import { HeroVisual } from './hero-visual';

export const wrap = 'mx-auto max-w-7xl px-4 sm:px-8';
export const heading = 'display text-[3.25rem] sm:text-[4.75rem]';
export const small = 'text-[0.9375rem] leading-relaxed text-ink-soft';
const bigButton = 'min-h-[3.25rem] px-7';

const promises = ['No app to install', 'No reprinting', 'No commission'];

export function Hero() {
  return (
    <section className={`${wrap} pb-6 pt-24`}>
      <div className="grid items-center gap-x-10 gap-y-12 lg:grid-cols-[1fr_auto]">
        <div>
          <h1 className="display text-[4.75rem] !leading-[0.86] sm:text-[7.5rem] lg:text-[6.5rem] xl:text-[7.75rem]">
            Your menu, always up <span className="whitespace-nowrap">to date.</span> <span className="block text-accent">Just scan.</span>
          </h1>
          <p className={`mt-7 max-w-md ${small}`}>
            A digital QR menu for restaurants and cafes. Guests scan the code on the table and see your dishes, photos and
            today&apos;s prices. You change anything in 30 seconds.
          </p>
          <p className="mt-6 text-2xl font-semibold tracking-tight">{rupees(PRICES.setup)} setup, then {rupees(PRICES.yearly)} a year</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={demoRequestLink} target="_blank" rel="noopener noreferrer" className={`btn-primary ${bigButton}`}>
              Get a Free Demo Menu <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a href={withBase('/m/demo-cafe')} className={`btn-outline ${bigButton}`}>See Live Demo</a>
          </div>
        </div>
        <HeroVisual />
      </div>
      <ul className="mt-10 flex justify-between gap-4 text-xs font-semibold sm:text-sm">
        {promises.map((text) => <li key={text}>{text}</li>)}
      </ul>
    </section>
  );
}

const problems = [
  ['Every price change means a reprint', 'New rates from your supplier, and the whole set goes back to the printer.'],
  ['Old prices stay on the table', 'Pen corrections and stickers start arguments at billing time.'],
  ['Guests cannot see the food', 'A name and a number do not sell a dish the way a photo does.'],
  ['Paper gets dirty', 'The same card passes through hundreds of hands and plenty of gravy.'],
];

export function Problems() {
  return (
    <section className="relative mt-16 sm:mt-24" aria-labelledby="problems-title">
      <div className="absolute inset-y-0 left-0 hidden w-1/4 bg-canvas lg:block" aria-hidden="true" />
      <div className={`${wrap} relative py-20 sm:py-28`}>
        <h2 id="problems-title" className={heading}>
          Printed menus cost you <span className="block text-accent">more than the printing</span>
        </h2>
        <ul className="mt-14 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:ml-[25%] lg:grid-cols-4 lg:pl-4">
          {problems.map(([title, body]) => (
            <li key={title}>
              <h3 className="font-semibold leading-snug">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const steps = [
  ['Send us your menu', 'A WhatsApp photo of your current card is enough. Add dish photos if you have them.', ''],
  ['We set it up in 3 days', 'We type in every dish, add your logo and colours, and make your QR code.', 'lg:-translate-y-32'],
  ['Scan and go live', 'Print the table stand, place it on the table, and guests start scanning.', 'lg:-translate-y-64'],
];

/** On wide screens the steps climb from the heading up to the right. */
export function HowItWorks() {
  return (
    <section className={`${wrap} py-20 sm:py-28`} aria-labelledby="how-title">
      <h2 id="how-title" className={heading}>Live in <span className="block text-accent">three steps</span></h2>
      <ol className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-3 lg:-mb-24 lg:mt-28">
        {steps.map(([title, body, rise], i) => (
          <li key={title} className={rise}>
            <p className="display text-6xl" aria-hidden="true">0{i + 1}.</p>
            <h3 className="mt-3 text-lg font-semibold">{title}</h3>
            <p className={`mt-1.5 max-w-xs ${small}`}>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const features = [
  ['Photo menu', 'Every dish can carry a photo, a short description and a veg or non-veg mark.'],
  ['Category tabs', 'Guests jump from starters to desserts with one tap, or search by name.'],
  ['Instant price updates', 'Change a price and the next guest who scans sees the new one.'],
  ['Sold-out toggle', 'Kitchen out of paneer? Grey the dish out with one tap.'],
  ['Your own login', 'Edit dishes, photos, contacts and Wi-Fi details whenever you like.'],
  ['QR table stands', 'Download a print-ready A5 stand with your name and code on it.'],
  ['Scan analytics', 'See how many guests opened your menu today, this week and overall.'],
  ['We update it for you', 'Busy evening? Message the change on WhatsApp and we will make it.'],
];

export function Features() {
  return (
    <section id="features" className={`${wrap} scroll-mt-12 py-20 sm:py-28`} aria-labelledby="features-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
        <h2 id="features-title" className={heading}>
          Everything <span className="block text-accent">a paper menu</span> cannot do
        </h2>
        <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {features.map(([title, body]) => (
            <li key={title}>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LiveDemo() {
  return (
    <section className="bg-accent" aria-labelledby="demo-title">
      <div className={`${wrap} grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-[1fr_auto] lg:pr-28`}>
        <div>
          <h2 id="demo-title" className="display text-[4.25rem] !leading-[0.88] text-white sm:text-[8rem]">Try it <span className="sm:block">as your guest</span></h2>
          <p className="mt-7 max-w-sm leading-relaxed">
            This is a working menu, not a picture. Scroll it, switch categories, search for chai, or show only the veg dishes.
          </p>
          <a href={withBase('/m/demo-cafe')} className={`btn-primary mt-8 focus-visible:outline-ink ${bigButton}`}>Open it full screen</a>
        </div>
        <div className="mx-auto h-[38.5rem] w-[19.5rem] overflow-hidden rounded-[2.6rem] border-[8px] border-ink bg-ink">
          {/* Rendered at 360px wide and scaled down, so it matches a real phone. */}
          <iframe
            src={withBase('/m/demo-cafe')}
            title="Live demo menu for Demo Cafe"
            loading="lazy"
            className="h-[45.6rem] w-[22.5rem] origin-top-left scale-[0.8223] border-0"
          />
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className={`${wrap} py-28 text-center sm:py-44`} aria-labelledby="cta-title">
      <h2 id="cta-title" className="display text-[4rem] sm:text-[7rem]">See your dishes <span className="block text-accent">on a free demo</span></h2>
      <p className={`mx-auto mt-6 max-w-md ${small}`}>
        Send a photo of your menu card on WhatsApp. We will build a demo with your name and dishes, and you decide after seeing it.
      </p>
      <a href={demoRequestLink} target="_blank" rel="noopener noreferrer" className={`btn-primary mt-8 ${bigButton}`}>
        <WhatsAppIcon /> Get a Free Demo Menu
      </a>
    </section>
  );
}

export function FloatingWhatsApp() {
  return (
    <a
      href={contactLink(`Hi ${SITE.name}, I have a question about the digital menu.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 right-4 z-40 grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-silver"
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
