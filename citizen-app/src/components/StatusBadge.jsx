import React from 'react';
import { useTranslation } from 'react-i18next';

const STATUS_CONFIG = {
  open: { label: 'Open', color: '#DC2626', bg: '#FEF2F2' },
  'in-progress': { label: 'In Progress', color: '#D97706', bg: '#FFFBEB' },
  resolved: { label: 'Resolved', color: '#059669', bg: '#ECFDF5' },
  closed: { label: 'Closed', color: '#6B7280', bg: '#F3F4F6' }
};

const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 12px',
        borderRadius: '100px',
        fontSize: '12px',
        fontWeight: 600,
        fontFamily: "'DM Sans', sans-serif",
        color: config.color,
        backgroundColor: config.bg,
        border: `1px solid ${config.color}20`,
        textTransform: 'capitalize',
        letterSpacing: '0.02em'
      }}
    >
      <span style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        backgroundColor: config.color,
        marginRight: 6
      }} />
      {t(`status.${status || 'open'}`)}
    </span>
  );
};

export default StatusBadge;
