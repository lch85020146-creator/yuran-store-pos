import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var fromId = parseInt(b.fromId, 10), toId = parseInt(b.toId, 10);
  if (!fromId || !toId || fromId === toId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var f = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' ORDER BY id LIMIT 1", [fromId]);
  if (!f.length) return NextResponse.json({ error: 'no open order' }, { status: 404 });
  var t = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' ORDER BY id LIMIT 1", [toId]);

  if (!t.length) {
    await query('UPDATE orders SET table_id = $1 WHERE id = $2', [toId, f[0].id]);
  } else {
    await query('UPDATE order_items SET order_id = $1 WHERE order_id = $2', [t[0].id, f[0].id]);
    await query('DELETE FROM orders WHERE id = $1', [f[0].id]);
  }
  await query("UPDATE tables SET status = 'occupied' WHERE id = $1", [toId]);
  await query("UPDATE tables SET status = 'empty' WHERE id = $1", [fromId]);
  return NextResponse.json({ ok: true });
}

