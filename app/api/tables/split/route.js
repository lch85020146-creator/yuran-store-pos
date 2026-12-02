import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

// body: { fromId, toId, itemIds: [order_items.id] } — 선택 항목을 toId 주문으로 이동
export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var fromId = parseInt(b.fromId, 10), toId = parseInt(b.toId, 10);
  var raw = b.itemIds;
  if (!fromId || !toId || fromId === toId || Object.prototype.toString.call(raw) !== '[object Array]' || !raw.length) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  var ids = [];
  for (var i = 0; i < raw.length; i++) {
    var n = parseInt(raw[i], 10);
    if (n) ids.push(n);
  }
  if (!ids.length) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var f = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' ORDER BY id LIMIT 1", [fromId]);
  if (!f.length) return NextResponse.json({ error: 'no open order' }, { status: 404 });
  var fromOrder = f[0].id;

  var own = await query('SELECT id FROM order_items WHERE order_id = $1 AND id = ANY($2::int[])', [fromOrder, ids]);
  if (!own.length) return NextResponse.json({ error: 'no items' }, { status: 400 });
  var moveIds = [];
  for (var k = 0; k < own.length; k++) moveIds.push(own[k].id);

  var t = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' ORDER BY id LIMIT 1", [toId]);
  var toOrder;
  if (t.length) {
    toOrder = t[0].id;
  } else {
    var c = await query("INSERT INTO orders (table_id, status) VALUES ($1, 'open') RETURNING id", [toId]);
    toOrder = c[0].id;
  }
  await query('UPDATE order_items SET order_id = $1 WHERE id = ANY($2::int[])', [toOrder, moveIds]);
  await query("UPDATE tables SET status = 'occupied' WHERE id = $1", [toId]);

  var left = await query('SELECT COUNT(*) AS n FROM order_items WHERE order_id = $1', [fromOrder]);
  if (parseInt(left[0].n, 10) === 0) {
    await query('DELETE FROM orders WHERE id = $1', [fromOrder]);
    await query("UPDATE tables SET status = 'empty' WHERE id = $1", [fromId]);
  }
  return NextResponse.json({ ok: true, moved: moveIds.length });
}
