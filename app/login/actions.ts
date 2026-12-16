'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { endSession, startSession } from '@/lib/auth';
import { get } from '@/lib/db';
import { verifyPassword } from '@/lib/password.mjs';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import type { Role } from '@/lib/types';

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  password: z.string('Enter your password.').min(1, 'Enter your password.').max(200),
});

export type LoginState = { error: string | null; email: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '');
  const fail = (error: string): LoginState => ({ error, email });

  const parsed = schema.safeParse({ email, password: form.get('password') });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check your details.');

  const window = 5 * 60 * 1000;
  const allowed =
    rateLimit(`login:ip:${clientIp()}`, 10, window) &&
    rateLimit(`login:email:${parsed.data.email}`, 5, window);
  if (!allowed) return fail('Too many attempts. Wait five minutes and try again.');

  const user = get<{ id: string; password_hash: string; role: Role }>(
    'select id, password_hash, role from users where email = :email',
    { email: parsed.data.email },
  );
  const valid = await verifyPassword(parsed.data.password, user?.password_hash ?? null);
  if (!user || !valid) return fail('That email and password do not match.');

  startSession(user.id);
  redirect(user.role === 'admin' ? '/admin' : '/dashboard');
}

export async function logout() {
  endSession();
  redirect('/login');
}
