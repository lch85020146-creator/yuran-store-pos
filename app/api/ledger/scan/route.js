import { NextResponse } from 'next/server';

export var dynamic = 'force-dynamic';

export async function POST(req) {
  var b = {};
  try { b = await req.json(); } catch (e) { b = {}; }
  if (!b.image) return NextResponse.json({ error: 'no image' }, { status: 400 });

  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  var r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: '이 사진은 영수증 또는 거래명세서이다. 상호명/거래처명을 description, 총 금액을 정수 원으로 amount, 지출 카테고리(식자재, 공과금, 인건비, 임대료, 소모품, 기타 중 하나)를 category, 거래 일시(YYYY-MM-DD 형식, 알 수 없으면 빈 문자열)를 spentAt으로 추정하여 JSON으로만 답하라: {"description":"","amount":0,"category":"식자재","spentAt":""}' },
          { inline_data: { mime_type: b.mime || 'image/jpeg', data: b.image } }
        ]
      }],
      generationConfig: {
        response_mime_type: 'application/json',
        thinkingConfig: { thinkingBudget: 0 }
      }
    })
  });

  if (!r.ok) return NextResponse.json({ error: 'gemini failed' }, { status: 502 });
  var j = await r.json();
  var text = '';
  try { text = j.candidates[0].content.parts[0].text; } catch (e) { text = ''; }
  var parsed;
  try { parsed = JSON.parse(text); } catch (e) { return NextResponse.json({ error: 'parse failed' }, { status: 502 }); }

  var description = String(parsed.description || '영수증 지출').trim();
  var amount = parseInt(parsed.amount, 10) || 0;
  var category = String(parsed.category || '기타').trim();
  var spentAt = String(parsed.spentAt || '').trim();

  return NextResponse.json({
    description: description,
    amount: amount,
    category: category,
    spentAt: spentAt
  });
}
