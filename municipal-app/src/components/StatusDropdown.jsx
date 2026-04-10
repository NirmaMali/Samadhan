import React from 'react';

const STATUS_CONFIG = {
  open: { label: 'Open', color: '#DC2626', bg: '#FEF2F2' },
  'in-progress': { label: 'In Progress', color: '#D97706', bg: '#FFFBEB' },
  resolved: { label: 'Resolved', color: '#059669', bg: '#ECFDF5' },
  closed: { label: 'Closed', color: '#6B7280', bg: '#F3F4F6' }
};

const StatusDropdown = ({ currentStatus, onStatusChange, loading }) => {
  const statuses = ['open', 'in-progress', 'resolved', 'closed'];
  const config = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.open;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <select
        value={currentStatus}
        onChange={(e) => onStatusChange(e.target.value)}
        disabled={loading}
        style={{
          padding: '8px 12px',
          borderRadius: '10px',
          border: `1.5px solid ${config.color}40`,
          backgroundColor: config.bg,
          color: config.color,
          fontSize: '13px',
          fontWeight: 600,
          fontFamily: "'DM Sans', sans-serif",
          cursor: loading ? 'wait' : 'pointer',
          outline: 'none',
          transition: 'all 0.2s ease',
          appearance: 'auto'
        }}
      >
        {statuses.map(s => (
          <option key={s} value={s}>
            {STATUS_CONFIG[s].label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default StatusDropdown;
