import { z } from 'zod';
import { UserError, requireRestaurantAccess } from '@/lib/auth';
import { scanMenuPhoto } from '@/lib/menu-scan';
import { rateLimit } from '@/lib/rate-limit';

const MAX_BYTES = 8 * 1024 * 1024;
const fail = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Reads one photo of a printed menu and returns the dishes found, without saving anything.
 * Like /api/upload, the photo is the raw body, so the content type forces a CORS preflight.
 */
export async function POST(request: Request) {
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('r'));
  if (!id.success) return fail(400, 'That restaurant could not be found.');
  const type = request.headers.get('content-type') ?? '';
  if (!/^image\/(webp|jpeg|png)$/.test(type)) return fail(415, 'Use a JPG, PNG or WebP photo.');
  const length = Number(request.headers.get('content-length'));
  if (!length) return fail(411, 'The photo could not be read.');
  if (length > MAX_BYTES) return fail(413, 'This photo is too large.');

  let userId: string;
  try {
    userId = (await requireRestaurantAccess(id.data)).userId;
  } catch (error) {
    if (error instanceof UserError) return fail(403, error.message);
    throw error;
  }
  // The free AI tier has a daily cap shared by every restaurant on this server, so keep each account modest.
  if (!rateLimit(`menu-scan:${userId}`, 30, 60 * 60_000))
    return fail(429, 'You have scanned a lot of pages in the last hour. Wait a while and try again.');

  try {
    const categories = await scanMenuPhoto(Buffer.from(await request.arrayBuffer()), type);
    return Response.json({ categories });
  } catch (error) {
    if (error instanceof UserError) return fail(422, error.message);
    console.error('Menu scan failed', error);
    return fail(500, 'The menu could not be read. Please try again.');
  }
}
