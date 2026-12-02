import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export async function POST(req) {
  try {
    await query('ALTER TABLE tables ADD COLUMN IF NOT EXISTS merged_to INTEGER');
  } catch (e) {}

  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }

  var rawIds = [];
  if (Object.prototype.toString.call(b.tableIds) === '[object Array]') {
    rawIds = b.tableIds;
  } else if (b.fromId && b.toId) {
    rawIds = [b.toId, b.fromId];
  }

  var selectedMap = {};
  for (var i = 0; i < rawIds.length; i++) {
    var tid = parseInt(rawIds[i], 10);
    if (tid) selectedMap[tid] = true;
  }

  var allTables = await query('SELECT id, name, status, merged_to FROM tables WHERE active = TRUE ORDER BY id');
  var tableMap = {};
  for (var j = 0; j < allTables.length; j++) {
    tableMap[allTables[j].id] = allTables[j];
  }

  // 이미 합석된 테이블이 포함된 경우 같은 그룹 전체 포함
  for (var k = 0; k < allTables.length; k++) {
    var t = allTables[k];
    if (selectedMap[t.id] && t.merged_to && tableMap[t.merged_to]) {
      selectedMap[t.merged_to] = true;
    }
  }
  for (var m = 0; m < allTables.length; m++) {
    var t2 = allTables[m];
    if (t2.merged_to && selectedMap[t2.merged_to]) {
      selectedMap[t2.id] = true;
    }
  }

  var groupIds = [];
  for (var n = 0; n < allTables.length; n++) {
    if (selectedMap[allTables[n].id]) groupIds.push(allTables[n].id);
  }

  if (groupIds.length < 2) {
    return NextResponse.json({ error: '2개 이상의 테이블을 선택하세요.' }, { status: 400 });
  }

  // 기존에 열린 주문이 있으면 그 테이블을 대표(master)로, 모두 빈 테이블이면 가장 앞 번호를 대표로 설정
  var openOrders = await query(
    "SELECT id, table_id FROM orders WHERE status = 'open' AND table_id = ANY($1::int[]) ORDER BY id",
    [groupIds]
  );

  var masterId = openOrders.length ? openOrders[0].table_id : groupIds[0];

  if (openOrders.length > 1) {
    var keepOrderId = openOrders[0].id;
    for (var o = 1; o < openOrders.length; o++) {
      await query('UPDATE order_items SET order_id = $1 WHERE order_id = $2', [keepOrderId, openOrders[o].id]);
      await query('DELETE FROM orders WHERE id = $1', [openOrders[o].id]);
    }
    var sumRow = await query('SELECT COALESCE(SUM(price * qty), 0) AS total FROM order_items WHERE order_id = $1', [keepOrderId]);
    await query('UPDATE orders SET total = $1 WHERE id = $2', [parseInt(sumRow[0].total, 10), keepOrderId]);
  }

  var childIds = [];
  for (var c = 0; c < groupIds.length; c++) {
    if (groupIds[c] !== masterId) childIds.push(groupIds[c]);
  }

  await query('UPDATE tables SET merged_to = NULL WHERE id = $1', [masterId]);
  if (childIds.length) {
    await query("UPDATE tables SET merged_to = $1, status = 'empty' WHERE id = ANY($2::int[])", [masterId, childIds]);
  }
  if (openOrders.length) {
    await query("UPDATE tables SET status = 'occupied' WHERE id = $1", [masterId]);
  }

  return NextResponse.json({ ok: true, masterId: masterId });
}