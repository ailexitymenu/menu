import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { SITE_URL } from './env';

// Optional. Without both keys the Google button is hidden and sign-in uses passwords only.
const CLIENT_ID = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
const CLIENT_SECRET = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';

export const isGoogleConfigured = () => CLIENT_ID().length > 0 && CLIENT_SECRET().length > 0;

/** Full addresses, so the browser starts and ends on the domain that Google knows about. */
export const GOOGLE_START_URL = `${SITE_URL}/api/auth/google`;
/** Must be listed, character for character, under "Authorised redirect URIs" in Google Cloud. */
const CALLBACK_URL = `${GOOGLE_START_URL}/callback`;

/** Holds the state and verifier while the visitor is on Google's page. */
export const GOOGLE_COOKIE = 'menu_google';

const random = () => randomBytes(32).toString('base64url');

/** Where to send the visitor, and the two secrets that prove the reply belongs to this browser. */
export function startGoogle() {
  const state = random();
  const verifier = random();
  const query = new URLSearchParams({
    client_id: CLIENT_ID(),
    redirect_uri: CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email',
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${query}`, state, verifier };
}

const claimsSchema = z.object({
  iss: z.enum(['https://accounts.google.com', 'accounts.google.com']),
  aud: z.string(),
  exp: z.number(),
  email: z.string().toLowerCase(),
  email_verified: z.boolean(),
  hd: z.string().optional(),
});

/** Exchanges Google's one-time code for the visitor's email. Null if Google cannot vouch for that email. */
export async function googleEmail(code: string, verifier: string): Promise<string | null> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID(),
      client_secret: CLIENT_SECRET(),
      redirect_uri: CALLBACK_URL,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  });
  if (!response.ok) throw new Error(`Google token request failed: ${response.status} ${await response.text()}`);

  // The token comes straight from Google over HTTPS, so its signature does not need checking again.
  const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
  const claims = claimsSchema.parse(JSON.parse(Buffer.from(id_token.split('.')[1] ?? '', 'base64url').toString()));
  if (claims.aud !== CLIENT_ID() || claims.exp * 1000 <= Date.now()) throw new Error('Google sent a token that is not valid here.');

  // Google runs Gmail and Workspace (hd) addresses itself. A Google account can also be opened with any other
  // address, which may have changed hands since, so those are not proof of who is signing in.
  const vouched = claims.email.endsWith('@gmail.com') || Boolean(claims.hd);
  return claims.email_verified && vouched ? claims.email : null;
}
