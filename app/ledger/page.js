'use client';
import { useState, useEffect, useRef } from 'react';
import { tap } from '../../lib/tap';
import { PortLink } from '../../lib/PortLink';

function won(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
}

function Btn(props) {
  var p = tap(props.onTap);
  return (
    <button className={props.className} style={props.style}
      onTouchEnd={p.onTouchEnd} onMouseUp={p.onMouseUp}>{props.children}</button>
  );
}

export default function LedgerPage() {
  var sp = useState('day'); var period = sp[0], setPeriod = sp[1];
  var sd = useState([]); var salesData = sd[0], setSalesData = sd[1];
  var ed = useState([]); var expSummary = ed[0], setExpSummary = ed[1];
  var ex = useState([]); var expenses = ex[0], setExpenses = ex[1];
  var sle = useState(false); var loadErr = sle[0], setLoadErr = sle[1];
  var shist = useState([]); var dailyHistory = shist[0], setDailyHistory = shist[1];
  var sb = useState(false); var busy = sb[0], setBusy = sb[1];

  var sdesc = useState(''); var desc = sdesc[0], setDesc = sdesc[1];
  var samt = useState(''); var amount = samt[0], setAmount = samt[1];
  var scat = useState('식자재'); var category = scat[0], setCategory = scat[1];
  var sdate = useState(''); var spentAt = sdate[0], setSpentAt = sdate[1];
  var sedit = useState(null); var editId = sedit[0], setEditId = sedit[1];

  var fileRef = useRef(null);
  var reqSeq = useRef(0);

  function load(p) {
    var usePeriod = p || period;
    var seq = ++reqSeq.current;
    return fetch('/api/ledger?period=' + usePeriod, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('fail');
        return r.json();
      })
      .then(function (d) {
        if (seq !== reqSeq.current) return;
        setLoadErr(false);
        setSalesData(d.sales || []);
        setExpSummary(d.expensesSummary || []);
        setExpenses(d.expenses || []);
        setDailyHistory(d.dailyHistory || []);
      });
  }

  useEffect(function () {
    load().catch(function () { setSalesData([]); setExpSummary([]); setDailyHistory([]); setLoadErr(true); });
  }, [period]);

  var salesMap = {};
  var cashMap = {};
  var cardMap = {};
  var labelOf = {};
  for (var i = 0; i < salesData.length; i++) {
    var sKey = salesData[i].sk || salesData[i].label;
    labelOf[sKey] = salesData[i].label;
    var sTotal = parseInt(salesData[i].total, 10);
    salesMap[sKey] = (salesMap[sKey] || 0) + sTotal;
    if (salesData[i].method === 'cash') cashMap[sKey] = (cashMap[sKey] || 0) + sTotal;
    else cardMap[sKey] = (cardMap[sKey] || 0) + sTotal;
  }

  var expMap = {};
  var expCatMap = {};
  for (var j = 0; j < expSummary.length; j++) {
    var lb = expSummary[j].sk || expSummary[j].label;
    labelOf[lb] = expSummary[j].label;
    var tm = parseInt(expSummary[j].total, 10);
    expMap[lb] = (expMap[lb] || 0) + tm;
    if (!expCatMap[expSummary[j].category]) expCatMap[expSummary[j].category] = 0;
    expCatMap[expSummary[j].category] += tm;
  }

  var labelsSet = {};
  for (var k in salesMap) labelsSet[k] = true;
  for (var l in expMap) labelsSet[l] = true;
  var labels = [];
  for (var lbl in labelsSet) labels.push(lbl);
  labels.sort();

  var totalSales = 0;
  var totalCash = 0;
  var totalCard = 0;
  var totalExpense = 0;
  for (var m = 0; m < salesData.length; m++) {
    var mt = parseInt(salesData[m].total, 10);
    totalSales += mt;
    if (salesData[m].method === 'cash') totalCash += mt;
    else totalCard += mt;
  }
  for (var n = 0; n < expSummary.length; n++) totalExpense += parseInt(expSummary[n].total, 10);
  var netProfit = totalSales - totalExpense;

  function saveExpense() {
    if (busy || !desc.trim() || !amount) return;
    setBusy(true);
    var url = '/api/ledger';
    var method = editId ? 'PUT' : 'POST';
    var body = { id: editId, description: desc.trim(), amount: parseInt(amount, 10), category: category, spentAt: spentAt };

    fetch(url, {
      method: method, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('fail');
      setDesc(''); setAmount(''); setCategory('식자재'); setSpentAt(''); setEditId(null);
      return load();
    }).catch(function () { alert('저장 실패'); })
      .then(function () { setBusy(false); });
  }

  function editExpense(it) {
    setEditId(it.id);
    setDesc(it.description);
    setAmount(String(it.amount));
    setCategory(it.category || '식자재');
    setSpentAt(it.spent_at ? it.spent_at.substring(0, 10) : '');
  }

  function removeExpense(id) {
    if (busy || !window.confirm('정말 삭제하시겠습니까?')) return;
    setBusy(true);
    fetch('/api/ledger?id=' + id, { method: 'DELETE', credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('fail');
        return load();
      }).catch(function () { alert('삭제 실패'); })
      .then(function () { setBusy(false); });
  }

  function onPhoto(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f || busy) return;
    setBusy(true);
    var fr = new FileReader();
    fr.onerror = function () { setBusy(false); alert('사진 읽기 실패'); };
    fr.onload = function () {
      var img = new Image();
      img.onerror = function () { setBusy(false); alert('사진 읽기 실패'); };
      img.onload = function () {
        var mw = 1280, w = img.width, h = img.height;
        if (w > mw || h > mw) { var ratio = mw / Math.max(w, h); w = Math.round(w * ratio); h = Math.round(h * ratio); }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        var b64 = c.toDataURL('image/jpeg', 0.8).split(',')[1];

        fetch('/api/ledger/scan', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: b64 })
        }).then(function (r) {
          if (!r.ok) throw new Error('fail');
          return r.json();
        }).then(function (d) {
          setDesc(d.description || '');
          setAmount(String(d.amount || 0));
          if (d.category) setCategory(d.category);
          if (d.spentAt) setSpentAt(d.spentAt);
          alert('영수증 AI 분석 완료! 내용을 확인 후 저장하세요.');
        }).catch(function () { alert('영수증 분석 실패'); })
          .then(function () { setBusy(false); });
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(f);
  }

  function handleDailyClose() {
    if (busy || !window.confirm('오늘의 영업을 마감하시겠습니까? 당일 매출·지출이 장부에 누적 저장되고 홀 테이블이 초기화됩니다.')) return;
    setBusy(true);
    fetch('/api/ledger?action=daily_close', {
      method: 'POST', credentials: 'same-origin'
    }).then(function (r) {
      if (!r.ok) throw new Error('fail');
      return r.json();
    }).then(function (d) {
      setDesc(''); setAmount(''); setCategory('식자재'); setSpentAt(''); setEditId(null);
      alert('하루 마감이 완료되었습니다!\n오늘 매출: ' + won(d.todaySales) + '\n오늘 지출: ' + won(d.todayExpense));
      if (period !== 'day') { setPeriod('day'); return; }
      return load();
    }).catch(function () {
      alert('하루 마감 처리 실패');
    }).then(function () {
      setBusy(false);
    });
  }

  function handleResetLedger() {
    if (busy) return;
    if (!window.confirm('정말 장부를 초기화하시겠습니까?\n매출, 지출, 하루 마감 내역이 모두 삭제되며 복구할 수 없습니다.\n(등록된 메뉴와 테이블 설정은 그대로 유지됩니다)')) return;
    if (!window.confirm('마지막 확인: 모든 장부 기록을 0원으로 초기화합니다. 진행할까요?')) return;
    setBusy(true);
    fetch('/api/ledger/reset', {
      method: 'POST', credentials: 'same-origin'
    }).then(function (r) {
      if (!r.ok) throw new Error('fail');
      return r.json();
    }).then(function () {
      setDesc(''); setAmount(''); setCategory('식자재'); setSpentAt(''); setEditId(null);
      alert('장부 초기화가 완료되었습니다.');
      return load();
    }).catch(function () {
      alert('장부 초기화 실패');
    }).then(function () {
      setBusy(false);
    });
  }

  var maxVal = 1000;
  for (var o = 0; o < labels.length; o++) {
    var sv = salesMap[labels[o]] || 0;
    var ev = expMap[labels[o]] || 0;
    if (sv > maxVal) maxVal = sv;
    if (ev > maxVal) maxVal = ev;
  }

  var histMap = {};
  var histDates = [];
  for (var hi = 0; hi < dailyHistory.length; hi++) {
    var hr = dailyHistory[hi];
    if (!histMap[hr.label]) { histMap[hr.label] = { cash: 0, card: 0 }; histDates.push(hr.label); }
    if (hr.method === 'cash') histMap[hr.label].cash += parseInt(hr.total, 10) || 0;
    else histMap[hr.label].card += parseInt(hr.total, 10) || 0;
  }
  histDates.sort().reverse();

  return (
    <div className="page">
      <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: '4px 0' }}>경영 장부</h2>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Btn className="green" style={{ padding: '8px 14px', fontWeight: 'bold' }} onTap={handleDailyClose}>{busy ? '처리 중...' : '[하루 마감]'}</Btn>
          <Btn className="gray" style={{ padding: '8px 14px', fontWeight: 'bold', background: '#991b1b', color: '#fff' }} onTap={handleResetLedger}>[장부 리셋]</Btn>
          <PortLink href="/hall" style={{ color: '#93c5fd', marginLeft: 8, marginRight: 8, textDecoration: 'none' }}>홀 화면</PortLink>
          <PortLink href="/kitchen" style={{ color: '#93c5fd', textDecoration: 'none' }}>주방 화면</PortLink>
        </div>
      </div>

      <div className="row mt">
        <Btn className={period === 'day' ? 'green mr' : 'gray mr'} onTap={function () { setPeriod('day'); }}>일간</Btn>
        <Btn className={period === 'week' ? 'green mr' : 'gray mr'} onTap={function () { setPeriod('week'); }}>주간</Btn>
        <Btn className={period === 'month' ? 'green mr' : 'gray mr'} onTap={function () { setPeriod('month'); }}>월간</Btn>
        <Btn className={period === 'year' ? 'green' : 'gray'} onTap={function () { setPeriod('year'); }}>연간</Btn>
      </div>

      {loadErr ? <div className="card mt" style={{ color: '#ef4444' }}>장부 데이터를 불러오지 못했습니다. 다시 로그인하거나 새로고침 해주세요.</div> : null}

      <div className="row mt" style={{ flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 200, marginRight: 12, marginBottom: 12 }}>
          <div className="muted">현금 매출</div>
          <div className="big" style={{ fontSize: 24, color: '#3b82f6', marginTop: 4 }}>{won(totalCash)}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200, marginRight: 12, marginBottom: 12 }}>
          <div className="muted">카드 매출</div>
          <div className="big" style={{ fontSize: 24, color: '#3b82f6', marginTop: 4 }}>{won(totalCard)}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200, marginRight: 12, marginBottom: 12 }}>
          <div className="muted">총 매출 (현금+카드)</div>
          <div className="big" style={{ fontSize: 24, color: '#3b82f6', marginTop: 4 }}>{won(totalSales)}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200, marginRight: 12, marginBottom: 12 }}>
          <div className="muted">총 지출</div>
          <div className="big" style={{ fontSize: 24, color: '#ef4444', marginTop: 4 }}>{won(totalExpense)}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200, marginBottom: 12 }}>
          <div className="muted">순이익</div>
          <div className="big" style={{ fontSize: 24, color: netProfit >= 0 ? '#10b981' : '#ef4444', marginTop: 4 }}>{won(netProfit)}</div>
        </div>
      </div>

      <div className="card mt">
        <div className="big">{period === 'day' ? '일간 매출 VS 지출 그래프' : '매출 vs 지출 비교 그래프'}</div>
        {labels.length === 0 ? (
          <div className="muted mt">데이터가 없습니다</div>
        ) : (
          <div className="mt" style={{ overflowX: 'auto', paddingBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', height: 180, minWidth: labels.length * 70, borderBottom: '1px solid #374151', paddingBottom: 4 }}>
              {labels.map(function (lbl) {
                var disp = labelOf[lbl] || lbl;
                var sv = salesMap[lbl] || 0;
                var ev = expMap[lbl] || 0;
                var sh = Math.round((sv / maxVal) * 140);
                var eh = Math.round((ev / maxVal) * 140);
                return (
                  <div key={lbl} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', margin: '0 4px' }}>
                    <div style={{ display: 'flex', width: '100%', alignItems: 'flex-end', justifyContent: 'center', height: 150 }}>
                      <div title={'매출: ' + won(sv)} style={{ width: '40%', background: '#3b82f6', height: sh > 0 ? sh : 2, borderTopLeftRadius: 4, borderTopRightRadius: 4, marginRight: 2 }} />
                      <div title={'지출: ' + won(ev)} style={{ width: '40%', background: '#ef4444', height: eh > 0 ? eh : 2, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                    </div>
                    <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 6, whiteSpace: 'nowrap' }}>{disp}</div>
                  </div>
                );
              })}
            </div>
            <div className="row mt" style={{ justifyContent: 'center' }}>
              <span style={{ display: 'inline-block', width: 12, height: 12, background: '#3b82f6', marginRight: 4, borderRadius: 2 }} />
              <span style={{ marginRight: 16, fontSize: 14 }}>매출</span>
              <span style={{ display: 'inline-block', width: 12, height: 12, background: '#ef4444', marginRight: 4, borderRadius: 2 }} />
              <span style={{ fontSize: 14 }}>지출</span>
            </div>
          </div>
        )}
      </div>

      <div className="card mt">
        <div className="big">{period === 'day' ? '일간 손익' : '기간별 손익'}</div>
        {labels.length === 0 ? (
          <div className="muted mt">데이터가 없습니다</div>
        ) : (
          <div className="mt">
            {labels.map(function (lbl) {
              var sv = salesMap[lbl] || 0;
              var ev = expMap[lbl] || 0;
              var pv = sv - ev;
              var cv = cashMap[lbl] || 0;
              var dv = cardMap[lbl] || 0;
              return (
                <div key={lbl} className="row between" style={{ padding: '10px 0', borderBottom: '1px solid #374151', flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 18, fontWeight: 600, minWidth: 110 }}>{labelOf[lbl] || lbl}</div>
                  <div style={{ color: '#3b82f6' }}>현금 {won(cv)}</div>
                  <div style={{ color: '#3b82f6' }}>카드 {won(dv)}</div>
                  <div style={{ color: '#3b82f6' }}>매출 합계 {won(sv)}</div>
                  <div style={{ color: '#ef4444' }}>지출 {won(ev)}</div>
                  <div style={{ color: pv >= 0 ? '#10b981' : '#ef4444', fontWeight: 600 }}>순이익 {won(pv)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {period === 'day' ? (
        <div className="card mt">
          <div className="big">일별 매출 내역 (최근 7일)</div>
          {histDates.length === 0 ? (
            <div className="muted mt">데이터가 없습니다</div>
          ) : (
            <div className="mt">
              {histDates.map(function (dt) {
                var h = histMap[dt];
                return (
                  <div key={dt} className="row between" style={{ padding: '10px 0', borderBottom: '1px solid #374151', flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 18, fontWeight: 600, minWidth: 110 }}>{dt}</div>
                    <div style={{ color: '#3b82f6' }}>현금 {won(h.cash)}</div>
                    <div style={{ color: '#3b82f6' }}>카드 {won(h.card)}</div>
                    <div style={{ color: '#3b82f6' }}>매출 합계 {won(h.cash + h.card)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      <div className="card mt">
        <div className="row between">
          <div className="big">{editId ? '지출 수정' : '지출 수기 입력 및 영수증 스캔'}</div>
          <Btn className="gray" onTap={function () { if (!busy && fileRef.current) fileRef.current.click(); }}>영수증/명세서 AI 스캔</Btn>
          <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} style={{ display: 'none', fontSize: 16 }} />
        </div>

        <div className="mt" style={{ display: 'flex', flexWrap: 'wrap' }}>
          <div style={{ flex: 2, minWidth: 220, marginRight: 12, marginBottom: 12 }}>
            <div className="muted" style={{ marginBottom: 4 }}>상호명 / 내역</div>
            <input type="text" value={desc} onChange={function (e) { setDesc(e.target.value); }} placeholder="예: 한림식자재마트" style={{ width: '100%', padding: '10px 12px', fontSize: 16, background: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: 8 }} />
          </div>
          <div style={{ flex: 1, minWidth: 140, marginRight: 12, marginBottom: 12 }}>
            <div className="muted" style={{ marginBottom: 4 }}>금액 (원)</div>
            <input type="number" value={amount} onChange={function (e) { setAmount(e.target.value); }} placeholder="50000" style={{ width: '100%', padding: '10px 12px', fontSize: 16, background: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: 8 }} />
          </div>
          <div style={{ flex: 1, minWidth: 140, marginRight: 12, marginBottom: 12 }}>
            <div className="muted" style={{ marginBottom: 4 }}>카테고리</div>
            <select value={category} onChange={function (e) { setCategory(e.target.value); }} style={{ width: '100%', padding: '10px 12px', fontSize: 16, background: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: 8 }}>
              <option value="식자재">식자재</option>
              <option value="공과금">공과금</option>
              <option value="인건비">인건비</option>
              <option value="임대료">임대료</option>
              <option value="소모품">소모품</option>
              <option value="기타">기타</option>
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 140, marginRight: 12, marginBottom: 12 }}>
            <div className="muted" style={{ marginBottom: 4 }}>거래일자 (선택)</div>
            <input type="date" value={spentAt} onChange={function (e) { setSpentAt(e.target.value); }} style={{ width: '100%', padding: '10px 12px', fontSize: 16, background: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: 8 }} />
          </div>
        </div>

        <div className="row mt">
          <Btn className="green mr" onTap={saveExpense}>{busy ? '처리 중...' : (editId ? '수정 완료' : '지출 등록')}</Btn>
          {editId ? (
            <Btn className="gray" onTap={function () { setEditId(null); setDesc(''); setAmount(''); setCategory('식자재'); setSpentAt(''); }}>취소</Btn>
          ) : null}
        </div>
      </div>

      <div className="card mt">
        <div className="big">지출 내역 목록</div>
        {expenses.length === 0 ? (
          <div className="muted mt">등록된 지출이 없습니다</div>
        ) : (
          <div className="mt">
            {expenses.map(function (it) {
              return (
                <div key={it.id} className="row between" style={{ padding: '10px 0', borderBottom: '1px solid #374151' }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 500 }}>{it.description} <span style={{ fontSize: 14, color: '#9ca3af' }}>[{it.category}]</span></div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{it.spent_at}</div>
                  </div>
                  <div className="row" style={{ alignItems: 'center' }}>
                    <span style={{ fontSize: 18, marginRight: 16, color: '#ef4444', fontWeight: 600 }}>{won(it.amount)}</span>
                    <Btn className="gray mr" onTap={function () { editExpense(it); }}>수정</Btn>
                    <Btn className="gray" style={{ color: '#ef4444' }} onTap={function () { removeExpense(it.id); }}>삭제</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}