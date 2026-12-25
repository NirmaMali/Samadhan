import React from 'react';

const UpvoteButton = ({ count, isUpvoted, onClick, disabled }) => {
  return (
    <button
      type="button"
      aria-pressed={!!isUpvoted}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 14px',
        borderRadius: '8px',
        border: isUpvoted ? '2px solid #FF6B1A' : '2px solid #E5E7EB',
        backgroundColor: isUpvoted ? '#FFF7ED' : '#FFFFFF',
        color: isUpvoted ? '#FF6B1A' : '#6B7280',
        fontSize: '14px',
        fontWeight: 600,
        fontFamily: "'DM Sans', sans-serif",
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s ease',
        opacity: disabled ? 0.6 : 1
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.target.style.transform = 'translateY(-1px)';
          e.target.style.boxShadow = '0 2px 8px rgba(255, 107, 26, 0.15)';
        }
      }}
      onMouseLeave={(e) => {
        e.target.style.transform = 'translateY(0)';
        e.target.style.boxShadow = 'none';
      }}
    >
      <span style={{ fontSize: '16px' }}>▲</span>
      <span>{count || 0}</span>
    </button>
  );
};

export default UpvoteButton;
