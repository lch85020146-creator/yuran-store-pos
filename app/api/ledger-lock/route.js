import { NextResponse } from 'next/server';
import { LEDGER_COOKIE_NAME, makeLedgerToken } from '../../../lib/ledgerAuth';

export async function POST(req) {
  var body = {};
  try { body = await req.json(); } catch (e) { body = {}; }

  var pin = process.env.LEDGER_PIN || '';
  if (!pin || String(body.pin || '') !== pin) {
    return NextResponse.json({ error: 'PIN이 올바르지 않습니다' }, { status: 401 });
  }

  var res = NextResponse.json({ ok: true });
  res.cookies.set(LEDGER_COOKIE_NAME, await makeLedgerToken(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });
  return res;
}

export async function DELETE() {
  var res = NextResponse.json({ ok: true });
  res.cookies.set(LEDGER_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  return res;
}