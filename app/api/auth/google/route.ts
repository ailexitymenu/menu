import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SITE_URL } from '@/lib/env';
import { GOOGLE_COOKIE, isGoogleConfigured, startGoogle } from '@/lib/google';

export const dynamic = 'force-dynamic';

/** Sends the visitor to Google to choose an account. */
export async function GET() {
  if (!isGoogleConfigured()) redirect(`${SITE_URL}/login`);
  const { url, state, verifier } = startGoogle();
  cookies().set(GOOGLE_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: headers().get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https',
    path: '/',
    maxAge: 10 * 60,
  });
  redirect(url);
}
