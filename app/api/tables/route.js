import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

export async function GET() {
  var tables = await query('SELECT id, name, status, x, y FROM tables WHERE active = TRUE ORDER BY id');
  var items = await query(
    "SELECT o.table_id, o.id AS order_id, i.id, i.name, i.price, i.qty, i.status " +
    "FROM orders o JOIN order_items i ON i.order_id = o.id " +
    "WHERE o.status = 'open' ORDER BY i.id"
  );
  return NextResponse.json({ tables: tables, items: items });
}

// body: { name } 테이블 추가 (삭제됐던 이름이면 복구)
export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var name = String(b.name || '').trim();
  if (!name) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var ex = await query('SELECT id, active FROM tables WHERE name = $1', [name]);
  if (ex.length) {
    if (ex[0].active) return NextResponse.json({ error: 'duplicate' }, { status: 409 });
    await query("UPDATE tables SET active = TRUE, status = 'empty' WHERE id = $1", [ex[0].id]);
    return NextResponse.json({ ok: true, id: ex[0].id });
  }
  var rows = await query('INSERT INTO tables (name) VALUES ($1) RETURNING id', [name]);
  return NextResponse.json({ ok: true, id: rows[0].id });
}

// ?id=  테이블 삭제 (주문 진행 중이면 거부, 결제 이력 보존을 위해 비활성 처리)
export async function DELETE(req) {
  var url = new URL(req.url);
  var id = parseInt(url.searchParams.get('id'), 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  var open = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' LIMIT 1", [id]);
  if (open.length) return NextResponse.json({ error: 'open order' }, { status: 409 });
  await query("UPDATE tables SET active = FALSE, status = 'empty' WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}
