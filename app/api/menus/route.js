import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

export async function GET() {
  var rows = await query('SELECT id, name, price, category FROM menus WHERE active = TRUE ORDER BY category, id');
  return NextResponse.json({ menus: rows });
}

export async function POST(req) {
  var b = await req.json();
  if (!b.name || typeof b.price !== 'number') {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  var rows = await query(
    'INSERT INTO menus (name, price, category) VALUES ($1, $2, $3) RETURNING id, name, price, category',
    [b.name, b.price, b.category || '기타']
  );
  return NextResponse.json({ menu: rows[0] });
}

export async function PUT(req) {
  var b = await req.json();
  var id = parseInt(b.id, 10);
  var name = typeof b.name === 'string' ? b.name.trim() : '';
  var price = parseInt(b.price, 10);
  if (!id || !name || !isFinite(price) || price < 0) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  var rows = await query(
    'UPDATE menus SET name = $1, price = $2 WHERE id = $3 AND active = TRUE RETURNING id, name, price, category',
    [name, price, id]
  );
  if (!rows.length) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  return NextResponse.json({ menu: rows[0] });
}

// ?id= 로 메뉴 삭제 (주문 이력 보존을 위해 비활성 처리)
export async function DELETE(req) {
  var url = new URL(req.url);
  var id = parseInt(url.searchParams.get('id'), 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  await query('UPDATE menus SET active = FALSE WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}