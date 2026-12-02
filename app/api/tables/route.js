import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

var schemaChecked = false;
async function ensureMergedCol() {
  if (schemaChecked) return;
  try {
    await query('ALTER TABLE tables ADD COLUMN IF NOT EXISTS merged_to INTEGER');
  } catch (e) {}
  schemaChecked = true;
}

export async function GET() {
  await ensureMergedCol();
  var tables = await query('SELECT id, name, status, x, y, merged_to FROM tables WHERE active = TRUE ORDER BY id');
  var items = await query(
    "SELECT o.table_id, o.id AS order_id, i.id, i.name, i.price, i.qty, i.status " +
    "FROM orders o JOIN order_items i ON i.order_id = o.id " +
    "WHERE o.status = 'open' ORDER BY i.id"
  );
  return NextResponse.json({ tables: tables, items: items });
}

// body: { name } 테이블 추가 (삭제됐던 이름이면 복구)
export async function POST(req) {
  await ensureMergedCol();
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var name = String(b.name || '').trim();
  if (!name) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  var ex = await query('SELECT id, active FROM tables WHERE name = $1', [name]);
  if (ex.length) {
    if (ex[0].active) return NextResponse.json({ error: 'duplicate' }, { status: 409 });
    await query("UPDATE tables SET active = TRUE, status = 'empty', merged_to = NULL WHERE id = $1", [ex[0].id]);
    return NextResponse.json({ ok: true, id: ex[0].id });
  }
  var rows = await query('INSERT INTO tables (name) VALUES ($1) RETURNING id', [name]);
  return NextResponse.json({ ok: true, id: rows[0].id });
}

// ?id= 테이블 삭제 (주문 진행 중이거나 합석 중이면 거부)
export async function DELETE(req) {
  await ensureMergedCol();
  var url = new URL(req.url);
  var id = parseInt(url.searchParams.get('id'), 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  var open = await query("SELECT id FROM orders WHERE table_id = $1 AND status = 'open' LIMIT 1", [id]);
  if (open.length) return NextResponse.json({ error: 'open order' }, { status: 409 });
  await query("UPDATE tables SET merged_to = NULL WHERE merged_to = $1", [id]);
  await query("UPDATE tables SET active = FALSE, status = 'empty', merged_to = NULL WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}