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

  let dateFormat = 'YYYY-MM-DD';
  if (period === 'year') {
    dateFormat = 'YYYY';
  } else if (period === 'month') {
    dateFormat = 'YYYY-MM';
  } else if (period === 'week') {
    dateFormat = 'IYYY-IW';
  }

  // 대소문자/상태값 차이로 조회 안 되는 문제를 막기 위해 LOWER() 처리 및 다양한 상태 허용
  const salesQuery = `
    SELECT period_key, SUM(total_amount) as total_sales, COUNT(*) as order_count 
    FROM (
      SELECT total_amount, TO_CHAR(COALESCE(paid_at, created_at), '${dateFormat}') as period_key 
      FROM orders 
      WHERE LOWER(status) IN ('paid', 'completed', 'complete', '결제완료')
    ) sub 
    GROUP BY period_key 
    ORDER BY period_key DESC
  `;

  const expensesQuery = `
    SELECT period_key, SUM(amount) as total_expenses 
    FROM (
      SELECT amount, TO_CHAR(COALESCE(paid_at, date), '${dateFormat}') as period_key 
      FROM expenses
    ) sub 
    GROUP BY period_key 
    ORDER BY period_key DESC
  `;

  try {
    const salesResult = await query(salesQuery);
    const expensesResult = await query(expensesQuery);
    return NextResponse.json({ sales: salesResult.rows, expenses: expensesResult.rows });
  } catch (error) {
    console.error('Ledger API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}