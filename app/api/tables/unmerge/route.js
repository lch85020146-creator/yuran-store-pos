import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var tableId = parseInt(b.tableId, 10);
  if (!tableId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  try {
    await query('UPDATE tables SET merged_to = NULL WHERE merged_to = $1', [tableId]);
  } catch (e) {}

  return NextResponse.json({ ok: true });
}