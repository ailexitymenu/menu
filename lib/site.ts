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

export const PRICES = { setup: 2500, yearly: 600, lifetime: 6000 } as const;

export const contactLink = (message: string) =>
  waLink(process.env.NEXT_PUBLIC_WHATSAPP ?? '', message);

export const demoRequestLink = contactLink(
  'Hi Ailexity, I run a restaurant and would like a free demo menu.',
);
