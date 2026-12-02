'use client';
import { useState, useEffect } from 'react';
import { tap } from '../../lib/tap';
import { portUrl } from '../../lib/PortLink';

function KeyBtn(props) {
  var p = tap(props.onTap);
  return (
    <button
      type="button"
      disabled={props.disabled}
      onTouchEnd={p.onTouchEnd}
      onMouseUp={p.onMouseUp}
      style={props.style}
    >
      {props.children}
    </button>
  );
}

export default function LedgerLockPage() {
  var sp = useState(''); var pin = sp[0], setPin = sp[1];
  var se = useState(''); var error = se[0], setError = se[1];
  var sb = useState(false); var busy = sb[0], setBusy = sb[1];
  var sn = useState('/ledger'); var nextPath = sn[0], setNextPath = sn[1];

  useEffect(function () {
    if (typeof window !== 'undefined') {
      var m = window.location.search.match(/[?&]next=([^&]+)/);
      if (m && m[1]) {
        var decoded = decodeURIComponent(m[1]);
        if (decoded.indexOf('/') === 0 && decoded.indexOf('//') !== 0) {
          setNextPath(decoded);
        }
      }
    }
  }, []);

  function submit(value) {
    if (busy) return;
    setBusy(true);
    fetch('/api/ledger-lock', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: value })
    })
      .then(function (res) {
        if (res.ok) {
          window.location.replace(portUrl(nextPath));
        } else {
          setError('관리자 PIN이 올바르지 않습니다');
          setPin('');
          setBusy(false);
        }
      })
      .catch(function () {
        setError('네트워크 오류가 발생했습니다');
        setPin('');
        setBusy(false);
      });
  }

  function press(d) {
    if (busy || pin.length >= 4) return;
    var next = pin + d;
    setPin(next);
    setError('');
    if (next.length === 4) submit(next);
  }

  var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'];
  var filled = '';
  var empty = '';
  for (var i = 0; i < pin.length; i++) filled += '●';
  for (var j = 0; j < 4 - pin.length; j++) empty += '○';

  return (
    <div style={{ minHeight: '100vh', background: '#111', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <h1 style={{ fontSize: '20px', marginBottom: '6px' }}>경영 장부 잠금</h1>
      <div style={{ fontSize: '14px', color: '#9ca3af', marginBottom: '14px' }}>관리자 2차 PIN 4자리 입력</div>
      <div style={{ fontSize: '32px', letterSpacing: '12px', height: '44px' }}>
        {filled}
        <span style={{ color: '#555' }}>{empty}</span>
      </div>
      <div style={{ color: '#ff6b6b', height: '24px', marginBottom: '8px' }}>{error}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: '12px' }}>
        {keys.map(function (k, idx) {
          return (
            <KeyBtn
              key={idx}
              disabled={k === '' || busy}
              onTap={function () {
                if (k === '') return;
                if (k === '←') {
                  if (!busy) setPin(pin.slice(0, -1));
                } else {
                  press(k);
                }
              }}
              style={{
                height: '64px',
                fontSize: '24px',
                borderRadius: '10px',
                border: 'none',
                background: k === '' ? 'transparent' : '#333',
                color: '#fff'
              }}
            >
              {k}
            </KeyBtn>
          );
        })}
      </div>
      <a href={portUrl('/hall')} style={{ color: '#93c5fd', fontSize: '15px', marginTop: '24px', textDecoration: 'none' }}>
        ← 홀 화면으로 돌아가기
      </a>
    </div>
  );
}