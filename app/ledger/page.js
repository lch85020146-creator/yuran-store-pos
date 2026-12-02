'use client';
import { useState, useEffect } from 'react';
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
  return (
    <button className={props.className} style={props.style} onClick={props.onTap}>
      {props.children}
    </button>
  );
}

export default function LedgerPage() {
  var s1 = useState([]); var orders = s1[0], setOrders = s1[1];
  var s2 = useState([]); var expenses = s2[0], setExpenses = s2[1];
  var s3 = useState(''); var desc = s3[0], setDesc = s3[1];
  var s4 = useState(''); var amount = s4[0], setAmount = s4[1];
  var s5 = useState(''); var category = s5[0], setCategory = s5[1];
  var s6 = useState(false); var busy = s6[0], setBusy = s6[1];

  // 장부 리셋 이중 안전장치 상태
  var s7 = useState(false); var resetModalOpen = s7[0], setResetModalOpen = s7[1];
  var s8 = useState(''); var resetText = s8[0], setResetText = s8[1];
  var s9 = useState(''); var resetPin = s9[0], setResetPin = s9[1];
  var s10 = useState(false); var resetBusy = s10[0], setResetBusy = s10[1];

  function loadData() {
    api('/api/ledger').then(function (d) {
      setOrders(d.orders || []);
      setExpenses(d.expenses || []);
    }).catch(function () {});
  }

  useEffect(function () {
    loadData();
  }, []);

  function addExpense() {
    var d = desc.replace(/^\s+|\s+$/g, '');
    var a = parseInt(amount, 10);
    if (!d || !isFinite(a) || a < 0) return;
    if (busy) return;
    setBusy(true);
    api('/api/expenses', 'POST', { description: d, amount: a, category: category || '기타' })
      .then(function () {
        setDesc(''); setAmount(''); setCategory('');
        loadData();
      })
      .catch(function () { alert('지출 등록 실패'); })
      .then(function () { setBusy(false); });
  }

  function removeExpense(id) {
    if (!window.confirm('이 지출 내역을 삭제하시겠습니까?')) return;
    api('/api/expenses?id=' + id, 'DELETE')
      .then(loadData)
      .catch(function () { alert('삭제 실패'); });
  }

  function handleReset() {
    if (resetText !== '장부초기화') {
      alert("확인 문구로 '장부초기화'를 정확히 입력해주세요.");
      return;
    }
    if (!resetPin) {
      alert("관리자 2차 PIN을 입력해주세요.");
      return;
    }
    if (resetBusy) return;
    setResetBusy(true);

    api('/api/ledger/reset', 'POST', { confirmText: '장부초기화', pin: resetPin })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || '초기화 실패');
        alert('장부 데이터가 안전하게 초기화되었습니다.');
        setResetModalOpen(false);
        setResetText('');
        setResetPin('');
        loadData();
      })
      .catch(function (err) {
        alert(err.message || '초기화 실패 (PIN 번호를 확인하세요)');
      })
      .then(function () {
        setResetBusy(false);
      });
  }

  var totalSales = 0;
  for (var i = 0; i < orders.length; i++) totalSales += orders[i].total;

  var totalExpense = 0;
  for (var j = 0; j < expenses.length; j++) totalExpense += expenses[j].amount;

  return (
    <div className="page" style={{ maxWidth: '900px', margin: '0 auto', padding: '16px' }}>
      <div className="row between" style={{ alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>경영 장부 및 매출 관리</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <PortLink href="/hall" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: '500' }}>홀 화면</PortLink>
          <PortLink href="/kitchen" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: '500' }}>주방 화면</PortLink>
          <Btn className="red" style={{ padding: '6px 12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }} onTap={() => { setResetText(''); setResetPin(''); setResetModalOpen(true); }}>
            장부 리셋
          </Btn>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #cbd5e1' }}>
          <div className="muted" style={{ fontSize: 14 }}>총 매출 합계</div>
          <div style={{ fontSize: 24, fontWeight: 'bold', color: '#2563eb', marginTop: 4 }}>{won(totalSales)}</div>
        </div>
        <div className="card" style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #cbd5e1' }}>
          <div className="muted" style={{ fontSize: 14 }}>총 지출 합계</div>
          <div style={{ fontSize: 24, fontWeight: 'bold', color: '#dc2626', marginTop: 4 }}>{won(totalExpense)}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24, padding: 16, border: '1px solid #cbd5e1', borderRadius: 8 }}>
        <div className="big" style={{ marginBottom: 12 }}>지출 등록</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input type="text" value={desc} placeholder="지출 내용 (예: 식자재 구입)" onChange={(e) => setDesc(e.target.value)} style={{ flex: 2, minWidth: 180, padding: 8 }} />
          <input type="number" value={amount} placeholder="금액" onChange={(e) => setAmount(e.target.value)} style={{ flex: 1, minWidth: 100, padding: 8 }} />
          <input type="text" value={category} placeholder="분류 (기본: 기타)" onChange={(e) => setCategory(e.target.value)} style={{ flex: 1, minWidth: 100, padding: 8 }} />
          <Btn className="green" style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }} onTap={addExpense}>
            {busy ? '등록 중...' : '지출 추가'}
          </Btn>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card" style={{ padding: 16, border: '1px solid #cbd5e1', borderRadius: 8 }}>
          <div className="big" style={{ marginBottom: 12 }}>매출 내역</div>
          {orders.length === 0 ? <div className="muted">매출 내역이 없습니다.</div> : null}
          {orders.map(function (o) {
            return (
              <div key={o.id} style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 600 }}>테이블 {o.table_id}</span>
                  <span className="muted" style={{ fontSize: 12, marginLeft: 8 }}>({o.payment_method === 'card' ? '카드' : '현금'})</span>
                </div>
                <span style={{ fontWeight: 'bold', color: '#2563eb' }}>{won(o.total)}</span>
              </div>
            );
          })}
        </div>

        <div className="card" style={{ padding: 16, border: '1px solid #cbd5e1', borderRadius: 8 }}>
          <div className="big" style={{ marginBottom: 12 }}>지출 내역</div>
          {expenses.length === 0 ? <div className="muted">지출 내역이 없습니다.</div> : null}
          {expenses.map(function (e) {
            return (
              <div key={e.id} style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontWeight: 600 }}>{e.description}</span>
                  <span className="muted" style={{ fontSize: 12, marginLeft: 8 }}>[{e.category}]</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 'bold', color: '#dc2626' }}>{won(e.amount)}</span>
                  <Btn className="red" style={{ padding: '2px 6px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 4, fontSize: 12, cursor: 'pointer' }} onTap={() => removeExpense(e.id)}>
                    삭제
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {resetModalOpen ? (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ maxWidth: 420, width: '100%', background: '#ffffff', padding: 24, borderRadius: 12, boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <div className="big" style={{ color: '#dc2626', marginBottom: 12, fontSize: 18, fontWeight: 'bold' }}>⚠️ 장부 데이터 리셋 (이중 안전장치)</div>
            <p style={{ margin: '0 0 16px 0', fontSize: '14px', lineHeight: '1.5', color: '#1e293b' }}>
              매출 및 지출 장부 기록이 모두 삭제됩니다.<br />
              진행하시려면 아래에 <strong style={{ color: '#dc2626' }}>'장부초기화'</strong>를 입력하고 관리자 2차 PIN을 입력하세요.
            </p>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 13, marginBottom: 4, fontWeight: 600 }}>확인 문구 ('장부초기화' 입력)</div>
              <input type="text" value={resetText} placeholder="'장부초기화' 입력" onChange={(e) => setResetText(e.target.value)} style={{ width: '100%', padding: 8, boxSizing: 'border-box' }} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, marginBottom: 4, fontWeight: 600 }}>관리자 2차 PIN (4자리)</div>
              <input type="password" maxLength={4} value={resetPin} placeholder="PIN 4자리 입력" onChange={(e) => setResetPin(e.target.value)} style={{ width: '100%', padding: 8, boxSizing: 'border-box' }} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn className="gray" style={{ flex: 1, padding: '10px', background: '#cbd5e1', border: 'none', borderRadius: 6, cursor: 'pointer' }} onTap={() => setResetModalOpen(false)}>
                취소
              </Btn>
              <Btn className="red" style={{ flex: 1, padding: '10px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }} onTap={handleReset}>
                {resetBusy ? '초기화 중...' : '안전 리셋 실행'}
              </Btn>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}