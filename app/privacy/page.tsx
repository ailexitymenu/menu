import type { Metadata } from 'next';
import { LegalPage } from '@/components/landing/legal-page';

export const metadata: Metadata = { title: 'Privacy policy', robots: { index: false } };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      topics={[
        'Restaurant account data you store: owner email, contact details and menu content',
        'Menu scans, which record only the restaurant and the time',
        'Service providers you use, such as hosting and database',
        'How to ask for data to be corrected or deleted, and who to contact',
      ]}
    />
  );
}
