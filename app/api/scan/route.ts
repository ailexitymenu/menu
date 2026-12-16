import { z } from 'zod';
import { run } from '@/lib/db';
import { clientIp, rateLimit } from '@/lib/rate-limit';

const schema = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,60}$/) });
const reply = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  // A whole restaurant can share one Wi-Fi address, so the per-IP limit is generous.
  if (!rateLimit(`scan:${clientIp()}`, 30, 60_000)) return reply(429);
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return reply(400);
  try {
    const added = run(
      "insert into scans (restaurant_id) select id from restaurants where slug = :slug and status = 'active'",
      { slug: body.data.slug },
    );
    return reply(added ? 204 : 404);
  } catch (error) {
    console.error('Scan not recorded', error);
    return reply(500);
  }
}
