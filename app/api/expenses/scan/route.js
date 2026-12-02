import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';

// body: { image: base64(JPEG, no prefix), save?: boolean }
// Gemini Vision으로 영수증에서 항목/금액 추출
export async function POST(req) {
  var b = await req.json();
  if (!b.image) return NextResponse.json({ error: 'no image' }, { status: 400 });

  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' +
    process.env.GEMINI_API_KEY;
  var r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: '영수증에서 가게명(description)과 총 결제금액(amount, 정수 원)을 JSON {"description":"","amount":0}으로만 답하라.' },
          { inline_data: { mime_type: 'image/jpeg', data: b.image } }
        ]
      }],
      generationConfig: { response_mime_type: 'application/json' }
    })
  });
  if (!r.ok) return NextResponse.json({ error: 'gemini failed' }, { status: 502 });
  var j = await r.json();
  var text = '';
  try { text = j.candidates[0].content.parts[0].text; } catch (e) { text = ''; }
  var parsed;
  try { parsed = JSON.parse(text); } catch (e) { return NextResponse.json({ error: 'parse failed' }, { status: 502 }); }

  var amount = parseInt(parsed.amount, 10) || 0;
  var description = String(parsed.description || '영수증');
  if (b.save) {
    await query('INSERT INTO expenses (description, amount) VALUES ($1, $2)', [description, amount]);
  }
  return NextResponse.json({ description: description, amount: amount });
}
