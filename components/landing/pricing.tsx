import { rupees } from '@/lib/format';
import { PRICES, contactLink } from '@/lib/site';
import { heading, small, wrap } from './sections';

const included = [
  'Menu in your name, logo and colours',
  'Photos, categories, search and veg filter',
  'Unlimited price and dish changes',
  'Your own login',
  'QR code and print-ready A5 table stand',
  'Scan counts',
  'Help with updates on WhatsApp',
  'No commission, no ordering fees',
];

const price = 'display mt-5 text-[6rem] sm:text-[8.5rem]';
const plan = 'flex flex-col items-start border-t border-ink pt-5';

export function Pricing() {
  return (
    <section id="pricing" className={`${wrap} scroll-mt-12 py-20 sm:py-28`} aria-labelledby="pricing-title">
      <h2 id="pricing-title" className={heading}>Simple pricing, <span className="block text-accent">in rupees</span></h2>
      <div className="mt-14 grid gap-x-12 gap-y-16 md:grid-cols-2">
        <div className={plan}>
          <h3 className="font-semibold">Setup + Yearly</h3>
          <p className={price}>{rupees(PRICES.setup)}</p>
          <p className="mt-3 text-lg font-semibold">one-time setup, plus {rupees(PRICES.yearly)} a year</p>
          <p className={`mt-3 max-w-md ${small}`}>
            We enter your full menu, match your branding and prepare your QR stand. The yearly fee covers hosting, support and updates.
          </p>
          <a href={contactLink('Hi Ailexity, I am interested in the Setup + Yearly plan.')} target="_blank" rel="noopener noreferrer" className="btn-outline mt-6">
            Start with Setup + Yearly
          </a>
        </div>
        <div className={plan}>
          <h3 className="font-semibold">Lifetime <span className="font-normal text-ink-soft">(best value)</span></h3>
          <p className={`${price} text-accent`}>{rupees(PRICES.lifetime)}</p>
          <p className="mt-3 text-lg font-semibold">once per restaurant, setup included</p>
          <p className={`mt-3 max-w-md ${small}`}>
            No yearly fee. Covers one location for as long as Ailexity operates the service.
          </p>
          <a href={contactLink('Hi Ailexity, I am interested in the Lifetime plan.')} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6 md:mt-auto">
            Choose Lifetime
          </a>
        </div>
      </div>
      <div className="mt-16 grid gap-6 bg-canvas p-6 sm:p-8 lg:grid-cols-[1fr_3fr]">
        <h3 className="font-semibold">Included in both</h3>
        <ul className="grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {included.map((text) => <li key={text}>{text}</li>)}
        </ul>
      </div>
    </section>
  );
}

const comparison = [
  ['To start', 'Design, then print every copy', `${rupees(PRICES.setup)} once`],
  ['Change a price', 'Reprint, or use a pen', 'About 30 seconds, no cost'],
  ['Dish runs out', 'Staff explain at each table', 'One tap marks it sold out'],
  ['Food photos', 'Extra design and colour printing', 'Included'],
  ['Worn or stained', 'Print again', 'Nothing to replace'],
  ['Every year', 'Each reprint adds up', rupees(PRICES.yearly)],
];

export function Savings() {
  return (
    <section className={`${wrap} py-20 sm:py-28`} aria-labelledby="savings-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <h2 id="savings-title" className={heading}>What you <span className="block text-accent">stop paying for</span></h2>
          <p className={`mt-6 max-w-sm ${small}`}>
            For example, 30 laminated menus at ₹150 each, reprinted twice a year, cost {rupees(9000)} a year.
            Your printer&apos;s rates will differ, so try it with your own numbers.
          </p>
        </div>
        <table className="w-full self-start text-left text-sm sm:text-[0.9375rem]">
          <thead>
            <tr className="border-b border-ink">
              <td className="w-[26%]" />
              <th scope="col" className="px-3 pb-3 font-normal text-ink-soft">Printed menus</th>
              <th scope="col" className="pb-3 pl-3 font-semibold">Ailexity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {comparison.map(([label, printed, digital]) => (
              <tr key={label}>
                <th scope="row" className="py-4 pr-3 align-top font-normal">{label}</th>
                <td className="px-3 py-4 align-top text-ink-soft">{printed}</td>
                <td className="py-4 pl-3 align-top font-semibold">{digital}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
