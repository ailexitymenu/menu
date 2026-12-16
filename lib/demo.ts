/** What the landing page phone shows. The full demo store is in db/migrations/004_demo_store.sql. */
export const demo = {
  slug: 'demo-cafe',
  name: 'Demo Cafe',
  dishes: [
    { name: 'Samosa', price: 90, oldPrice: 80, image: '/demo/samosa.webp' },
    { name: 'Masala Chai', price: 40, image: '/demo/chai.webp' },
    { name: 'Paneer Tikka', price: 220, image: '/demo/paneer.webp' },
    { name: 'Masala Dosa', price: 130, image: '/demo/dosa.webp' },
  ] as { name: string; price: number; oldPrice?: number; image: string }[],
};
