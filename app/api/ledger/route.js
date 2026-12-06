import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export var dynamic = 'force-dynamic';

var DAILY_HISTORY_DAYS = 7;

var schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS closed BOOLEAN NOT NULL DEFAULT FALSE');
  await query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS closed BOOLEAN NOT NULL DEFAULT FALSE');
  schemaReady = true;
}

export async function GET(req) {
  try {
    await ensureSchema();
    var url = new URL(req.url);
    var period = url.searchParams.get('period') || 'day';

    var salesQuery = '';
    var expensesQuery = '';

    if (period === 'year') {
      salesQuery = `
        SELECT label, method, COALESCE(SUM(total), 0) AS total
        FROM (
          SELECT
            TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY') || '년' AS label,
            (CASE WHEN payment_method = 'cash' THEN 'cash' ELSE 'card' END) AS method,
            total
          FROM orders WHERE status = 'paid'
        ) sub
        GROUP BY label, method
        ORDER BY label ASC
      `;
      expensesQuery = `
        SELECT label, COALESCE(SUM(amount), 0) AS total, category
        FROM (
          SELECT
            TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY') || '년' AS label,
            amount,
            category
          FROM expenses
        ) sub
        GROUP BY label, category
        ORDER BY label ASC
      `;
    } else if (period === 'month') {
      salesQuery = `
        SELECT
          LTRIM(SUBSTRING(sk, 6, 2), '0') || '월' AS label,
          sk,
          method,
          COALESCE(SUM(total), 0) AS total
        FROM (
          SELECT
            TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS sk,
            (CASE WHEN payment_method = 'cash' THEN 'cash' ELSE 'card' END) AS method,
            total
          FROM orders WHERE status = 'paid'
        ) sub
        GROUP BY sk, method
        ORDER BY sk ASC
      `;
      expensesQuery = `
        SELECT
          LTRIM(SUBSTRING(sk, 6, 2), '0') || '월' AS label,
          sk,
          COALESCE(SUM(amount), 0) AS total,
          category
        FROM (
          SELECT
            TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS sk,
            amount,
            category
          FROM expenses
        ) sub
        GROUP BY sk, category
        ORDER BY sk ASC
      `;
    } else if (period === 'week') {
      salesQuery = `
        SELECT
          LTRIM(SUBSTRING(ym, 6, 2), '0') || '월 ' || wk || '주' AS label,
          ym || '-' || wk AS sk,
          method,
          COALESCE(SUM(total), 0) AS total
        FROM (
          SELECT
            TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS ym,
            LEAST(CEIL(TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text AS wk,
            (CASE WHEN payment_method = 'cash' THEN 'cash' ELSE 'card' END) AS method,
            total
          FROM orders WHERE status = 'paid'
        ) sub
        GROUP BY ym, wk, method
        ORDER BY ym ASC, wk ASC
      `;
      expensesQuery = `
        SELECT
          LTRIM(SUBSTRING(ym, 6, 2), '0') || '월 ' || wk || '주' AS label,
          ym || '-' || wk AS sk,
          COALESCE(SUM(amount), 0) AS total,
          category
        FROM (
          SELECT
            TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM') AS ym,
            LEAST(CEIL(TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'DD')::numeric / 7), 4)::text AS wk,
            amount,
            category
          FROM expenses
        ) sub
        GROUP BY ym, wk, category
        ORDER BY ym ASC, wk ASC
      `;
    } else {
      salesQuery = `
        SELECT label, method, COALESCE(SUM(total), 0) AS total
        FROM (
          SELECT
            TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD') AS label,
            (CASE WHEN payment_method = 'cash' THEN 'cash' ELSE 'card' END) AS method,
            total
          FROM orders WHERE status = 'paid' AND closed = FALSE
        ) sub
        GROUP BY label, method
        ORDER BY label ASC
      `;
      expensesQuery = `
        SELECT label, COALESCE(SUM(amount), 0) AS total, category
        FROM (
          SELECT
            TO_CHAR((COALESCE(spent_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD') AS label,
            amount,
            category
          FROM expenses WHERE closed = FALSE
        ) sub
        GROUP BY label, category
        ORDER BY label ASC
      `;
    }

    var salesRes = await query(salesQuery);
    var expensesRes = await query(expensesQuery);
    var rawExpenses = await query(
      'SELECT id, description, amount, category, TO_CHAR(spent_at AT TIME ZONE \'Asia/Seoul\', \'YYYY-MM-DD HH24:MI\') AS spent_at FROM expenses' +
      (period === 'day' ? ' WHERE closed = FALSE' : '') +
      ' ORDER BY spent_at DESC LIMIT 100'
    );

    var dailyHistory = [];
    if (period === 'day') {
      dailyHistory = await query(
        `SELECT label, method, COALESCE(SUM(total), 0) AS total
         FROM (
           SELECT
             TO_CHAR((COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul'), 'YYYY-MM-DD') AS label,
             (CASE WHEN payment_method = 'cash' THEN 'cash' ELSE 'card' END) AS method,
             total
           FROM orders
           WHERE status = 'paid'
             AND (COALESCE(paid_at, NOW()) AT TIME ZONE 'Asia/Seoul')::date >= (NOW() AT TIME ZONE 'Asia/Seoul')::date - ($1::int - 1)
         ) sub
         GROUP BY label, method
         ORDER BY label DESC`,
        [DAILY_HISTORY_DAYS]
      );
    }

    return NextResponse.json({
      sales: salesRes,
      expensesSummary: expensesRes,
      expenses: rawExpenses,
      dailyHistory: dailyHistory
    });
  } catch (err) {
    console.error('Ledger GET error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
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