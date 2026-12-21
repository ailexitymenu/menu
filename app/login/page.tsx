import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { GoogleIcon } from '@/components/icons';
import { Logo } from '@/components/logo';
import { getViewer } from '@/lib/auth';
import { GOOGLE_START_URL, isGoogleConfigured } from '@/lib/google';
import { contactLink } from '@/lib/site';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
export const dynamic = 'force-dynamic';

const GOOGLE_ERRORS = {
  cancelled: 'Google sign-in was cancelled.',
  failed: 'Google sign-in did not work. Please try again.',
  busy: 'Too many attempts. Wait five minutes and try again.',
  unknown: 'No restaurant uses that Google account. Choose the Gmail address you registered with, or sign in with your password.',
};
export type GoogleError = keyof typeof GOOGLE_ERRORS;

type Props = { searchParams: { google?: string | string[] } };

export default async function LoginPage({ searchParams }: Props) {
  const viewer = await getViewer();
  if (viewer) redirect(viewer.role === 'admin' ? '/admin' : '/dashboard');
  const error = Object.entries(GOOGLE_ERRORS).find(([key]) => key === searchParams.google)?.[1];
  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-8">
      <Link href="/" className="self-start text-xl"><Logo /></Link>
      <div className="m-auto w-full max-w-sm py-12">
        <h1 className="display mb-9 text-6xl">Sign in <span className="block text-accent">to your menu</span></h1>
        {isGoogleConfigured() && (
          <>
            {error && <p role="alert" className="alert mb-4">{error}</p>}
            {/* A plain link: the route sets a cookie, so it must not be fetched ahead of the click. */}
            <a href={GOOGLE_START_URL} className="btn-outline w-full"><GoogleIcon /> Sign in with Google</a>
            <p className="my-6 flex items-center gap-3 text-sm text-ink-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
              or use your password
            </p>
          </>
        )}
        <LoginForm />
        <p className="mt-6 text-sm text-ink-soft">
          Forgot your password?{' '}
          <a className="font-semibold text-ink underline" href={contactLink('Hi, I need help signing in to my digital menu.')}>
            Message us on WhatsApp
          </a>
        </p>
      </div>
    </main>
  );
}
