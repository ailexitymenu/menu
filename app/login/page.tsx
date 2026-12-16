import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/logo';
import { getViewer } from '@/lib/auth';
import { contactLink } from '@/lib/site';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const viewer = await getViewer();
  if (viewer) redirect(viewer.role === 'admin' ? '/admin' : '/dashboard');
  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-8">
      <Link href="/" className="self-start text-xl"><Logo /></Link>
      <div className="m-auto w-full max-w-sm py-12">
        <h1 className="display mb-9 text-6xl">Sign in <span className="block text-accent">to your menu</span></h1>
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
