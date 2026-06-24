import React from 'react';

const ToastContainer = ({ toasts, onRemove }) => {
  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      pointerEvents: 'none' // Để không chặn các click chuột vào game phía dưới
    }}>
      {toasts.map(toast => (
        <div
          key={toast.id}
          style={{
            background: toast.type === 'error' ? '#dc3545' : 
                        toast.type === 'success' ? '#28a745' : 
                        toast.type === 'info' ? '#17a2b8' : '#343a40',
            color: '#fff',
            padding: '12px 24px',
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            fontSize: '14px',
            fontWeight: 'bold',
            minWidth: '250px',
            maxWidth: '400px',
            pointerEvents: 'auto',
            cursor: 'pointer',
            animation: 'slideIn 0.3s ease forwards',
            borderLeft: '5px solid rgba(255,255,255,0.4)'
          }}
          onClick={() => onRemove(toast.id)}
        >
          {toast.message}
          
          {/* Nhúng đoạn CSS nhỏ để làm hiệu ứng bay vào */}
          <style>{`
            @keyframes slideIn {
              from { transform: translateX(120%); opacity: 0; }
              to { transform: translateX(0); opacity: 1; }
            }
          `}</style>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;