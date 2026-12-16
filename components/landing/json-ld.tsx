import { SITE_URL } from '@/lib/env';
import { PRICES, SITE } from '@/lib/site';
import { FAQS } from './faq';

const offer = (name: string, price: number) => ({
  '@type': 'Offer',
  name,
  price,
  priceCurrency: 'INR',
  availability: 'https://schema.org/InStock',
  url: `${SITE_URL}/#pricing`,
});

const data = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Product',
      name: SITE.product,
      description: SITE.description,
      image: `${SITE_URL}/opengraph-image.png`,
      brand: { '@type': 'Brand', name: SITE.name },
      offers: [
        offer('Setup (one time)', PRICES.setup),
        offer('Yearly maintenance', PRICES.yearly),
        offer('Lifetime plan, one restaurant', PRICES.lifetime),
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQS.map(([question, answer]) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    },
  ],
};

export const JsonLd = () => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
);
