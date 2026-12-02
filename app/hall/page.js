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

function FloorMap({ tables, itemsOf, sumOf, groupLabel, masterOf, editing, layout, setLayout, bg, onTap, activeId, picked, mergeMode }) {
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
        const pos = editing ? (layout[t.id] ?? defaultPos(i)) : (t.x != null && t.y != null ? { x: t.x, y: t.y } : null);
        if (!pos) return null;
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

  // ---- 테이블 추가/삭제 ----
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
      });
    }, function (e) { return e.status === 409 ? '주문이 남아있는 테이블은 삭제할 수 없습니다.' : '삭제 실패'; });
  }

  // ---- 메뉴 추가/수정/삭제 ----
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

  // ---- 테이블 선택 / 합석 ----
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
    if (!window.confirm(groupLabel(active) + ' 합석을 해제할까요? (기존 주문은 ' + active.name + '번 테이블에 남습니다)')) return;
    run(function () {
      return api('/api/tables/unmerge', 'POST', { tableId: active.id });
    }, function () { return '합석 해제 실패'; });
  }

  // ---- 분리 ----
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

  // ---- 주문 ----
  function addToCart(m) {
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

  // ---- 결제 ----
  function settle(method) {
    var t = tableById(activeId);
    var list = itemsOf(activeId);
    if (!t || !list.length) return;
    var total = sumOf(list);
    var title = groupLabel(t);
    if (!window.confirm(title + ' ' + won(total) + ' ' + (method === 'card' ? '카드' : '현금') + ' 결제할까요?')) return;
    run(function () {
      return api('/api/tables/' + activeId + '/settle', 'POST', { method: method }).then(function () {
        setCart([]); setActiveId(null);
        alert('결제 완료! 매출 장부에 자동 기록되었습니다. (' + won(total) + ')');
      });
    }, function () { return '결제 실패'; });
  }

  // ---- 평면도 편집 / AI 자동 배치 ----
  const startEdit = () => {
    const init = {};
    tables.forEach((t, i) => {
      init[t.id] = t.x != null && t.y != null ? { x: t.x, y: t.y } : defaultPos(i);
    });
    setLayout(init);
    setMergeMode(false); setPicked([]);
    setEditing(true);
  };

  const cancelEdit = () => { setEditing(false); setLayout({}); };

  const saveLayout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const positions = Object.keys(layout).map((id) => ({ id: Number(id), x: layout[id].x, y: layout[id].y }));
      await api('/api/tables/layout', 'POST', { positions });
      await loadTables();
      setEditing(false); setLayout({});
    } catch (e) {
      alert('배치 저장 실패');
    }
    setBusy(false);
  };

  const onPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file || aiBusy) return;
    if (!window.confirm('사진을 분석해 테이블 위치를 자동 배치합니다.\n사진에서 찾은 번호의 테이블은 위치가 덮어씌워지고, 없는 번호는 새로 추가됩니다. 계속할까요?')) return;
    setAiBusy(true);
    try {
      const { url, base64 } = await photoToBase64(file);
      const d = await api('/api/tables/analyze', 'POST', { image: base64, mime: 'image/jpeg' });
      setBg(url);
      await loadTables();
      alert('테이블 ' + (d.detected ? d.detected.length : 0) + '개를 배치했습니다. 편집 모드에서 위치를 다듬을 수 있습니다.');
    } catch (err) {
      alert(err.status === 422 ? '사진에서 테이블을 찾지 못했습니다.' : 'AI 분석 실패 (GEMINI_API_KEY와 네트워크를 확인하세요)');
    }
    setAiBusy(false);
  };

  var rawActive = activeId === null ? null : tableById(activeId);
  var active = rawActive ? masterOf(rawActive) : null;
  var activeChildren = active ? childrenOf(active.id) : [];
  var activeItems = active ? itemsOf(active.id) : [];
  var cartTotal = sumOf(cart);

  return (
    <div className="page">
      <div className="row between">
        <h2 style={{ margin: '4px 0' }}>원조 손칼국수 홀관리 시스템</h2>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <PortLink href="/kitchen" style={{ color: '#2563eb', marginRight: 16, textDecoration: 'none', fontWeight: '500' }}>주방 화면</PortLink>
          <PortLink href="/ledger" style={{ color: '#2563eb', marginRight: 16, textDecoration: 'none', fontWeight: '500' }}>장부</PortLink>
        </div>
      </div>

      <div className="row mt" style={{ alignItems: 'center' }}>
        <input type="text" value={newTable} placeholder="테이블 이름 (예: 9)"
          onChange={function (e) { setNewTable(e.target.value); }}
          style={{ width: 160, marginRight: 8, marginBottom: 8 }} />
        <Btn className="green mr" style={{ marginBottom: 8 }} onTap={addTable}>테이블 추가</Btn>
        <Btn className={mergeMode ? 'red mr' : 'gray mr'} style={{ marginBottom: 8 }} onTap={toggleMergeMode}>
          {mergeMode ? '합석 취소' : '합석 모드'}
        </Btn>
        {mergeMode ? <Btn className="green" style={{ marginBottom: 8 }} onTap={doMerge}>선택한 {picked.length}개 합석</Btn> : null}
      </div>

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginTop: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="card mt" style={{ marginRight: 0 }}>
            <div className="row between" style={{ alignItems: 'center' }}>
              <div className="muted">평면도{editing ? ' - 테이블을 끌어서 위치를 옮기세요' : ''}</div>
              <div>
                {editing ? (
                  <>
                    <Btn className="green mr" onTap={saveLayout}>{busy ? '저장 중...' : '배치 저장'}</Btn>
                    <Btn className="gray" onTap={cancelEdit}>취소</Btn>
                  </>
                ) : (
                  <>
                    <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none' }} />
                    <Btn className="green mr" onTap={() => { if (fileRef.current) fileRef.current.click(); }}>
                      {aiBusy ? 'AI 분석 중...' : 'AI 사진으로 자동 배치'}
                    </Btn>
                    <Btn className="gray" onTap={startEdit}>평면도 편집</Btn>
                  </>
                )}
              </div>
            </div>
            <FloorMap tables={tables} itemsOf={itemsOf} sumOf={sumOf} groupLabel={groupLabel} masterOf={masterOf}
              editing={editing} layout={layout} setLayout={setLayout} bg={bg} onTap={handleTableTap}
              activeId={active ? active.id : null} picked={picked} mergeMode={mergeMode} />
            {!editing && !tables.some((t) => t.x != null && t.y != null)
              ? <p className="muted" style={{ marginBottom: 0 }}>배치된 테이블이 없습니다. 사진으로 자동 배치하거나 편집 모드에서 직접 배치하세요.</p> : null}
          </div>

          <div className="row mt">
            {tables.map(function (t) {
              var m = masterOf(t);
              var isChild = m.id !== t.id;
              var label = groupLabel(t);
              var isMergedMaster = !isChild && label !== t.name;
              var list = itemsOf(m.id);
              var occupied = list.length > 0;
              var isPicked = indexOf(picked, t.id) > -1;
              var isActive = !mergeMode && active && active.id === m.id;
              var p = tap(function () { handleTableTap(t); });
              var d = tap(function () { deleteTable(t); });
              var cls = 'tbl' + (!isChild && occupied ? ' occ' : '') + (isPicked || isActive ? ' sel' : '');
              var customStyle = { width: 114, height: 84, fontSize: label.length > 4 ? 15 : 18 };
              if (isChild) {
                customStyle.background = '#e2e8f0';
                customStyle.color = '#475569';
                customStyle.border = '2px dashed #94a3b8';
              } else if (!occupied && isMergedMaster) {
                customStyle.background = '#4f46e5';
                customStyle.color = '#ffffff';
              }
              return (
                <div key={t.id} style={{ position: 'relative', display: 'inline-block' }}>
                  <button className={cls} style={customStyle}
                    onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}>
                    <div>{label}</div>
                    <div style={{ fontSize: 12 }}>
                      {isChild ? ('→ ' + m.name + '번 합석') : (occupied ? won(sumOf(list)) : (isMergedMaster ? '합석 (빈석)' : '빈 테이블'))}
                    </div>
                  </button>
                  {!occupied && !mergeMode && !isChild && !isMergedMaster ? (
                    <span onTouchEnd={d.onTouchEnd} onMouseUp={d.onMouseUp}
                      style={{ position: 'absolute', top: 2, right: 10, padding: '2px 6px', color: '#e5e7eb', fontSize: 16, cursor: 'pointer' }}>×</span>
                  ) : null}
                </div>
              );
            })}
            {tables.length === 0 ? <p className="muted">테이블이 없습니다. 위에서 추가하세요.</p> : null}
          </div>

          {active ? (
            <div className="card mt" style={{ marginRight: 0 }}>
              <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div className="big" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{groupLabel(active)} 테이블</span>
                  {activeChildren.length > 0 ? (
                    <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 999, background: '#eef2ff', color: '#4338ca', fontWeight: 600 }}>
                      {activeChildren.length + 1}테이블 합석
                    </span>
                  ) : null}
                </div>
                <div>
                  {activeChildren.length > 0 ? (
                    <Btn className="red mr" onTap={doUnmerge}>합석 해제</Btn>
                  ) : null}
                  <Btn className="gray mr" onTap={openSplit}>분리</Btn>
                  <Btn className="gray" onTap={function () { setActiveId(null); setCart([]); }}>닫기</Btn>
                </div>
              </div>

              <div className="mt muted">주문 내역</div>
              {activeItems.length === 0 ? <div className="muted">주문 없음</div> : null}
              {activeItems.map(function (it) {
                return (
                  <div key={it.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid #374151', alignItems: 'center' }}>
                    <span>{it.name} x{it.qty} <span className="muted" style={{ fontSize: 13 }}>{it.status === 'done' ? '(조리완료)' : '(조리중)'}</span></span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{won(it.price * it.qty)}</span>
                      <Btn className="red" style={{ padding: '4px 10px', fontSize: 13 }} onTap={function () { cancelOrderItem(it.id); }}>취소</Btn>
                    </span>
                  </div>
                );
              })}
              <div className="row between mt">
                <span className="big">합계</span>
                <span className="big">{won(sumOf(activeItems))}</span>
              </div>
              {activeItems.length > 0 ? (
                <div className="row mt">
                  <Btn className="green mr" onTap={function () { settle('cash'); }}>현금 결제</Btn>
                  <Btn className="green" onTap={function () { settle('card'); }}>카드 결제</Btn>
                </div>
              ) : null}

              <div className="mt muted">메뉴 담기</div>
              <div className="row mt">
                {menus.map(function (m) {
                  var p = tap(function () { addToCart(m); });
                  var d = tap(function () { deleteMenu(m); });
                  return (
                    <div key={m.id} style={{ position: 'relative', display: 'inline-block' }}>
                      <button className="menu-btn" onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}
                        style={{ paddingRight: 30 }}>
                        {m.name}<br /><span style={{ fontSize: 13 }}>{won(m.price)}</span>
                      </button>
                      <span onTouchEnd={d.onTouchEnd} onMouseUp={d.onMouseUp}
                        style={{ position: 'absolute', top: 2, right: 14, padding: '2px 6px', color: '#9ca3af', fontSize: 14, cursor: 'pointer' }}>×</span>
                    </div>
                  );
                })}
                {menus.length === 0 ? <p className="muted">메뉴가 없습니다. 아래에서 추가하세요.</p> : null}
              </div>

              {cart.length > 0 ? (
                <div className="mt">
                  <div className="muted">담은 메뉴 (전송 전)</div>
                  {cart.map(function (c) {
                    return (
                      <div key={c.menuId} className="row between" style={{ padding: '6px 0' }}>
                        <span>{c.name}</span>
                        <span>
                          <Btn className="gray mr" onTap={function () { cartQty(c.menuId, -1); }}>-</Btn>
                          <span style={{ marginRight: 8 }}>{c.qty}</span>
                          <Btn className="gray mr" onTap={function () { cartQty(c.menuId, 1); }}>+</Btn>
                          {won(c.price * c.qty)}
                        </span>
                      </div>
                    );
                  })}
                  <Btn className="mt" style={{ width: '100%', marginTop: 8 }} onTap={sendOrder}>
                    {busy ? '처리 중...' : '주문 전송 (' + won(cartTotal) + ') → 주방'}
                  </Btn>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="muted mt">{mergeMode ? '합석할 테이블을 2개 이상 터치하세요.' : '테이블을 터치하면 주문·결제할 수 있습니다.'}</p>
          )}
        </div>

        {/* 오른쪽 영역: 고정 사이드 패널 (전체 메뉴 및 메뉴 등록·수정) */}
        <div style={{ width: '380px', flexShrink: 0 }}>
          <div className="card" style={{ marginRight: 0, position: 'sticky', top: 12 }}>
            <div className="big" style={{ marginBottom: 8 }}>전체 메뉴</div>
            <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>
              {active ? groupLabel(active) + ' 테이블에 담을 메뉴를 터치하세요' : '테이블을 먼저 선택하세요'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 'calc(100vh - 280px)', overflowY: 'auto', paddingRight: 4 }}>
              {menus.map(function (m) {
                var p = tap(function () { addToCart(m); });
                var isEditingThis = editMenuId === m.id;
                return (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                    <button className="menu-btn" onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}
                      style={{
                        flex: 1, minWidth: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '10px 12px', boxSizing: 'border-box',
                        border: isEditingThis ? '2px solid #2563eb' : undefined
                      }}>
                      <span style={{ fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>{m.name}</span>
                      <span style={{ fontSize: 13, opacity: 0.9, flexShrink: 0 }}>{won(m.price)}</span>
                    </button>
                    <Btn className="gray" style={{ padding: '8px 10px', fontSize: 13, flexShrink: 0 }} onTap={function () { startEditMenu(m); }}>수정</Btn>
                    <Btn className="gray" style={{ padding: '8px 10px', fontSize: 13, color: '#ef4444', flexShrink: 0 }} onTap={function () { deleteMenu(m); }}>삭제</Btn>
                  </div>
                );
              })}
              {menus.length === 0 ? <p className="muted">메뉴가 없습니다. 아래에서 추가하세요.</p> : null}
            </div>

            <div className="mt" style={{ borderTop: '1px solid #374151', paddingTop: 12, marginTop: 12 }}>
              <div className="muted" style={{ marginBottom: 6, fontWeight: editMenuId !== null ? 600 : undefined, color: editMenuId !== null ? '#2563eb' : undefined }}>
                {editMenuId !== null ? '메뉴 수정' : '메뉴 등록'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input type="text" value={menuName} placeholder="메뉴명"
                  onChange={function (e) { setMenuName(e.target.value); }}
                  style={{ width: '100%', boxSizing: 'border-box' }} />
                <input type="number" value={menuPrice} placeholder="가격"
                  onChange={function (e) { setMenuPrice(e.target.value); }}
                  style={{ width: '100%', boxSizing: 'border-box' }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Btn className="green" style={{ flex: 1 }} onTap={saveMenu}>
                    {busy ? '처리 중...' : (editMenuId !== null ? '수정 완료' : '메뉴 추가')}
                  </Btn>
                  {editMenuId !== null ? (
                    <Btn className="gray" style={{ padding: '0 16px' }} onTap={cancelEditMenu}>취소</Btn>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {splitOpen && active ? (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <div className="card" style={{ maxWidth: 480, margin: '40px auto', padding: 16 }}>
            <div className="big">{groupLabel(active)} 분리</div>
            <div className="mt muted">이동할 항목</div>
            {activeItems.map(function (it) {
              var on = indexOf(splitItems, it.id) > -1;
              var p = tap(function () { toggleSplitItem(it.id); });
              return (
                <div key={it.id} onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}
                  style={{ padding: '10px 6px', borderBottom: '1px solid #374151', background: on ? '#1d4ed8' : 'transparent', cursor: 'pointer' }}>
                  {on ? '☑ ' : '☐ '}{it.name} x{it.qty} ({won(it.price * it.qty)})
                </div>
              );
            })}
            <div className="mt muted">이동할 테이블</div>
            <div className="row mt">
              {tables.filter(function (t) { return t.id !== active.id && !t.merged_to; }).map(function (t) {
                return (
                  <Btn key={t.id} className={splitTo === t.id ? 'green mr' : 'gray mr'} style={{ marginBottom: 8 }}
                    onTap={function () { setSplitTo(t.id); }}>{groupLabel(t)}</Btn>
                );
              })}
            </div>
            <div className="row mt">
              <Btn className="green mr" onTap={doSplit}>분리 실행</Btn>
              <Btn className="gray" onTap={function () { setSplitOpen(false); }}>취소</Btn>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}