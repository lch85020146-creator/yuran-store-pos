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
  var s11 = useState(false); var busy = s11[0], setBusy = s11[1];
  var s12 = useState(false); var splitOpen = s12[0], setSplitOpen = s12[1];
  var s13 = useState([]); var splitItems = s13[0], setSplitItems = s13[1];
  var s14 = useState(null); var splitTo = s14[0], setSplitTo = s14[1];
  const [editing, setEditing] = useState(false);
  const [layout, setLayout] = useState({});
  const [bg, setBg] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const fileRef = useRef(null);

  function loadTables() {
    return api('/api/tables').then(function (d) {
      setTables(d.tables || []);
      setItems(d.items || []);
    });
  }

  function loadMenus() {
    return api('/api/menus').then(function (d) { setMenus(d.menus || []); });
  }

  useEffect(function () {
    var alive = true;
    var timer = null;
    loadMenus().catch(function () {});
    function loop() {
      loadTables().catch(function () {}).then(function () {
        if (alive) timer = setTimeout(loop, 2500);
      });
    }
    loop();
    return function () { alive = false; clearTimeout(timer); };
  }, []);

  function run(promise, failMsg) {
    if (busy) return;
    setBusy(true);
    return promise().then(function () {
      return loadTables();
    }).catch(function (e) {
      alert(failMsg(e));
    }).then(function () { setBusy(false); });
  }

  function itemsOf(tableId) {
    var out = [];
    for (var i = 0; i < items.length; i++) if (items[i].table_id === tableId) out.push(items[i]);
    return out;
  }

  function sumOf(list) {
    var s = 0;
    for (var i = 0; i < list.length; i++) s += list[i].price * list[i].qty;
    return s;
  }

  function tableById(id) {
    for (var i = 0; i < tables.length; i++) if (tables[i].id === id) return tables[i];
    return null;
  }

  function masterOf(t) {
    if (!t) return null;
    if (t.merged_to) {
      var m = tableById(t.merged_to);
      if (m) return m;
    }
    return t;
  }

  function childrenOf(masterId) {
    var out = [];
    for (var i = 0; i < tables.length; i++) {
      if (tables[i].merged_to === masterId) out.push(tables[i]);
    }
    return out;
  }

  function groupLabel(t) {
    if (!t) return '';
    var m = masterOf(t);
    var kids = childrenOf(m.id);
    if (!kids.length) return t.name;
    if (t.id !== m.id) return t.name;
    var names = [m.name];
    for (var i = 0; i < kids.length; i++) names.push(kids[i].name);
    return names.join('+');
  }

  function addTable() {
    var name = newTable.replace(/^\s+|\s+$/g, '');
    if (!name) return;
    run(function () {
      return api('/api/tables', 'POST', { name: name }).then(function () { setNewTable(''); });
    }, function (e) { return e.status === 409 ? '이미 있는 테이블 이름입니다.' : '테이블 추가 실패'; });
  }

  function deleteTable(t) {
    if (!window.confirm(t.name + ' 테이블을 삭제할까요?')) return;
    run(function () {
      return api('/api/tables?id=' + t.id, 'DELETE').then(function () {
        if (activeId === t.id) { setActiveId(null); setCart([]); }
        setLayout(function (prev) {
          var next = Object.assign({}, prev);
          delete next[t.id];
          return next;
        });
      });
    }, function (e) { return e.status === 409 ? '주문이 남아있는 테이블은 삭제할 수 없습니다.' : '삭제 실패'; });
  }

  function startEditMenu(m) {
    setEditMenuId(m.id);
    setMenuName(m.name);
    setMenuPrice(String(m.price));
  }

  function cancelEditMenu() {
    setEditMenuId(null);
    setMenuName('');
    setMenuPrice('');
  }

  function saveMenu() {
    var name = menuName.replace(/^\s+|\s+$/g, '');
    var price = parseInt(menuPrice, 10);
    if (!name || !isFinite(price) || price < 0) return;
    if (busy) return;
    setBusy(true);
    var isEdit = editMenuId !== null;
    var req = isEdit
      ? api('/api/menus', 'PUT', { id: editMenuId, name: name, price: price })
      : api('/api/menus', 'POST', { name: name, price: price });
    req.then(function () {
      setEditMenuId(null);
      setMenuName('');
      setMenuPrice('');
      return loadMenus();
    }).catch(function () { alert(isEdit ? '메뉴 수정 실패' : '메뉴 추가 실패'); })
      .then(function () { setBusy(false); });
  }

  function deleteMenu(m) {
    if (!window.confirm(m.name + ' 메뉴를 삭제할까요?')) return;
    api('/api/menus?id=' + m.id, 'DELETE').then(function () {
      if (editMenuId === m.id) cancelEditMenu();
      return loadMenus();
    }).catch(function () { alert('메뉴 삭제 실패'); });
  }

  function handleTableTap(t) {
    if (mergeMode) {
      var idx = indexOf(picked, t.id);
      if (idx > -1) {
        setPicked(picked.filter(function (x) { return x !== t.id; }));
      } else {
        setPicked(picked.concat([t.id]));
      }
      return;
    }
    var target = masterOf(t);
    setActiveId(target.id);
    setCart([]);
  }

  function cancelOrderItem(itemId) {
    if (!window.confirm('이 메뉴를 취소하시겠습니까?')) return;
    run(function () {
      return api('/api/orders/items/' + itemId, 'DELETE').then(function () {
        return loadTables();
      });
    }, function () { return '메뉴 취소 실패'; });
  }

  function toggleMergeMode() {
    setMergeMode(!mergeMode);
    setPicked([]);
  }

  function doMerge() {
    if (picked.length < 2) { alert('합석할 테이블을 2개 이상 선택하세요.'); return; }
    run(function () {
      return api('/api/tables/merge', 'POST', { tableIds: picked }).then(function (d) {
        setPicked([]);
        setMergeMode(false);
        setActiveId(d.masterId || picked[0]);
        setCart([]);
      });
    }, function (e) { return e.message || '합석 실패'; });
  }

  function doUnmerge() {
    if (!active) return;
    if (!window.confirm(groupLabel(active) + ' 합석을 해제할까요?')) return;
    run(function () {
      return api('/api/tables/unmerge', 'POST', { tableId: active.id });
    }, function () { return '합석 해제 실패'; });
  }

  function openSplit() {
    if (activeId === null || itemsOf(activeId).length === 0) { alert('분리할 주문이 없습니다.'); return; }
    setSplitItems([]); setSplitTo(null); setSplitOpen(true);
  }

  function toggleSplitItem(id) {
    if (indexOf(splitItems, id) > -1) {
      setSplitItems(splitItems.filter(function (x) { return x !== id; }));
    } else {
      setSplitItems(splitItems.concat([id]));
    }
  }

  function doSplit() {
    if (!splitItems.length || splitTo === null) { alert('분리할 항목과 이동할 테이블을 선택하세요.'); return; }
    run(function () {
      return api('/api/tables/split', 'POST', { fromId: activeId, toId: splitTo, itemIds: splitItems }).then(function () {
        setSplitOpen(false);
      });
    }, function () { return '분리 실패'; });
  }

  function addToCart(m) {
    if (activeId === null) {
      alert('먼저 위 평면도에서 테이블을 선택하세요.');
      return;
    }
    var found = false;
    var next = cart.map(function (c) {
      if (c.menuId === m.id) { found = true; return { menuId: c.menuId, name: c.name, price: c.price, qty: c.qty + 1 }; }
      return c;
    });
    if (!found) next.push({ menuId: m.id, name: m.name, price: m.price, qty: 1 });
    setCart(next);
  }

  function cartQty(menuId, d) {
    var next = [];
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      if (c.menuId === menuId) {
        if (c.qty + d > 0) next.push({ menuId: c.menuId, name: c.name, price: c.price, qty: c.qty + d });
      } else {
        next.push(c);
      }
    }
    setCart(next);
  }

  function sendOrder() {
    if (activeId === null || !cart.length) return;
    var body = { tableId: activeId, items: cart.map(function (c) { return { menuId: c.menuId, qty: c.qty }; }) };
    run(function () {
      return api('/api/orders', 'POST', body).then(function () { setCart([]); });
    }, function () { return '주문 전송 실패'; });
  }

  function settle(method) {
    var