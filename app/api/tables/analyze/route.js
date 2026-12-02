import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

export var dynamic = 'force-dynamic';

function clamp(n) {
  n = parseFloat(n);
  if (!isFinite(n)) return null;
  if (n < 0) n = 0;
  if (n > 100) n = 100;
  return Math.round(n * 10) / 10;
}

export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  if (!b.image) return NextResponse.json({ error: 'no image' }, { status: 400 });

  var r = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: '이 사진은 매장 홀을 위에서/정면에서 찍은 것이다. 사진 속 모든 테이블의 번호(테이블에 적힌 번호, 없으면 왼쪽 위부터 1,2,3 순서)와 각 테이블 중심의 위치를 사진 가로(x)·세로(y) 기준 0~100 퍼센트로 추정하라. JSON 배열만 답하라: [{"number":"1","x":25.5,"y":40.0}]' },
            { inline_data: { mime_type: b.mime || 'image/jpeg', data: b.image } }
          ]
        }],
        generationConfig: {
          response_mime_type: 'application/json',
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    }
  );
  if (!r.ok) return NextResponse.json({ error: 'gemini failed' }, { status: 502 });
  var j = await r.json();
  var text = '';
  try { text = j.candidates[0].content.parts[0].text; } catch (e) { text = ''; }
  var parsed;
  try { parsed = JSON.parse(text); } catch (e) { return NextResponse.json({ error: 'parse failed' }, { status: 502 }); }
  var list = Object.prototype.toString.call(parsed) === '[object Array]' ? parsed : (parsed && parsed.tables) || [];
  if (Object.prototype.toString.call(list) !== '[object Array]') list = [];

  var seen = {};
  var clean = [];
  for (var i = 0; i < list.length && clean.length < 100; i++) {
    var it = list[i] || {};
    var name = String(it.number != null ? it.number : (it.name != null ? it.name : '')).trim();
    var x = clamp(it.x), y = clamp(it.y);
    if (!name || name.length > 20 || x === null || y === null || seen[name]) continue;
    seen[name] = 1;
    clean.push({ name: name, x: x, y: y });
  }
  if (!clean.length) return NextResponse.json({ error: 'no tables found' }, { status: 422 });

  for (var k = 0; k < clean.length; k++) {
    await query(
      'INSERT INTO tables (name, x, y) VALUES ($1, $2, $3) ' +
      'ON CONFLICT (name) DO UPDATE SET x = EXCLUDED.x, y = EXCLUDED.y',
      [clean[k].name, clean[k].x, clean[k].y]
    );
  }
  var tables = await query('SELECT id, name, status, x, y FROM tables ORDER BY id');
  return NextResponse.json({ tables: tables, detected: clean });
}

