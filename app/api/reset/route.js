import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    var b = {};
    try { b = await req.json(); } catch (e) { b = {}; }
    if (b.confirmText !== '리셋') {
      return NextResponse.json({ error: '확인 문구가 일치하지 않습니다.' }, { status: 400 });
    }

    await query('DELETE FROM order_items');
    await query('DELETE FROM orders');
    await query('DELETE FROM expenses');
    await query('DELETE FROM ledger');
    await query('DELETE FROM tables');
    await query(
      "INSERT INTO tables (name) VALUES ('1'),('2'),('3'),('4'),('5'),('6'),('7'),('8') " +
      "ON CONFLICT (name) DO NOTHING"
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Reset error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

