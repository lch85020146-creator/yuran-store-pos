import { NextResponse } from 'next/server';
import { COOKIE_NAME, isAuthed } from './lib/auth';

export async function middleware(req) {
  const cookie = req.cookies.get(COOKIE_NAME);
  if (await isAuthed(cookie ? cookie.value : '')) {
    return NextResponse.next();
  }
  if (req.nextUrl.pathname.startsWith('/api')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/hall/:path*',
    '/kitchen/:path*',
    '/ledger/:path*',
    '/cost/:path*',
    '/api/((?!login).*)'
  ]
};
