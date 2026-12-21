import { withBase } from './env';

/** Picks the stored size for uploaded and demo photos. This replaces Next's image optimizer, which stays switched off. */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (!/^\/(media|demo)\//.test(src)) return src;
  return withBase(width <= 400 ? src.replace(/\.webp$/, '.sm.webp') : src);
}
