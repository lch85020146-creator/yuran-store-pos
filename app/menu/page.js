'use client';
import { useState, useEffect } from 'react';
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

export default function MenuAdminPage() {
  var s1 = useState([]); var menus = s1[0], setMenus = s1[1];
  var s2 = useState(''); var menuName = s2[0], setMenuName = s2[1];
  var s3 = useState(''); var menuPrice = s3[0], setMenuPrice = s3[1];
  var s4 = useState(null); var editMenuId = s4[0], setEditMenuId = s4[1];
  var s5 = useState(false); var busy = s5[0], setBusy = s5[1];

  function loadMenus() {
    return api('/api/menus').then(function (d) { setMenus(d.menus || []); });
  }

  useEffect(function () {
    loadMenus().catch(function () {});
  }, []);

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

  function moveMenu(idx, dir) {
    var to = idx + dir;
    if (to < 0 || to >= menus.length || busy) return;
    var next = menus.slice();
    var tmp = next[idx]; next[idx] = next[to]; next[to] = tmp;
    setMenus(next);
    api('/api/menus', 'PUT', { order: next.map(function (x) { return x.id; }) })
      .then(function () { return loadMenus(); })
      .catch(function () { alert('순서 변경 실패'); loadMenus(); });
  }

  function deleteMenu(m) {
    if (!window.confirm(m.name + ' 메뉴를 삭제할까요?')) return;
    api('/api/menus?id=' + m.id, 'DELETE').then(function () {
      if (editMenuId === m.id) cancelEditMenu();
      return loadMenus();
    }).catch(function () { alert('메뉴 삭제 실패'); });
  }

  return (
    <div className="page">
      <div className="row between">
        <h2 style={{ margin: '4px 0' }}>메뉴 관리</h2>
        <PortLink href="/hall" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: '500' }}>홀 화면</PortLink>
      </div>

      <div className="card mt">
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

      <div className="card mt">
        <div className="big" style={{ marginBottom: 8 }}>메뉴 목록</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {menus.map(function (m, mi) {
            var isEditingThis = editMenuId === m.id;
            return (
              <div key={m.id} style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 8,
                border: isEditingThis ? '2px solid #2563eb' : '1px solid #374151'
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                  <div style={{ fontSize: 13, opacity: 0.8 }}>{won(m.price)}</div>
                </div>
                <Btn className="gray" style={{ padding: '10px 12px', opacity: mi === 0 ? 0.3 : 1 }} onTap={function () { moveMenu(mi, -1); }}>▲</Btn>
                <Btn className="gray" style={{ padding: '10px 12px', opacity: mi === menus.length - 1 ? 0.3 : 1 }} onTap={function () { moveMenu(mi, 1); }}>▼</Btn>
                <Btn className="gray" style={{ padding: '10px 14px' }} onTap={function () { startEditMenu(m); }}>수정</Btn>
                <span style={{ width: 24 }} />
                <Btn className="gray" style={{ padding: '10px 14px', color: '#ef4444' }} onTap={function () { deleteMenu(m); }}>삭제</Btn>
              </div>
            );
          })}
          {menus.length === 0 ? <p className="muted">메뉴가 없습니다. 위에서 추가하세요.</p> : null}
        </div>
      </div>
    </div>
  );
}
