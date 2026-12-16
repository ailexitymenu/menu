import { z } from 'zod';
import { UserError, requireRestaurantAccess } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { saveImage } from '@/lib/storage';

const MAX_BYTES = 5 * 1024 * 1024;
const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The photo is the raw request body. Its content type forces a CORS preflight, so other sites cannot post here. */
export async function POST(request: Request) {
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('r'));
  if (!id.success) return fail(400, 'That restaurant could not be found.');
  if (!/^image\/(webp|jpeg|png)$/.test(request.headers.get('content-type') ?? ''))
    return fail(415, 'Upload a JPG, PNG or WebP photo.');
  // Requiring a length keeps an endless body from filling memory.
  const length = Number(request.headers.get('content-length'));
  if (!length) return fail(411, 'The photo could not be read.');
  if (length > MAX_BYTES) return fail(413, 'This photo is too large.');

  try {
    const viewer = await requireRestaurantAccess(id.data);
    if (!rateLimit(`upload:${viewer.userId}`, 120, 10 * 60_000))
      return fail(429, 'Too many photos at once. Wait a few minutes and try again.');
    const url = await saveImage(id.data, Buffer.from(await request.arrayBuffer()));
    return url ? Response.json({ url }) : fail(422, 'This photo could not be opened. Try a different one.');
  } catch (error) {
    if (error instanceof UserError) return fail(403, error.message);
    console.error('Upload failed', error);
    return fail(500, 'The photo could not be saved. Please try again.');
  }
}
