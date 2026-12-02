import { NextResponse } from 'next/server';
import { COOKIE_NAME, makeToken } from '../../../lib/auth';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const pin = process.env.APP_PIN || '';
  if (!pin || String(body.pin || '') !== pin) {
    return NextResponse.json({ error: 'invalid pin' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, await makeToken(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30
  });
  return res;
}
