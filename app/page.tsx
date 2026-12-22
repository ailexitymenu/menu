import type { Metadata } from 'next';
import { Faq, Testimonials } from '@/components/landing/faq';
import { Footer } from '@/components/landing/footer';
import { JsonLd } from '@/components/landing/json-ld';
import { Nav } from '@/components/landing/nav';
import { Pricing, Savings } from '@/components/landing/pricing';
import { Features, FinalCta, FloatingWhatsApp, Hero, HowItWorks, LiveDemo, Problems } from '@/components/landing/sections';
import { SITE_URL } from '@/lib/env';
import { SITE } from '@/lib/site';
import { listPublicTestimonials } from '@/lib/testimonials';

const title = 'Digital QR Menu for Restaurants in India | Ailexity';

// Served from the cache. Testimonial changes in the admin panel rebuild it at once; this catches the first deploy.
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: title },
  description: SITE.description,
  alternates: { canonical: SITE_URL },
  openGraph: { title, description: SITE.description, url: SITE_URL, siteName: SITE.name, locale: 'en_IN', type: 'website' },
  twitter: { card: 'summary_large_image', title, description: SITE.description },
};

export default function Home() {
  return (
    <>
      <JsonLd />
      <Nav />
      <main>
        <Hero />
        <Problems />
        <HowItWorks />
        <Features />
        <LiveDemo />
        <Pricing />
        <Savings />
        <Testimonials items={listPublicTestimonials()} />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
