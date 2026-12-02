import { NextResponse } from 'next/server';
import { query } from '../../../../../lib/db';

export var dynamic = 'force-dynamic';

// 개별 주문 항목 수량 1개만 감소 혹은 항목 삭제
export async function DELETE(req, ctx) {
  var itemId = parseInt(ctx.params.id, 10);
  if (!itemId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var item = await query('SELECT order_id, price, qty FROM order_items WHERE id = $1', [itemId]);
  if (!item.length) return NextResponse.json({ error: 'not found' }, { status: 404 });

  var orderId = item[0].order_id;
  var price = item[0].price;
  var qty = item[0].qty;

  if (qty > 1) {
    // 수량이 2개 이상이면 qty를 1개 줄이고 total 차감
    await query('UPDATE order_items SET qty = qty - 1 WHERE id = $1', [itemId]);
    await query('UPDATE orders SET total = GREATEST(0, total - $1) WHERE id = $2', [price, orderId]);
  } else {
    // 수량이 1개면 해당 주문 항목 행 자체를 삭제
    await query('DELETE FROM order_items WHERE id = $1', [itemId]);
    await query('UPDATE orders SET total = GREATEST(0, total - $1) WHERE id = $2', [price, orderId]);
  }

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

