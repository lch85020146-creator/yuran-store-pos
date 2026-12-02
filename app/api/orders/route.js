import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

// body: { tableId, items: [{ menuId, qty }] }
export async function POST(req) {
  var b = await req.json();
  var tableId = parseInt(b.tableId, 10);
  var list = b.items || [];
  if (!tableId || !list.length) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  var open = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' LIMIT 1", [tableId]);
  var orderId;
  if (open.length) {
    orderId = open[0].id;
  } else {
    var created = await query('INSERT INTO orders (table_id) VALUES ($1) RETURNING id', [tableId]);
    orderId = created[0].id;
  }

  var added = 0;
  for (var i = 0; i < list.length; i++) {
    var qty = parseInt(list[i].qty, 10);
    var menuId = parseInt(list[i].menuId, 10);
    if (!qty || qty < 1 || !menuId) continue;
    var m = await query('SELECT id, name, price FROM menus WHERE id = $1 AND active = TRUE', [menuId]);
    if (!m.length) continue;
    await query(
      'INSERT INTO order_items (order_id, menu_id, name, price, qty) VALUES ($1, $2, $3, $4, $5)',
      [orderId, m[0].id, m[0].name, m[0].price, qty]
    );
    added += qty * m[0].price;
  }

  await query('UPDATE orders SET total = total + $1 WHERE id = $2', [added, orderId]);
  await query("UPDATE tables SET status = 'occupied' WHERE id = $1", [tableId]);
  return NextResponse.json({ ok: true, orderId: orderId });
}

// ?id= 개별 주문 항목 취소
export async function DELETE(req) {
  var url = new URL(req.url);
  var id = parseInt(url.searchParams.get('id'), 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var item = await query('SELECT order_id, price, qty FROM order_items WHERE id = $1', [id]);
  if (!item.length) return NextResponse.json({ error: 'not found' }, { status: 404 });

  var orderId = item[0].order_id;
  var sub = item[0].price * item[0].qty;

  await query('DELETE FROM order_items WHERE id = $1', [id]);
  await query('UPDATE orders SET total = GREATEST(0, total - $1) WHERE id = $2', [sub, orderId]);

  var left = await query('SELECT COUNT(*) AS n FROM order_items WHERE order_id = $1', [orderId]);
  if (parseInt(left[0].n, 10) === 0) {
    var ord = await query('SELECT table_id FROM orders WHERE id = $1', [orderId]);
    await query('DELETE FROM orders WHERE id = $1', [orderId]);
    if (ord.length) {
      await query("UPDATE tables SET status = 'empty' WHERE id = $1", [ord[0].id]);
    }
  }

  return NextResponse.json({ ok: true });
}

