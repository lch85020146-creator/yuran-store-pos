import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export async function POST() {
  try {
    try { await query('DELETE FROM order_items'); } catch (e) {}
    await query('DELETE FROM orders');
    await query('DELETE FROM expenses');
    try { await query('DELETE FROM daily_closings'); } catch (e) {}
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Ledger reset error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}