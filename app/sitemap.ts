import type { MetadataRoute } from 'next';
import { all } from '@/lib/db';
import { SITE_URL, menuUrl } from '@/lib/env';

// Read on request, so building the app never touches the database.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const menus = all<{ slug: string }>("select slug from restaurants where status = 'active' order by created_at limit 1000");
  return [{ url: SITE_URL, priority: 1 }, ...menus.map(({ slug }) => ({ url: menuUrl(slug), priority: 0.5 }))];
}
