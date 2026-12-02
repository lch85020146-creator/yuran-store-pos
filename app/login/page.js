'use client';
import { useState } from 'react';
import { portUrl } from '../../lib/PortLink';

export default function LoginPage() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function submit(value) {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: value })
    });
    if (res.ok) {
      window.location.replace(portUrl('/hall'));
    } else {
      setError('PIN이 올바르지 않습니다');
      setPin('');
    }
  }

  function press(d) {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError('');
    if (next.length === 4) submit(next);
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

  return (
    <div style={{ minHeight: '100vh', background: '#111', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <h1 style={{ fontSize: '20px', marginBottom: '16px' }}>PIN 입력</h1>
      <div style={{ fontSize: '32px', letterSpacing: '12px', height: '44px' }}>
        {'●'.repeat(pin.length)}
        <span style={{ color: '#555' }}>{'○'.repeat(4 - pin.length)}</span>
      </div>
      <div style={{ color: '#ff6b6b', height: '24px', marginBottom: '8px' }}>{error}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: '12px' }}>
        {keys.map((k, i) => (
          <button
            key={i}
            disabled={k === ''}
            onClick={() => (k === '⌫' ? setPin(pin.slice(0, -1)) : press(k))}
            style={{ height: '64px', fontSize: '24px', borderRadius: '10px', border: 'none', background: k === '' ? 'transparent' : '#333', color: '#fff' }}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
