import React from 'react';

const CATEGORY_ICONS = {
  water: '💧',
  roads: '🛣️',
  electricity: '⚡',
  sanitation: '🧹',
  parks: '🌳',
  other: '📋'
};

const CATEGORY_COLORS = {
  water: '#3B82F6',
  roads: '#8B5CF6',
  electricity: '#F59E0B',
  sanitation: '#10B981',
  parks: '#22C55E',
  other: '#6B7280'
};

const StatsCard = ({ deptCode, deptName, stats }) => {
  const rate = stats.resolutionRate || 0;
  let rateColor = '#DC2626';
  if (rate >= 70) rateColor = '#059669';
  else if (rate >= 40) rateColor = '#D97706';

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid #F0F0F0',
      transition: 'all 0.2s ease'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.06)';
      e.currentTarget.style.transform = 'translateY(-2px)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.boxShadow = 'none';
      e.currentTarget.style.transform = 'translateY(0)';
    }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <span style={{ fontSize: '28px' }}>{CATEGORY_ICONS[deptName] || '📋'}</span>
        <div>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '18px', color: '#1A1A1A' }}>
            {deptCode}
          </div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '13px', color: '#9CA3AF', textTransform: 'capitalize' }}>
            {deptName}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
        <div style={{ textAlign: 'center', padding: '10px', background: '#F9FAFB', borderRadius: '10px' }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '24px', fontWeight: 700, color: '#1A1A1A' }}>{stats.total}</div>
          <div style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>Total</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px', background: '#FEF2F2', borderRadius: '10px' }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '24px', fontWeight: 700, color: '#DC2626' }}>{stats.open}</div>
          <div style={{ fontSize: '11px', color: '#DC2626', fontFamily: "'DM Sans', sans-serif" }}>Open</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px', background: '#FFFBEB', borderRadius: '10px' }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '24px', fontWeight: 700, color: '#D97706' }}>{stats.inProgress}</div>
          <div style={{ fontSize: '11px', color: '#D97706', fontFamily: "'DM Sans', sans-serif" }}>In Progress</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px', background: '#ECFDF5', borderRadius: '10px' }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '24px', fontWeight: 700, color: '#059669' }}>{stats.resolved}</div>
          <div style={{ fontSize: '11px', color: '#059669', fontFamily: "'DM Sans', sans-serif" }}>Resolved</div>
        </div>
      </div>

      {/* Resolution Rate Bar */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>Resolution Rate</span>
          <span style={{ fontSize: '14px', fontWeight: 700, color: rateColor, fontFamily: "'Rajdhani', sans-serif" }}>{rate}%</span>
        </div>
        <div style={{ height: '8px', background: '#F3F4F6', borderRadius: '100px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${rate}%`,
            background: rateColor,
            borderRadius: '100px',
            transition: 'width 0.8s ease'
          }} />
        </div>
      </div>

      {stats.avgResolutionDays > 0 && (
        <div style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif", marginTop: '8px' }}>
          Avg. resolution: <strong style={{ color: '#6B7280' }}>{stats.avgResolutionDays} days</strong>
        </div>
      )}
    </div>
  );
};

export default StatsCard;
