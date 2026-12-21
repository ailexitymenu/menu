import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/landing/legal-page';
import { LEGAL, SITE, isLegalDraft } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy policy', robots: { index: !isLegalDraft } };

// Describes what the code really stores and sends. Update it when that changes.
const sections: LegalSection[] = [
  [
    'In short',
    [
      'We do not sell your information, and we do not use advertising or tracking cookies.',
      'Guests can read a menu without giving us any details.',
      'What a restaurant puts on its menu and what guests write on its feedback board can be seen by anyone.',
    ],
  ],
  [
    'If you run a restaurant',
    'We keep:',
    [
      'Your email address and password. The password is stored in a scrambled form that we cannot read.',
      "Your restaurant's name, logo, phone and WhatsApp numbers, Instagram, Google review link and Wi-Fi details.",
      'Your dishes, prices and photos.',
      'Your plan, your renewal date and which fees have been paid. This website does not take payments or ask for card or bank details.',
    ],
    'We use this to show your menu, let you sign in, look after your plan and help you when you contact us. Your contact and Wi-Fi details appear on your public menu, so share a guest Wi-Fi network and not your private one.',
  ],
  [
    'If you open a menu as a guest',
    'When you open a menu, we record which restaurant it was and the time, so the restaurant can see how many people looked. We do not record your name, phone number, location or device with it.',
    'If you pin a note to a feedback board, we keep the name, rating and message you enter, and the date. Anyone can read them, so please leave out phone numbers and other private details. The restaurant can delete any note, and you can ask us to delete yours.',
    'Links to call the restaurant or to open WhatsApp, Instagram or Google take you to those services, which have their own privacy policies.',
  ],
  [
    'Sign in with Google',
    'Restaurants can choose to sign in with Google. We ask Google only for your email address, and use it only to find your account and sign you in. We do not see your Google password, emails or contacts. We do not use what Google sends us for advertising or pass it to anyone else.',
  ],
  [
    'Scanning a menu card',
    "If a restaurant uses Scan menu card, the photo is sent to Google's Gemini service, which reads the dishes and prices from it. We do not save that photo. Google may keep it and use it to improve its products, so photograph only the menu, without people or private papers in the picture.",
  ],
  [
    'Cookies and technical information',
    [
      'A sign-in cookie keeps restaurants signed in for up to 30 days. Signing in with Google also uses a cookie that lasts up to 10 minutes.',
      'Guests get no cookies from us. A note in the browser tab stops one visit being counted twice, and it goes when the tab is closed.',
      "We check internet (IP) addresses to block spam and repeated sign-in attempts. They are held in the server's memory for this and are not saved with menus, visits or feedback.",
      'Our web server may also log the IP address, time and page of each request, to keep the service secure and fix faults.',
    ],
  ],
  [
    'Who else handles your information',
    'The company that hosts our server stores the information for us, and Google handles the two cases described above. We share information with anyone else only if the law requires it.',
  ],
  [
    'How long we keep it',
    'We keep account and menu information until you ask us to delete it, including while a menu is paused. Visit counts and feedback stay with the restaurant they belong to. Deleted information can remain in our backup copies for a while, until newer backups replace them.',
  ],
  [
    'Your choices',
    'Restaurants can change their menu, contact details and password in the dashboard at any time. Anyone can ask us for a copy of the information we hold about them, or ask us to correct or delete it. We may first check that the request really comes from you. You may also have other rights under Indian data protection law.',
  ],
  ['Changes to this policy', 'If we change this policy, we will update this page and the date at the top.'],
];

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={`${SITE.product} is run by ${LEGAL.businessName} in ${LEGAL.city}. This page explains what information we keep about restaurants and their guests, and what we do with it.`}
      sections={sections}
    />
  );
}
