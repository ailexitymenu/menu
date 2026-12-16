import { readImage } from '@/lib/storage';

type Props = { params: { restaurant: string; file: string } };

/** Serves uploaded photos. Names are unique per upload, so browsers can keep them forever. */
export async function GET(_: Request, { params }: Props) {
  const image = await readImage(params.restaurant, params.file);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
