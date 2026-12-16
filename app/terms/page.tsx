import type { Metadata } from 'next';
import { LegalPage } from '@/components/landing/legal-page';

export const metadata: Metadata = { title: 'Terms of service', robots: { index: false } };

export default function Terms() {
  return (
    <LegalPage
      title="Terms of service"
      topics={[
        'Setup, yearly maintenance and Lifetime prices, and what each covers',
        'Lifetime plan: one location, valid as long as Ailexity operates the service',
        'What happens when a renewal is not paid',
        'Refunds, ownership of photos and menu content, and who to contact',
      ]}
    />
  );
}
