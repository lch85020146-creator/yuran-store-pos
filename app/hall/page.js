'use client';
import { useState, useEffect, useRef } from 'react';
import { tap } from '../../lib/tap';
import { PortLink } from '../../lib/PortLink';

function won(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
}

function api(url, method, body) {
  var opt = { method: method || 'GET', cache: 'no-store', credentials: 'same-origin' };
  if (body) {
    opt.headers = { 'Content-Type': 'application/json' };
    opt.body = JSON.stringify(body);
  }
  return fetch(url, opt).then(function (r) {
    if (!r.ok) {
      var err = new Error('http ' + r.status);
      err.status = r.status;
      throw err;
    }
    return r.json();
  });
}

function Btn(props) {
  var p = tap(props.onTap);
  return (
    <button className={props.className} style={props.style}
      onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}>{props.children}</button>
  );
}

function indexOf(arr, v) {
  for (var i = 0; i < arr.length; i++) if (arr[i] === v) return i;
  return -1;
}

// ---- 평면도 ----
const defaultPos = (i) => ({ x: 12 + (i % 5) * 19, y: 16 + Math.floor(i / 5) * 24 });
const clampPct = (n) => Math.max(0, Math.min(100, n));

async function photoToBase64(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/jpeg', 0.8);
  return { url, base64: url.split(',')[1] };
}

function FloorMap({ tables, itemsOf, sumOf, groupLabel, masterOf, editing, layout, setLayout, bg, onTap, onDelete, activeId, picked, mergeMode }) {
  const mapRef = useRef(null);
  const dragId = useRef(null);

  const move = (e, id) => {
    if (dragId.current !== id || !mapRef.current) return;
    const r = mapRef.current.getBoundingClientRect();
    const x = clampPct(((e.clientX - r.left) / r.width) * 100);
    const y = clampPct(((e.clientY - r.top) / r.height) * 100);
    setLayout((prev) => ({ ...prev, [id]: { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 } }));
  };

  return (
    <div ref={mapRef} style={{
      position: 'relative', width: '100%', height: '240px', marginTop: 8,
      background: '#f8fafc', border: editing ? '2px dashed #f59e0b' : '1px solid #cbd5e1',
      borderRadius: 8, overflow: 'hidden', touchAction: editing ? 'none' : 'auto', boxSizing: 'border-box'
    }}>
      {bg ? <img src={bg