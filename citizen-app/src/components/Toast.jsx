import React, { useEffect } from 'react';

const Toast = ({ message, onClose }) => {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div role="status" style={{ position: 'fixed', right: '20px', bottom: '20px', zIndex: 3000, background: '#1A1A1A', color: '#fff', borderLeft: '4px solid #FF6B1A', borderRadius: '10px', padding: '12px 16px', maxWidth: '340px', boxShadow: '0 8px 24px rgba(0,0,0,.18)', fontFamily: "'DM Sans', sans-serif", fontSize: '13px' }}>
      {message}
    </div>
  );
};

export default Toast;
