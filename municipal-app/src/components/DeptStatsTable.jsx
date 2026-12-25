import React from 'react';

const DEPT_NAMES = {
  WTR: 'Water Supply',
  RDS: 'Roads & Potholes',
  ELE: 'Electricity',
  SAN: 'Sanitation',
  PRK: 'Parks & Gardens',
  OTH: 'Other'
};

const DeptStatsTable = ({ stats }) => {
  if (!stats || !stats.departments) return null;

  const departments = Object.entries(stats.departments);

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '16px',
      border: '1px solid #F0F0F0',
      overflow: 'hidden'
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '14px'
        }}>
          <thead>
            <tr style={{ backgroundColor: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
              <th style={thStyle}>Department</th>
              <th style={thStyle}>Total</th>
              <th style={thStyle}>Open</th>
              <th style={thStyle}>In Progress</th>
              <th style={thStyle}>Resolved</th>
              <th style={thStyle}>Rate</th>
            </tr>
          </thead>
          <tbody>
            {departments.map(([code, dept]) => {
              const rate = dept.resolutionRate || 0;
              let rowBg = '#FFFFFF';
              let rateColor = '#DC2626';

              if (rate >= 70) {
                rowBg = '#F0FDF4';
                rateColor = '#059669';
              } else if (rate >= 40) {
                rowBg = '#FFFBEB';
                rateColor = '#D97706';
              } else if (dept.total > 0) {
                rowBg = '#FEF2F2';
                rateColor = '#DC2626';
              }

              return (
                <tr key={code} style={{ backgroundColor: rowBg, borderBottom: '1px solid #F3F4F6', transition: 'background-color 0.2s ease' }}>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        fontFamily: "'Rajdhani', sans-serif",
                        fontWeight: 700,
                        fontSize: '14px',
                        color: '#FF6B1A',
                        backgroundColor: '#FFF7ED',
                        padding: '2px 8px',
                        borderRadius: '6px'
                      }}>{code}</span>
                      <span style={{ color: '#6B7280', fontSize: '13px' }}>{DEPT_NAMES[code] || code}</span>
                    </div>
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 700, fontFamily: "'Rajdhani', sans-serif", fontSize: '18px' }}>
                    {dept.total}
                  </td>
                  <td style={tdStyle}>
                    <span style={{ color: '#DC2626', fontWeight: 600 }}>{dept.open}</span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ color: '#D97706', fontWeight: 600 }}>{dept.inProgress}</span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ color: '#059669', fontWeight: 600 }}>{dept.resolved + (dept.closed || 0)}</span>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '60px',
                        height: '6px',
                        backgroundColor: '#F3F4F6',
                        borderRadius: '100px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          height: '100%',
                          width: `${rate}%`,
                          backgroundColor: rateColor,
                          borderRadius: '100px',
                          transition: 'width 0.8s ease'
                        }} />
                      </div>
                      <span style={{
                        fontWeight: 700,
                        color: rateColor,
                        fontFamily: "'Rajdhani', sans-serif",
                        fontSize: '16px',
                        minWidth: '36px'
                      }}>
                        {rate}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const thStyle = {
  padding: '14px 16px',
  textAlign: 'left',
  fontSize: '12px',
  fontWeight: 600,
  color: '#9CA3AF',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  fontFamily: "'DM Sans', sans-serif"
};

const tdStyle = {
  padding: '14px 16px',
  textAlign: 'left',
  color: '#1A1A1A'
};

export default DeptStatsTable;
