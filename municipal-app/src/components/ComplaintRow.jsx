import React, { useState } from 'react';
import StatusDropdown from './StatusDropdown';
import API from '../api/axios';

const CATEGORY_ICONS = {
  water: '💧',
  roads: '🛣️',
  electricity: '⚡',
  sanitation: '🧹',
  parks: '🌳',
  other: '📋'
};

const STATUS_CONFIG = {
  open: { label: 'Open', color: '#DC2626', bg: '#FEF2F2' },
  'in-progress': { label: 'In Progress', color: '#D97706', bg: '#FFFBEB' },
  resolved: { label: 'Resolved', color: '#059669', bg: '#ECFDF5' },
  closed: { label: 'Closed', color: '#6B7280', bg: '#F3F4F6' }
};

const ComplaintRow = ({ complaint, onStatusUpdated }) => {
  const [loading, setLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(complaint.status);
  const [showDetails, setShowDetails] = useState(false);

  const handleStatusChange = async (newStatus) => {
    if (newStatus === currentStatus) return;
    setLoading(true);
    try {
      await API.put(`/api/complaints/${complaint._id}/status`, { status: newStatus });
      setCurrentStatus(newStatus);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Failed to update status');
    }
    setLoading(false);
  };

  const timeSinceFiled = getTimeSince(complaint.createdAt);
  const upvoteCount = complaint.upvotes?.length || 0;
  const config = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.open;
  const apiBaseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '14px',
      border: '1px solid #F0F0F0',
      marginBottom: '12px',
      overflow: 'hidden',
      transition: 'all 0.2s ease'
    }}
    onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.04)'; }}
    onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div
        style={{
          padding: '18px 24px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}
        onClick={() => setShowDetails(!showDetails)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
          <span style={{ fontSize: '24px' }}>{CATEGORY_ICONS[complaint.category] || '📋'}</span>
          <div style={{ flex: 1 }}>
            <h3 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontWeight: 700,
              fontSize: '16px',
              color: '#1A1A1A',
              margin: '0 0 4px'
            }}>
              {complaint.title}
            </h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{
                padding: '2px 8px', borderRadius: '6px',
                fontSize: '11px', fontWeight: 600,
                backgroundColor: '#FFF7ED', color: '#FF6B1A',
                textTransform: 'capitalize', fontFamily: "'DM Sans', sans-serif"
              }}>
                {complaint.category}
              </span>
              <span style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
                📍 {complaint.city}, {complaint.district}
              </span>
              <span style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
                🕒 {timeSinceFiled}
              </span>
              {upvoteCount > 0 && (
                <span style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: upvoteCount >= 3 ? '#DC2626' : '#6B7280',
                  fontFamily: "'DM Sans', sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px'
                }}>
                  ▲ {upvoteCount} {upvoteCount >= 3 ? '🔥' : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }} onClick={(e) => e.stopPropagation()}>
          <StatusDropdown
            currentStatus={currentStatus}
            onStatusChange={handleStatusChange}
            loading={loading}
          />
        </div>
      </div>

      {showDetails && (
        <div style={{
          padding: '0 24px 20px',
          borderTop: '1px solid #F3F4F6'
        }}>
          <div style={{ paddingTop: '16px' }}>
            <p style={{
              fontSize: '14px',
              color: '#6B7280',
              lineHeight: 1.6,
              fontFamily: "'DM Sans', sans-serif",
              margin: '0 0 12px'
            }}>
              {complaint.description}
            </p>

            {complaint.imageUrl && (
              <div style={{ marginBottom: '12px' }}>
                <img
                  src={`${apiBaseUrl}${complaint.imageUrl}`}
                  alt="Complaint"
                  style={{
                    maxWidth: '300px',
                    maxHeight: '200px',
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
              <span>📋 Office: <strong style={{ color: '#6B7280' }}>{complaint.assignedOfficeCode}</strong></span>
              <span>📅 Filed: <strong style={{ color: '#6B7280' }}>{new Date(complaint.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
              {complaint.location?.lat && (
                <span>🌐 Coords: {complaint.location.lat.toFixed(4)}, {complaint.location.lng.toFixed(4)}</span>
              )}
            </div>

            {complaint.severity && (
              <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'capitalize', backgroundColor: complaint.severity === 'critical' ? '#FEE2E2' : complaint.severity === 'high' ? '#FFEDD5' : '#F3F4F6', color: complaint.severity === 'critical' ? '#DC2626' : complaint.severity === 'high' ? '#C2410C' : '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
                {complaint.severity}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function getTimeSince(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  return 'just now';
}

export default ComplaintRow;
