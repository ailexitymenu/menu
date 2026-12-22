import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { z } from 'zod';
import { get, run } from './db';
import { SESSION_COOKIE } from './env';
import type { ActionResult, Role } from './types';

export type Viewer = { userId: string; email: string; role: Role; restaurantId: string | null };

const SESSION_DAYS = 30;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Signs the browser in. Call only after the password or Google account has been checked. */
export function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  run('delete from sessions where expires_at <= :now', { now: new Date().toISOString() });
  run('insert into sessions (token_hash, user_id, expires_at) values (:hash, :userId, :expires)', {
    hash: hashToken(token), userId, expires: expires.toISOString(),
  });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    // Follows the real connection, so sign-in also works on plain http during setup.
    secure: headers().get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https',
    path: '/',
    expires,
  });
}

export function endSession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) run('delete from sessions where token_hash = :hash', { hash: hashToken(token) });
  cookies().delete(SESSION_COOKIE);
}

/** Signs a user out everywhere, optionally keeping the browser making this request. */
export function endSessions(userId: string, keepCurrent = false) {
  const token = keepCurrent ? cookies().get(SESSION_COOKIE)?.value : undefined;
  run('delete from sessions where user_id = :userId and token_hash <> :keep', {
    userId, keep: token ? hashToken(token) : '',
  });
}

/** The signed-in user with their role, or null. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return (
    get<Viewer>(
      `select u.id as userId, u.email, u.role, u.restaurant_id as restaurantId
       from sessions s join users u on u.id = s.user_id
       where s.token_hash = :hash and s.expires_at > :now`,
      { hash: hashToken(token), now: new Date().toISOString() },
    ) ?? null
  );
});

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (viewer?.role !== 'admin') throw new UserError('You need to be signed in as an admin.');
  return viewer;
}

/** Admins who can also change server settings, such as the menu-scanning AI key. */
const SUPER_ADMINS = () =>
  (process.env.SUPER_ADMIN_EMAILS?.trim() || 'ailexity.menu@gmail.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

export const isSuperAdmin = (viewer: Viewer | null) =>
  viewer?.role === 'admin' && SUPER_ADMINS().includes(viewer.email.toLowerCase());

export async function requireSuperAdmin(): Promise<Viewer> {
  const viewer = await requireAdmin();
  if (!isSuperAdmin(viewer)) throw new UserError('Only the super admin can change these settings.');
  return viewer;
}

export async function requireRestaurantAccess(restaurantId: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new UserError('Your session has ended. Please sign in again.');
  if (viewer.role !== 'admin' && viewer.restaurantId !== restaurantId)
    throw new UserError('You do not have access to this restaurant.');
  return viewer;
}

/** Runs an action body and turns failures into a message the form can show. */
export async function runAction<T>(body: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    if (error instanceof z.ZodError)
      return { ok: false, error: error.issues[0]?.message ?? 'Please check the form.' };
    console.error(error);
    return { ok: false, error: 'Something went wrong. Please try again.' };
  }
}
