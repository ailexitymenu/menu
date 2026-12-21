import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/landing/legal-page';
import { rupees } from '@/lib/format';
import { LEGAL, PRICES, SITE, isLegalDraft } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms of service', robots: { index: !isLegalDraft } };

// Keep in step with the promises in components/landing/pricing.tsx and faq.tsx.
const sections: LegalSection[] = [
  [
    'What you get',
    'We give your restaurant an online menu, a QR code that opens it, and a login to change it. We set it up within 3 days of receiving your menu.',
    'The menu is for viewing only. Guests order and pay with your staff as usual, and we take no commission.',
  ],
  [
    'Plans and prices',
    [
      `Setup + Yearly: ${rupees(PRICES.setup)} once for setup, then ${rupees(PRICES.yearly)} a year for hosting, support and updates. The first yearly fee is due one year after we create your menu.`,
      `Lifetime: ${rupees(PRICES.lifetime)} once, with setup included and no yearly fee. It covers one restaurant location for as long as ${SITE.name} operates the service.`,
    ],
    'If the yearly price changes, we will tell you before your next renewal.',
  ],
  [
    'If a renewal is not paid',
    'We may pause your menu, and guests will then see a "temporarily unavailable" page. Once you renew, we switch the same menu and QR code back on.',
  ],
  ['Refunds', LEGAL.refunds],
  [
    'Your menu and photos',
    'Your menu, logo and photos stay yours. You allow us to store them, resize them and show them as part of the service. Only add photos and text that you have the right to use.',
    'You are responsible for what your menu says, including prices, taxes, allergens and the veg and non-veg marks. If you use Scan menu card or ask us to enter dishes for you, check the result. Descriptions written by AI can be wrong.',
  ],
  [
    'Guest feedback',
    'Guests can post notes on your public feedback board. Those are their opinions and not ours. You can delete any note, and we may remove notes that are abusive, false or unlawful.',
  ],
  [
    'Using the service fairly',
    'Do not use the service for anything unlawful or misleading, try to get into other accounts, or disturb the service for others. We may pause or close an account that does.',
  ],
  [
    'Your login',
    'Keep your password private, and tell us quickly if you think someone else has used your account. You are responsible for changes made with your login.',
  ],
  [
    'Interruptions and our responsibility',
    'We work to keep every menu online, but we cannot promise that the service will never be interrupted. Keep another way to show guests your menu.',
    'As far as the law allows, we are not responsible for lost sales or other indirect losses, and the most we would owe you is the amount you paid us in the 12 months before the problem.',
  ],
  [
    'Ending the service',
    'You can stop at any time by contacting us, and you can ask us to delete your account and menu. If we ever close the service, we will tell you in advance so you have time to save your menu.',
  ],
  ['Law', `Indian law applies to these terms, and the courts in ${LEGAL.city} will handle any dispute.`],
  [
    'Changes to these terms',
    'If we change these terms, we will update this page and the date at the top. We will contact you about any change that affects what you pay or what you get.',
  ],
];

export default function Terms() {
  return (
    <LegalPage
      title="Terms of service"
      intro={`These terms are an agreement between ${LEGAL.businessName} ("we") and the restaurant that uses ${SITE.product} ("you"). By using the service you accept them. You must be 18 or older and allowed to act for the restaurant.`}
      sections={sections}
    />
  );
}
