import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

var schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS closed BOOLEAN NOT NULL DEFAULT FALSE');
  await query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS closed BOOLEAN NOT NULL DEFAULT FALSE');
  schemaReady = true;
}

export async function GET(req) {
  await ensureSchema();
  var url = new URL(req.url);
  var period = url.searchParams.get('period') || 'day';

  var salesQuery = '';
  var expensesQuery = '';

  if (period === 'year') {
    salesQuery = `
      SELECT TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY') || '년' AS label, COALESCE(SUM(total), 0) AS total
      FROM orders WHERE status = 'paid'
      GROUP BY TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY')
      ORDER BY label ASC
    `;
    expensesQuery = `
      SELECT TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY') || '년' AS label, COALESCE(SUM(amount), 0) AS total, category
      FROM expenses
      GROUP BY TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY'), category
      ORDER BY label ASC
    `;
  } else if (period === 'month') {
    salesQuery = `
      SELECT 
        CASE 
          WHEN SUBSTRING(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 1, 1) = '0' THEN SUBSTRING(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 2, 1) || '월'
          ELSE TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM') || '월'
        END AS label, 
        TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS sk,
        COALESCE(SUM(total), 0) AS total
      FROM orders WHERE status = 'paid'
      GROUP BY TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM')
      ORDER BY sk ASC
    `;
    expensesQuery = `
      SELECT 
        CASE 
          WHEN SUBSTRING(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 1, 1) = '0' THEN SUBSTRING(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 2, 1) || '월'
          ELSE TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM') || '월'
        END AS label, 
        TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS sk,
        COALESCE(SUM(amount), 0) AS total, category
      FROM expenses
      GROUP BY TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM'), category
      ORDER BY sk ASC
    `;
  } else if (period === 'week') {
    salesQuery = `
      SELECT 
        CASE 
          WHEN SUBSTRING(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 1, 1) = '0' THEN SUBSTRING(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 2, 1) || '월 '
          ELSE TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM') || '월 '
        END || LEAST(CEIL(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text || '주' AS label,
        TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') || '-' || LEAST(CEIL(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text AS sk,
        COALESCE(SUM(total), 0) AS total
      FROM orders WHERE status = 'paid'
      GROUP BY TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM'), LEAST(CEIL(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)
      ORDER BY sk ASC
    `;

    expensesQuery = `
      SELECT 
        CASE 
          WHEN SUBSTRING(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 1, 1) = '0' THEN SUBSTRING(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM'), 2, 1) || '월 '
          ELSE TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'MM') || '월 '
        END || LEAST(CEIL(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text || '주' AS label,
        TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') || '-' || LEAST(CEIL(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text AS sk,
        COALESCE(SUM(amount), 0) AS total, category
      FROM expenses
      GROUP BY TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM'), LEAST(CEIL(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4), category
      ORDER BY sk ASC
    `;

  } else {
    salesQuery = `
      SELECT TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD') AS label, COALESCE(SUM(total), 0) AS total
      FROM orders WHERE status = 'paid' AND closed = FALSE
      GROUP BY TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD')
      ORDER BY label ASC
    `;
    expensesQuery = `
      SELECT TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD') AS label, COALESCE(SUM(amount), 0) AS total, category
      FROM expenses WHERE closed = FALSE
      GROUP BY TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD'), category
      ORDER BY label ASC
    `;
  }

  var salesRes = await query(salesQuery);
  var expensesRes = await query(expensesQuery);
  var rawExpenses = await query('SELECT id, description, amount, category, TO_CHAR(spent_at AT TIME ZONE \'Asia/Seoul\', \'YYYY-MM-DD HH24:MI\') AS spent_at FROM expenses' + (period === 'day' ? ' WHERE closed = FALSE' : '') + ' ORDER BY spent_at DESC LIMIT 100');

  return NextResponse.json({
    sales: salesRes,
    expensesSummary: expensesRes,
    expenses: rawExpenses
  });
}

