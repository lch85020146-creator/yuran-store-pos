import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

export async function GET() {
  var rows = await query(
    "SELECT i.id, i.name, i.qty, i.created_at, t.name AS table_name " +
    "FROM order_items i JOIN orders o ON o.id = i.order_id JOIN tables t ON t.id = o.table_id " +
    "WHERE i.status = 'pending' AND o.status = 'open' ORDER BY i.id"
  );
  return NextResponse.json({ items: rows });
}

// body: { id } 조리 완료 처리
export async function POST(req) {
  var b = await req.json();
  var id = parseInt(b.id, 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  await query("UPDATE order_items SET status = 'done' WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}
