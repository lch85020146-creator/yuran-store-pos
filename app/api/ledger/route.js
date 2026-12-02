import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export const dynamic = 'force-dynamic';

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  // 필수 컬럼들이 없으면 자동으로 테이블에 추가하도록 안전장치 강화
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP');
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount NUMERIC DEFAULT 0');
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount NUMERIC DEFAULT 0');
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS total NUMERIC DEFAULT 0');
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS price NUMERIC DEFAULT 0');
  
  await query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP');
  await query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS amount NUMERIC DEFAULT 0');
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

  // 존재하는 어떤 금액 컬럼이든 찾아내어 에러 없이 합산
  const salesQuery = `
    SELECT period_key, SUM(COALESCE(total_amount, amount, total, price, 0)) as total_sales, COUNT(*) as order_count 
    FROM (
      SELECT total_amount, amount, total, price, TO_CHAR(COALESCE(paid_at, created_at, CURRENT_TIMESTAMP), '${dateFormat}') as period_key 
      FROM orders
    ) sub 
    GROUP BY period_key 
    ORDER BY period_key DESC
  `;

  const expensesQuery = `
    SELECT period_key, SUM(amount) as total_expenses 
    FROM (
      SELECT amount, TO_CHAR(COALESCE(paid_at, CURRENT_TIMESTAMP), '${dateFormat}') as period_key 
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