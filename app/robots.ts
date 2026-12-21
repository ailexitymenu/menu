import type { MetadataRoute } from 'next';
import { SITE_URL, withBase } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/dashboard', '/api/'].map(withBase) },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
