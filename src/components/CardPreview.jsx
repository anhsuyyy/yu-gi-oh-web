import React from 'react';

const CardPreview = ({ card }) => {
  // Nếu chưa chọn card nào hoặc card bị rỗng, hiển thị khung mặc định trống
  if (!card) {
    return (
      <div style={{
        width: '280px',
        height: '100%',
        background: '#1c1c1c',
        borderRadius: '8px',
        border: '1px solid #333',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#666',
        fontSize: '14px',
        padding: '20px',
        boxSizing: 'border-box'
      }}>
        Hãy di chuột hoặc click vào một lá bài để xem thông tin chi tiết
      </div>
    );
  }

  // TRÍCH XUẤT ĐƯỜNG DẪN ẢNH AN TOÀN (Chống lỗi sập giao diện nếu thiếu cấu trúc mảng API)
  let imageUrl = "https://images.ygoprodeck.com/images/cards_small/back.jpg"; // Ảnh mặt sau mặc định
  if (card.card_images && card.card_images[0]) {
    imageUrl = card.card_images[0].image_url || card.card_images[0].image_url_small;
  } else if (card.image_url) {
    imageUrl = card.image_url;
  }

  return (
    <div style={{
      width: '280px',
      height: '100%',
      background: '#1c1c1c',
      borderRadius: '8px',
      border: '1px solid #444',
      padding: '15px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      overflowY: 'auto',
      boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
    }}>
      {/* ẢNH PHÓNG TO */}
      <div style={{ width: '100%', height: '320px', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#000', borderRadius: '6px', overflow: 'hidden' }}>
        <img 
          src={imageUrl} 
          alt={card.name} 
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>

      {/* TÊN LÁ BÀI */}
      <h3 style={{ margin: 0, color: '#ffcc00', fontSize: '18px', textAlign: 'center', borderBottom: '1px solid #333', paddingBottom: '8px' }}>
        {card.name || "Không rõ tên"}
      </h3>

      {/* THÔNG TIN LOẠI BÀI */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', background: '#262626', padding: '6px 10px', borderRadius: '4px' }}>
        <span style={{ color: '#aaa' }}>Loại bài:</span>
        <span style={{ color: '#00e676', fontWeight: 'bold' }}>{card.type || "Chưa phân loại"}</span>
      </div>

      {/* CHỈ SỐ CÔNG / THỦ (NẾU LÀ QUÁI VẬT) */}
      {card.type?.toLowerCase().includes('monster') && (
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between' }}>
          <div style={{ flex: 1, background: '#3d1414', padding: '6px', borderRadius: '4px', textAlign: 'center', border: '1px solid #ff4d4d' }}>
            <span style={{ fontSize: '10px', color: '#ff8a8a', display: 'block' }}>ATK</span>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#ff4d4d' }}>{card.atk ?? 0}</span>
          </div>
          <div style={{ flex: 1, background: '#142d3d', padding: '6px', borderRadius: '4px', textAlign: 'center', border: '1px solid #29b6f6' }}>
            <span style={{ fontSize: '10px', color: '#81d4fa', display: 'block' }}>DEF</span>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#29b6f6' }}>{card.def ?? 0}</span>
          </div>
        </div>
      )}

      {/* MÔ TẢ HIỆU ỨNG */}
      <div style={{ flex: 1, background: '#111', padding: '10px', borderRadius: '6px', border: '1px solid #222', minHeight: '80px' }}>
        <span style={{ fontSize: '11px', color: '#888', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Mô tả / Hiệu ứng:</span>
        <p style={{ margin: 0, fontSize: '12px', color: '#ddd', lineHeight: '1.5', textAlign: 'justify', whiteSpace: 'pre-wrap' }}>
          {card.desc || card.description || "Lá bài này không có hiệu ứng đặc biệt."}
        </p>
      </div>

    </div>
  );
};

export default CardPreview;