import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { GoogleError } from '@/app/login/page';
import { startSession } from '@/lib/auth';
import { get } from '@/lib/db';
import { SITE_URL } from '@/lib/env';
import { GOOGLE_COOKIE, googleEmail, isGoogleConfigured } from '@/lib/google';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

const back = (error: GoogleError) => redirect(`${SITE_URL}/login?google=${error}`);

/** Google returns the visitor here. Signs in existing accounts only: it never creates one. */
export async function GET(request: Request) {
  if (!isGoogleConfigured()) redirect(`${SITE_URL}/login`);
  const params = new URL(request.url).searchParams;
  const [state, verifier] = (cookies().get(GOOGLE_COOKIE)?.value ?? '').split('.');
  cookies().delete(GOOGLE_COOKIE);

  if (params.get('error') === 'access_denied') return back('cancelled');
  const code = params.get('code');
  // A reply this browser did not ask for could sign it in to someone else's account.
  if (!code || !state || !verifier || params.get('state') !== state) return back('failed');
  if (!rateLimit(`google:ip:${clientIp()}`, 20, 5 * 60_000)) return back('busy');

  let email: string | null;
  try {
    email = await googleEmail(code, verifier);
  } catch (error) {
    console.error('Google sign-in failed', error);
    return back('failed');
  }
  const user = email ? get<{ id: string; role: Role }>('select id, role from users where email = :email', { email }) : undefined;
  if (!user) return back('unknown');

  startSession(user.id);
  redirect(`${SITE_URL}${user.role === 'admin' ? '/admin' : '/dashboard'}`);
}
