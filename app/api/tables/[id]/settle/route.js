import { NextResponse } from 'next/server';
import { query } from '../../../../../lib/db';

// body: { method: 'cash' | 'card' | 'clear' }
export async function POST(req, ctx) {
  var tableId = parseInt(ctx.params.id, 10);
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var method = b.method;
  if (!tableId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var open = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' LIMIT 1", [tableId]);
  if (!open.length) {
    await query("UPDATE tables SET status = 'empty' WHERE id = $1", [tableId]);
    try { await query("UPDATE tables SET merged_to = NULL, status = 'empty' WHERE merged_to = $1", [tableId]); } catch (e) {}
    return NextResponse.json({ ok: true });
  }
  var orderId = open[0].id;

  if (method === 'clear') {
    await query('DELETE FROM order_items WHERE order_id = $1', [orderId]);
    await query('DELETE FROM orders WHERE id = $1', [orderId]);
    await query("UPDATE tables SET status = 'empty' WHERE id = $1", [tableId]);
    try { await query("UPDATE tables SET merged_to = NULL, status = 'empty' WHERE merged_to = $1", [tableId]); } catch (e) {}
    return NextResponse.json({ ok: true, cleared: true });
  }

  var payMethod = method === 'card' ? 'card' : 'cash';
  var sum = await query('SELECT COALESCE(SUM(price * qty), 0) AS total FROM order_items WHERE order_id = $1', [orderId]);
  var total = parseInt(sum[0].total, 10);

  await query(
    "UPDATE orders SET status = 'paid', total = $1, payment_method = $2, paid_at = NOW() WHERE id = $3",
    [total, payMethod, orderId]
  );
  await query("UPDATE order_items SET status = 'done' WHERE order_id = $1", [orderId]);
  await query("UPDATE tables SET status = 'empty' WHERE id = $1", [tableId]);
  try { await query("UPDATE tables SET merged_to = NULL, status = 'empty' WHERE merged_to = $1", [tableId]); } catch (e) {}
  return NextResponse.json({ ok: true, orderId: orderId, total: total, method: payMethod });
}