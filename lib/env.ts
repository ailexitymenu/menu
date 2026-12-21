export const SESSION_COOKIE = 'menu_session';

function normaliseSiteUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim().replace(/\/+$/, '');
  if (!value) return 'http://localhost:3000';
  if (/^https?:\/\//i.test(value)) return value;
  return `${/^(localhost|127\.)/.test(value) ? 'http' : 'https'}://${value}`;
}

/** Always has a protocol and no trailing slash, whichever way the env var is written. */
export const SITE_URL = normaliseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
export const isLocalSite = /\/\/(localhost|127\.)/.test(SITE_URL);

/** The path in SITE_URL, such as /menu, or empty. Worked out in next.config.mjs. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
/** For plain links, images, frames and fetch. Next's own Link, redirect and router add the path themselves. */
export const withBase = (path: string) => `${BASE_PATH}${path}`;

export const menuUrl = (slug: string) => `${SITE_URL}/m/${slug}`;
