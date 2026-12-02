'use client';
import { useState, useEffect, useRef } from 'react';
import { tap } from '../../lib/tap';
import { PortLink } from '../../lib/PortLink';

export default function KitchenPage() {
  var si = useState([]); var items = si[0], setItems = si[1];
  var so = useState(false); var soundOn = so[0], setSoundOn = so[1];
  var ctxRef = useRef(null);
  var soundRef = useRef(false);
  var seen = useRef(null); // 이미 알린 item id 집합 (null = 첫 로드)

  function unlock() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!ctxRef.current) ctxRef.current = new AC();
        if (ctxRef.current.resume) ctxRef.current.resume();
        var buf = ctxRef.current.createBuffer(1, 1, 22050);
        var src = ctxRef.current.createBufferSource();
        src.buffer = buf;
        src.connect(ctxRef.current.destination);
        if (src.start) src.start(0); else src.noteOn(0);
      }
    } catch (e) {}
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (e2) {}
    soundRef.current = true;
    setSoundOn(true);
  }

  function beep() {
    var c = ctxRef.current;
    if (!c) return;
    try {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      g.gain.value = 0.3;
      o.connect(g);
      g.connect(c.destination);
      o.start(0);
      o.stop(c.currentTime + 0.3);
    } catch (e) {}
  }

  function speak(text) {
    try {
      if (!window.speechSynthesis) return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function handle(list) {
    var fresh = [];
    if (seen.current === null) {
      seen.current = {};
    } else {
      for (var i = 0; i < list.length; i++) {
        if (!seen.current[list[i].id]) fresh.push(list[i]);
      }
    }
    for (var k = 0; k < list.length; k++) seen.current[list[k].id] = true;
    if (fresh.length && soundRef.current) {
      beep();
      var msg = '';
      for (var f = 0; f < fresh.length; f++) {
        msg += '테이블 ' + fresh[f].table_name + ', ' + fresh[f].name + ' ' + fresh[f].qty + '개. ';
      }
      speak(msg);
    }
  }

  useEffect(function () {
    var alive = true;
    var timer = null;
    function loop() {
      fetch('/api/kitchen', { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var list = d.items || [];
          handle(list);
          setItems(list);
        })
        .catch(function () {})
        .then(function () { if (alive) timer = setTimeout(loop, 2500); });
    }
    loop();
    return function () { alive = false; clearTimeout(timer); };
  }, []);

  function done(id) {
    fetch('/api/kitchen', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).then(function () {
      setItems(function (l) { return l.filter(function (x) { return x.id !== id; }); });
    });
  }

  var sp = tap(unlock);

  return (
    <div className="page">
      <div className="row between">
        <h2 style={{ margin: '4px 0' }}>주방</h2>
        <PortLink href="/hall" style={{ color: '#93c5fd' }}>홀 화면</PortLink>
      </div>

      {!soundOn ? (
        <button className="green mt" style={{ width: '100%', padding: 20, fontSize: 20 }}
          onTouchEnd={sp.onTouchEnd} onMouseUp={sp.onMouseUp}>소리 알림 켜기</button>
      ) : <div className="muted mt">소리 알림 켜짐</div>}

      <div className="row mt">
        {items.length === 0 ? <p className="muted">대기 중인 주문 없음</p> : null}
        {items.map(function (it) {
          var p = tap(function () { done(it.id); });
          return (
            <div key={it.id} className="card" style={{ width: 220 }}>
              <div className="big">테이블 {it.table_name}</div>
              <div style={{ fontSize: 20, margin: '8px 0' }}>{it.name} x{it.qty}</div>
              <button className="green" style={{ width: '100%' }}
                onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}>완료</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
