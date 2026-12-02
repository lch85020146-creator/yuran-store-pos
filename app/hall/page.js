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
      {bg ? <img src={bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25, pointerEvents: 'none' }} /> : null}
      {tables.map((t, i) => {
        const pos = editing ? (layout[t.id] ?? defaultPos(i)) : (t.x != null && t.y != null ? { x: t.x, y: t.y } : defaultPos(i));
        const m = masterOf(t);
        const isChild = m.id !== t.id;
        const label = groupLabel(t);
        const isMergedMaster = !isChild && label !== t.name;
        const list = itemsOf(m.id);
        const occupied = list.length > 0;
        const sel = mergeMode ? picked.includes(t.id) : (activeId === m.id);

        let bgColor = '#ffffff';
        let textColor = '#1e293b';
        let borderStyle = '1px solid #cbd5e1';
        let subText = '빈 테이블';

        if (isChild) {
          bgColor = '#f1f5f9';
          textColor = '#64748b';
          borderStyle = '1px dashed #94a3b8';
          subText = m.name + '번 합석';
        } else if (occupied) {
          bgColor = '#d97706';
          textColor = '#ffffff';
          borderStyle = 'none';
          subText = won(sumOf(list));
        } else if (isMergedMaster) {
          bgColor = '#eef2ff';
          textColor = '#1e3a8a';
          borderStyle = '2px solid #6366f1';
          subText = '합석 (빈석)';
        }

        return (
          <div key={t.id}
            className={'tbl' + (!isChild && occupied ? ' occ' : '') + (sel ? ' sel' : '')}
            onPointerDown={editing ? (e) => { e.currentTarget.setPointerCapture(e.pointerId); dragId.current = t.id; } : undefined}
            onPointerMove={editing ? (e) => move(e, t.id) : undefined}
            onPointerUp={editing ? () => { dragId.current = null; } : undefined}
            onPointerCancel={editing ? () => { dragId.current = null; } : undefined}
            onClick={editing ? undefined : () => onTap(t)}
            style={{
              position: 'absolute', left: pos.x + '%', top: pos.y + '%', transform: 'translate(-50%, -50%)',
              width: 78, height: 56, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              margin: 0, color: textColor, background: bgColor,
              border: sel ? '2px solid #2563eb' : borderStyle,
              borderRadius: 8, userSelect: 'none', touchAction: editing ? 'none' : 'manipulation',
              cursor: editing ? 'grab' : 'pointer', zIndex: dragId.current === t.id ? 5 : 1,
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}>
            <div style={{ fontSize: label.length > 4 ? 13 : 15, fontWeight: 'bold' }}>{label}</div>
            <div style={{ fontSize: 11, opacity: 0.9 }}>{subText}</div>
            {editing && !occupied && !isChild && !isMergedMaster ? (
              <span
                onPointerDown={(e) => { e.stopPropagation(); }}
                onClick={(e) => { e.stopPropagation(); onDelete(t); }}
                style={{
                  position: 'absolute', top: -6, right: -6, width: 20, height: 20,
                  borderRadius: '50%', background: '#ef4444', color: '#fff',
                  fontSize: 12, lineHeight: '20px', textAlign: 'center', cursor: 'pointer'
                }}>×</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default function HallPage() {
  var s1 = useState([]); var tables = s1[0], setTables = s1[1];
  var s2 = useState([]); var items = s2[0], setItems = s2[1];
  var s3 = useState([]); var menus = s3[0], setMenus = s3[1];
  var s4 = useState(null); var activeId = s4[0], setActiveId = s4[1];
  var s5 = useState([]); var cart = s5[0], setCart = s5[1];
  var s6 = useState(false); var mergeMode = s6[0], setMergeMode = s6[1];
  var s7 = useState([]); var picked = s7[0], setPicked = s7[1];
  var s8 = useState(''); var newTable = s8[0], setNewTable = s8[1];
  var s9 = useState(''); var menuName = s9[0], setMenuName = s9[1];
  var s10 = useState(''); var menuPrice = s10[0], setMenuPrice = s10[1];
  var s20 = useState(null); var editMenuId = s20[0], setEditMenuId = s20[1];
  var s11 = useState(false); var