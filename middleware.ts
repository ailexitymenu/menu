import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/env';

/** Quick redirect for visitors without a session cookie. Pages and actions verify the session itself. */
export function middleware(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/dashboard/:path*', '/admin/:path*'] };
