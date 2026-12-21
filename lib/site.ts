import { waLink } from './format';

/** Business details used across the marketing site. Edit here. */
export const SITE = {
  name: 'Ailexity',
  product: 'Ailexity Digital Menu',
  description:
    'A digital menu your guests open by scanning a table QR. Change prices, photos and sold-out dishes in seconds. No app, no reprinting, no commission.',
  // Replace with your own profile link.
  instagramUrl: 'https://www.instagram.com/',
} as const;

/**
 * Used by the privacy and terms pages. While any value is still in [brackets], both pages show a draft notice
 * and stay out of search engines. Change `updated` whenever the wording of either page changes.
 */
export const LEGAL = {
  businessName: 'Ailexity Technology Private Limited',
  city: 'Pune',
  email: 'ailexity.info@gmail.com',
  refunds: 'If you cancel within 48 hours of paying, we refund that payment in full. There is no refund for cancellations after 48 hours.',
  updated: '2026-12-21',
};
export const isLegalDraft = Object.values(LEGAL).some((value) => value.startsWith('['));

export const PRICES = { setup: 2500, yearly: 600, lifetime: 6000 } as const;

export const contactLink = (message: string) =>
  waLink(process.env.NEXT_PUBLIC_WHATSAPP ?? '', message);

export const demoRequestLink = contactLink(
  'Hi Ailexity, I run a restaurant and would like a free demo menu.',
);
