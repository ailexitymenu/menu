// The path in the public address: /menu for https://ailexity.in/menu, or empty when the app has a domain to itself.
const site = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
const basePath = site.includes('/') ? site.slice(site.indexOf('/')) : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  basePath,
  // Read by withBase() in lib/env.ts.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Photos are resized once on upload. A custom loader also turns off /_next/image,
  // which has unpatched security advisories in Next.js 14.
  images: { loader: 'custom', loaderFile: './lib/image-loader.ts', deviceSizes: [400, 1000], imageSizes: [] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The landing page embeds /m/demo-cafe, so same-origin framing stays allowed.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default nextConfig;
