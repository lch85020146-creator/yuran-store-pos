'use client';
import { useState } from 'react';
import { PortLink } from '../../lib/PortLink';

function formatWon(n) {
  if (isNaN(n)) return '0';
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function CostPage() {
  const [fixedCost, setFixedCost] = useState(3000);
  const [sellingPrice, setSellingPrice] = useState(13000);
  const [menuName, setMenuName] = useState('한우사골 칼국수 / 냉수육');
  
  const [ingredients, setIngredients] = useState([
    { name: '칼국수 면', cost: 1200, qty: 1 },
    { name: '사골 육수', cost: 2000, qty: 1 },
    { name: '앞다리살 (고기)', cost: 3500, qty: 1 },
    { name: '다대기 및 부재료', cost: 800, qty: 1 }
  ]);
  
  const [newItemName, setNewItemName] = useState('');
  const [newItemCost, setNewItemCost] = useState('');

  var totalIngredientCost = ingredients.reduce(function(acc, item) {
    return acc + (Number(item.cost) * Number(item.qty));
  }, 0);

  var totalCost = Number(fixedCost) + totalIngredientCost;
  var margin = Number(sellingPrice) - totalCost;
  var marginRate = sellingPrice > 0 ? (margin / sellingPrice) * 100 : 0;

  function addIngredient(e) {
    e.preventDefault();
    if (!newItemName || !newItemCost) return;
    setIngredients(ingredients.concat([{
      name: newItemName,
      cost: Number(newItemCost),
      qty: 1
    }]));
    setNewItemName('');
    setNewItemCost('');
  }

  function removeIngredient(index) {
    var updated = ingredients.filter(function(_, i) { return i !== index; });
    setIngredients(updated);
  }

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif', color: '#333', background: '#f9f9f9', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>🍜 메뉴별 원가 및 마진율 계산기</h1>
        <PortLink href="/hall" style={{ padding: '10px 16px', background: '#0070f3', color: '#fff', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold' }}>
          홀 관리로 이동
        </PortLink>
      </div>

      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '15px', fontWeight: 'bold' }}>1. 기본 메뉴 및 가격 설정</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '5px' }}>메뉴 이름</label>
            <input 
              type="text" 
              value={menuName} 
              onChange={function(e) { setMenuName(e.target.value); }}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '16px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '5px' }}>판매가 (원)</label>
            <input 
              type="number" 
              value={sellingPrice} 
              onChange={function(e) { setSellingPrice(e.target.value); }}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '16px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '5px' }}>기본 고정비/인건비 (원)</label>
            <input 
              type="number" 
              value={fixedCost} 
              onChange={function(e) { setFixedCost(e.target.value); }}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '16px' }}
            />
          </div>
        </div>
      </div>

      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '15px', fontWeight: 'bold' }}>2. 식자재별 투입 비용</h2>
        
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px' }}>
          <thead>
            <tr style={{ background: '#f1f1f1', textAlign: 'left' }}>
              <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>식자재명</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>단가 (원)</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>수량/배부</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>관리</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map(function(item, idx) {
              return (
                <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px' }}>{item.name}</td>
                  <td style={{ padding: '10px' }}>{formatWon(item.cost)}원</td>
                  <td style={{ padding: '10px' }}>{item.qty}인분</td>
                  <td style={{ padding: '10px' }}>
                    <button 
                      onClick={function() { removeIngredient(idx); }}
                      style={{ padding: '4px 8px', background: '#ff4d4f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <form onSubmit={addIngredient} style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="text" 
            placeholder="새 식자재 이름 (예: 고명 파)" 
            value={newItemName}
            onChange={function(e) { setNewItemName(e.target.value); }}
            style={{ flex: 2, padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '16px' }}
          />
          <input 
            type="number" 
            placeholder="비용 (원)" 
            value={newItemCost}
            onChange={function(e) { setNewItemCost(e.target.value); }}
            style={{ flex: 1, padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '16px' }}
          />
          <button type="submit" style={{ padding: '8px 16px', background: '#52c41a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            식자재 추가
          </button>
        </form>
      </div>

      <div style={{ background: '#222', color: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '15px', color: '#ffc107', fontWeight: 'bold' }}>3. 최종 원가 및 마진 분석</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '14px', color: '#aaa', marginBottom: '5px' }}>총 식자재비</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{formatWon(totalIngredientCost)}원</div>
          </div>
          <div>
            <div style={{ fontSize: '14px', color: '#aaa', marginBottom: '5px' }}>1그릇 총 원가</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ff4d4f' }}>{formatWon(totalCost)}원</div>
          </div>
          <div>
            <div style={{ fontSize: '14px', color: '#aaa', marginBottom: '5px' }}>그릇당 순마진</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#52c41a' }}>{formatWon(margin)}원</div>
          </div>
          <div>
            <div style={{ fontSize: '14px', color: '#aaa', marginBottom: '5px' }}>마진율</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1890ff' }}>{marginRate.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}