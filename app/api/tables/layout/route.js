import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export async function POST(req) {
  var b = {};
  try {
    b = await req.json();
  } catch (e) {
    b = {};
  }

  var list = b.positions;
  if (Object.prototype.toString.call(list) !== '[object Array]') {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  for (var i = 0; i < list.length; i++) {
    var id = parseInt(list[i].id, 10);
    var x = parseFloat(list[i].x);
    var y = parseFloat(list[i].y);
    if (!id || !isFinite(x) || !isFinite(y)) continue;
    x = Math.max(0, Math.min(100, x));
    y = Math.max(0, Math.min(100, y));
    await query('UPDATE tables SET x = $1, y = $2 WHERE id = $3', [x, y, id]);
  }

  return NextResponse.json({ ok: true });
}