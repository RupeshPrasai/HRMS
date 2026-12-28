import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/** Asks the API whether the login is still good: not forged, expired, logged out or deactivated. */
async function hasSession(request: NextRequest): Promise<boolean> {
  const accessToken = request.cookies.get('authToken')?.value;
  const refreshToken = request.cookies.get('refreshToken')?.value;
  if (!accessToken && !refreshToken) return false;
  try {
    const response = await fetch(`${API_URL}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken, refreshToken }),
      cache: 'no-store',
    });
    return response.ok && (await response.json()).valid === true;
  } catch {
    return false; // Cannot verify, so do not let the request through.
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname.startsWith('/auth/');

  // Everything except the sign-in pages and the landing redirect needs a session.
  if (!isAuthPage && pathname !== '/' && !(await hasSession(request))) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  if ((pathname === '/auth/login' || pathname === '/auth/register') && (await hasSession(request))) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Skips Next's own assets and files in /public (anything with an extension).
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'],
};