export async function POST(req) {
  var url = new URL(req.url);
  var action = url.searchParams.get('action');

  if (action === 'daily_close') {
    try {
      await query(`
        CREATE TABLE IF NOT EXISTS daily_closings (
          id SERIAL PRIMARY KEY,
          closed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          sales INTEGER NOT NULL DEFAULT 0,
          expense INTEGER NOT NULL DEFAULT 0
        )
      `);

      await ensureSchema();

      // 아직 마감되지 않은 매출/지출 = 오늘 정산 대상
      // 마감 처리와 합계 계산을 한 문장으로 원자 실행 (사이에 결제가 끼어들어 누락되는 것 방지)
      // 삭제하지 않고 closed 표시만 → 주간/월간/연간 장부에 그대로 누적
      var closeRes = await query(`
        WITH o AS (
          UPDATE orders SET closed = TRUE WHERE status = 'paid' AND closed = FALSE RETURNING total
        ), e AS (
          UPDATE expenses SET closed = TRUE WHERE closed = FALSE RETURNING amount
        ), ins AS (
          INSERT INTO daily_closings (sales, expense)
          SELECT COALESCE((SELECT SUM(total) FROM o), 0), COALESCE((SELECT SUM(amount) FROM e), 0)
          RETURNING sales, expense
        )
        SELECT sales, expense FROM ins
      `);
      var todaySales = parseInt(closeRes[0].sales, 10);
      var todayExp = parseInt(closeRes[0].expense, 10);

      // 홀 초기화: 미결제(open) 주문만 정리하고 테이블을 비운다.
      await query("DELETE FROM orders WHERE status = 'open'");
      await query("UPDATE tables SET status = 'empty'");

      return NextResponse.json({ ok: true, todaySales: todaySales, todayExpense: todayExp });
    } catch (err) {
      console.error('Daily close error:', err);
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var description = String(b.description || '').trim();
  var amount = parseInt(b.amount, 10);
  var category = String(b.category || '기타').trim();
  var spentAt = b.spentAt ? String(b.spentAt) : null;

  if (!description || !isFinite(amount) || amount < 0) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  var res;
  if (spentAt) {
    res = await query(
      'INSERT INTO expenses (description, amount, category, spent_at) VALUES ($1, $2, $3, $4) RETURNING id, description, amount, category, TO_CHAR(spent_at AT TIME ZONE \'Asia/Seoul\',\'YYYY-MM-DD HH24:MI\') AS spent_at',
      [description, amount, category, spentAt]
    );
  } else {
    res = await query(
      'INSERT INTO expenses (description, amount, category) VALUES ($1, $2, $3) RETURNING id, description, amount, category, TO_CHAR(spent_at AT TIME ZONE \'Asia/Seoul\',\'YYYY-MM-DD HH24:MI\') AS spent_at',
      [description, amount, category]
    );
  }
  return NextResponse.json({ expense: res[0] });
}

export async function PUT(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  var id = parseInt(b.id, 10);
  var description = String(b.description || '').trim();
  var amount = parseInt(b.amount, 10);
  var category = String(b.category || '기타').trim();

  if (!id || !description || !isFinite(amount) || amount < 0) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  var spentAt = b.spentAt ? String(b.spentAt) : null;
  var res = await query(
    'UPDATE expenses SET description = $1, amount = $2, category = $3, spent_at = COALESCE($5::timestamptz, spent_at) WHERE id = $4 RETURNING id, description, amount, category, TO_CHAR(spent_at AT TIME ZONE \'Asia/Seoul\',\'YYYY-MM-DD HH24:MI\') AS spent_at',
    [description, amount, category, id, spentAt]
  );
  if (!res.length) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json({ expense: res[0] });
}

export async function DELETE(req) {
  var url = new URL(req.url);
  var id = parseInt(url.searchParams.get('id'), 10);
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  await query('DELETE FROM expenses WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}

