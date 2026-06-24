import React, { useState, useEffect } from 'react';
import { PACK_TYPES, openBoosterPack, getCardRarity } from '../utils/shopEngine';

const Home = ({ allCards, onStartDuel }) => {
  // Khởi tạo State từ LocalStorage để lưu dữ liệu lâu dài
  const [gold, setGold] = useState(() => Number(localStorage.getItem('ygo_gold')) || 500);
  const [collection, setCollection] = useState(() => {
    const saved = localStorage.getItem('ygo_collection');
    return saved ? JSON.parse(saved) : allCards.slice(0, 15); // Tặng sẵn 15 lá đầu tiên nếu mới chơi
  });
  const [selectedDeck, setSelectedDeck] = useState([]);
  const [recentPulledCards, setRecentPulledCards] = useState([]);

  // Tự động lưu vào LocalStorage mỗi khi thay đổi dữ liệu
  useEffect(() => {
    localStorage.setItem('ygo_gold', gold);
    localStorage.setItem('ygo_collection', JSON.stringify(collection));
  }, [gold, collection]);

  // Logic mua gói bài
  const handleBuyPack = (pack) => {
    if (gold < pack.price) return alert("Bạn không đủ tiền! Hãy đi đánh AI để kiếm thêm.");
    
    const newCards = openBoosterPack(allCards, pack.id);
    if (newCards.length === 0) return alert("Kho bài lỗi, vui lòng thử lại!");

    setGold(prev => prev - pack.price);
    setCollection(prev => [...prev, ...newCards]);
    setRecentPulledCards(newCards); // Hiển thị hiệu ứng mở bài lên màn hình
  };

  // Logic thêm/bớt bài vào bộ bài thi đấu (Tối thiểu 10 lá để test cho nhanh)
  const toggleCardInDeck = (card) => {
    const index = selectedDeck.findIndex(c => c.id === card.id);
    if (index > -1) {
      setSelectedDeck(prev => prev.filter(c => c.id !== card.id));
    } else {
      setSelectedDeck(prev => [...prev, card]);
    }
  };

  const handleGoToDuel = () => {
    if (selectedDeck.length < 10) {
      return alert("Bộ bài thi đấu của bạn phải có ít nhất 10 lá bài!");
    }
    // Gửi bộ bài đã chọn ra ngoài App.jsx để vào trận
    onStartDuel(selectedDeck);
  };

  return (
    <div style={{ padding: '20px', background: '#121212', color: '#fff', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      
      {/* THANH THÔNG TIN TOP BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #333', paddingBottom: '15px' }}>
        <div>
          <h1 style={{ margin: 0, color: '#ffcc00' }}>YUGIOH ARENA HOMEPAGE</h1>
          <p style={{ margin: '5px 0 0 0', color: '#aaa' }}>Chọn tối thiểu 10 lá bài để kích hoạt nút Vào Trận</p>
        </div>
        <div style={{ background: '#222', padding: '10px 20px', borderRadius: '8px', border: '1px solid #ffcc00' }}>
          <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#ffd700' }}>🪙 {gold} Vàng</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
        
        {/* KHU VỰC CỬA HÀNG (SHOP) */}
        <div style={{ background: '#1c1c1c', padding: '20px', borderRadius: '12px' }}>
          <h2 style={{ marginTop: '0', color: '#00e676' }}>🛒 Cửa Hàng Thẻ Bài</h2>
          <div style={{ display: 'flex', gap: '15px' }}>
            {Object.values(PACK_TYPES).map(pack => (
              <div key={pack.id} style={{ flex: 1, background: '#262626', padding: '15px', borderRadius: '8px', textAlign: 'center', border: '1px solid #444' }}>
                <h3>{pack.name}</h3>
                <p style={{ color: '#aaa', fontSize: '13px' }}>Nhận ngẫu nhiên 5 thẻ bài chuyên biệt</p>
                <button onClick={() => handleBuyPack(pack)} style={{ width: '100%', background: '#ff9800', border: 'none', padding: '10px', color: '#fff', fontWeight: 'bold', borderRadius: '5px', cursor: 'pointer' }}>
                  Mua với {pack.price} Vàng
                </button>
              </div>
            ))}
          </div>

          {/* Hiển thị kết quả bốc bài ngay lập tức nếu có */}
          {recentPulledCards.length > 0 && (
            <div style={{ marginTop: '20px', background: '#222', padding: '15px', borderRadius: '8px', border: '1px dashed #ff4081' }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#ff4081' }}>🎉 Bạn vừa mở được:</h4>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                {recentPulledCards.map((card, i) => {
                  const rarity = getCardRarity(card);
                  return (
                    <div key={i} style={{ minWidth: '70px', textAlign: 'center', fontSize: '11px' }}>
                      <img src={card.card_images[0].image_url_small} style={{ width: '100%', borderRadius: '4px' }} alt="pulled" />
                      <div style={{ color: rarity.color, fontWeight: 'bold', marginTop: '3px' }}>{rarity.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* NÚT BẮT ĐẦU VÀO TRẬN ĐẤU */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#1c1c1c', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ margin: 0 }}>SẴN SÀNG QUYẾT ĐẤU?</h2>
          <p style={{ color: '#aaa' }}>Đã chọn: <strong style={{ color: '#00e676' }}>{selectedDeck.length}</strong> lá bài</p>
          <button onClick={handleGoToDuel} style={{ padding: '15px 40px', fontSize: '20px', fontWeight: 'bold', background: selectedDeck.length >= 10 ? '#dc3545' : '#444', color: '#fff', border: 'none', borderRadius: '8px', cursor: selectedDeck.length >= 10 ? 'pointer' : 'not-allowed', boxShadow: selectedDeck.length >= 10 ? '0 0 15px #dc3545' : 'none' }}>
            DUEL BATTLE (AI)
          </button>
        </div>
      </div>

      {/* TỦ BÀI CÁ NHÂN (CARD COLLECTION) */}
      <div style={{ marginTop: '30px', background: '#1c1c1c', padding: '20px', borderRadius: '12px' }}>
        <h2 style={{ marginTop: 0, color: '#00b0ff' }}>🗃️ Kho Bài Của Bạn ({collection.length} lá)</h2>
        <p style={{ fontSize: '13px', color: '#888' }}>Click vào lá bài để Cho vào / Bỏ ra khỏi bộ bài thi đấu chính thức.</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '15px', maxHeight: '400px', overflowY: 'auto', paddingRight: '10px' }}>
          {collection.map((card, idx) => {
            const isSelected = selectedDeck.some(c => c.id === card.id);
            const rarity = getCardRarity(card);
            return (
              <div key={idx} onClick={() => toggleCardInDeck(card)} style={{ cursor: 'pointer', textAlign: 'center', position: 'relative', transition: 'transform 0.2s', border: isSelected ? '2px solid #00e676' : '2px solid transparent', borderRadius: '6px', padding: '4px', background: isSelected ? '#1b3a24' : '#262626' }}>
                <img src={card.card_images[0].image_url_small} style={{ width: '100%', borderRadius: '4px' }} alt="collection" />
                <div style={{ fontSize: '10px', color: rarity.color, fontWeight: 'bold', marginTop: '2px' }}>{rarity.label}</div>
                {isSelected && <div style={{ position: 'absolute', top: '2px', right: '2px', background: '#00e676', color: '#000', fontSize: '9px', fontWeight: 'bold', padding: '1px 4px', borderRadius: '3px' }}>USE</div>}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};

export default Home;