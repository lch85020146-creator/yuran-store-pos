import { NextResponse } from 'next/server';
import { COOKIE_NAME, isAuthed } from './lib/auth';
import { LEDGER_COOKIE_NAME, isLedgerAuthed } from './lib/ledgerAuth';

export async function middleware(req) {
  const pathname = req.nextUrl.pathname;

  // 1차 매장 PIN 인증
  const cookie = req.cookies.get(COOKIE_NAME);
  if (!(await isAuthed(cookie ? cookie.value : ''))) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // 홀·주방 화면으로 이동 시 장부 자동 잠금 (프리페치 제외)
  const isPrefetch =
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch';

  if (!isPrefetch && (pathname.startsWith('/hall') || pathname.startsWith('/kitchen'))) {
    const res = NextResponse.next();
    if (req.cookies.has(LEDGER_COOKIE_NAME)) {
      res.cookies.set(LEDGER_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0
      });
    }
    return res;
  }

  // 2차 장부·원가 PIN 인증 (/ledger-lock 제외)
  const needsLedgerPin =
    pathname === '/ledger' ||
    pathname.startsWith('/ledger/') ||
    pathname === '/cost' ||
    pathname.startsWith('/cost/') ||
    pathname === '/api/ledger' ||
    pathname.startsWith('/api/ledger/') ||
    pathname === '/api/expenses' ||
    pathname.startsWith('/api/expenses/');

  if (needsLedgerPin) {
    const ledgerCookie = req.cookies.get(LEDGER_COOKIE_NAME);
    if (!(await isLedgerAuthed(ledgerCookie ? ledgerCookie.value : ''))) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'ledger_locked' }, { status: 403 });
      }
      const lockUrl = req.nextUrl.clone();
      lockUrl.pathname = '/ledger-lock';
      lockUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(lockUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/hall/:path*',
    '/kitchen/:path*',
    '/menu/:path*',
    '/ledger/:path*',
    '/ledger-lock/:path*',
    '/cost/:path*',
    '/api/((?!login).*)'
  ]
};