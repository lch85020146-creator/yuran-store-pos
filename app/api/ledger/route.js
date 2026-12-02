import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export const dynamic = 'force-dynamic';

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP');
  await query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP');
  schemaReady = true;
}

export async function GET(req) {
  await ensureSchema();
  const url = new URL(req.url);
  const period = url.searchParams.get('period') || 'day';

  let salesQuery = '';
  let expensesQuery = '';

  if (period === 'year') {
    salesQuery = `SELECT TO_CHAR(COALESCE(paid_at, created_at), 'YYYY') as period_key, SUM(total_amount) as total_sales, COUNT(*) as order_count FROM orders WHERE status = 'paid' GROUP BY TO_CHAR(COALESCE(paid_at, created_at), 'YYYY') ORDER BY period_key DESC`;
    expensesQuery = `SELECT TO_CHAR(COALESCE(paid_at, date), 'YYYY') as period_key, SUM(amount) as total_expenses FROM expenses GROUP BY TO_CHAR(COALESCE(paid_at, date), 'YYYY') ORDER BY period_key DESC`;
  } else if (period === 'month') {
    salesQuery = `SELECT TO_CHAR(COALESCE(paid_at, created_at), 'YYYY-MM') as period_key, SUM(total_amount) as total_sales, COUNT(*) as order_count FROM orders WHERE status = 'paid' GROUP BY TO_CHAR(COALESCE(paid_at, created_at), 'YYYY-MM') ORDER BY period_key DESC`;
    expensesQuery = `SELECT TO_CHAR(COALESCE(paid_at, date), 'YYYY-MM') as period_key, SUM(amount) as total_expenses FROM expenses GROUP BY TO_CHAR(COALESCE(paid_at, date), 'YYYY-MM') ORDER BY period_key DESC`;
  } else if (period === 'week') {
    salesQuery = `SELECT TO_CHAR(COALESCE(paid_at, created_at), 'IYYY-IW') as period_key, SUM(total_amount) as total_sales, COUNT(*) as order_count FROM orders WHERE status = 'paid' GROUP BY TO_CHAR(COALESCE(paid_at, created_at), 'IYYY-IW') ORDER BY period_key DESC`;
    expensesQuery = `SELECT TO_CHAR(COALESCE(paid_at, date), 'IYYY-IW') as period_key, SUM(amount) as total_expenses FROM expenses GROUP BY TO_CHAR(COALESCE(paid_at, date), 'IYYY-IW') ORDER BY period_key DESC`;
  } else {
    salesQuery = `SELECT TO_CHAR(COALESCE(paid_at, created_at), 'YYYY-MM-DD') as period_key, SUM(total_amount) as total_sales, COUNT(*) as order_count FROM orders WHERE status = 'paid' GROUP BY TO_CHAR(COALESCE(paid_at, created_at), 'YYYY-MM-DD') ORDER BY period_key DESC`;
    expensesQuery = `SELECT TO_CHAR(COALESCE(paid_at, date), 'YYYY-MM-DD') as period_key, SUM(amount) as total_expenses FROM expenses GROUP BY TO_CHAR(COALESCE(paid_at, date), 'YYYY-MM-DD') ORDER BY period_key DESC`;
  }

  try {
    const salesResult = await query(salesQuery);
    const expensesResult = await query(expensesQuery);
    return NextResponse.json({ sales: salesResult.rows, expenses: expensesResult.rows });
  } catch (error) {
    console.error('Ledger API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}