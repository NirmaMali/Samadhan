import React, { useState } from 'react';
import ComplaintPhoto from './ComplaintPhoto';
import StatusBadge from './StatusBadge';
import UpvoteButton from './UpvoteButton';
import { useTranslation } from 'react-i18next';

const CATEGORY_ICONS = {
  water: '💧',
  roads: '🛣️',
  electricity: '⚡',
  sanitation: '🧹',
  parks: '🌳',
  other: '📋'
};

const ComplaintCard = ({ complaint, onUpvote, userId, showUpvote = true }) => {
  const { t, i18n } = useTranslation();
  const [voting, setVoting] = useState(false);
  const vote = async () => {
    if (voting || !onUpvote) return;
    setVoting(true);
    try { await onUpvote(complaint._id); }
    finally { setVoting(false); }
  };
  const isUpvoted = complaint.hasUpvoted ?? complaint.upvotes?.some(id =>
    typeof id === 'string' ? id === userId : id?.toString() === userId
  );
  const upvoteCount = complaint.upvotes?.length || complaint.upvoteCount || 0;
  const timeAgo = getTimeAgo(complaint.createdAt, i18n.language);

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '14px',
      padding: '20px 24px',
      border: '1px solid #F0F0F0',
      transition: 'all 0.2s ease',
      marginBottom: '12px'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.04)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.boxShadow = 'none';
    }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
          <span style={{ fontSize: '22px' }}>{CATEGORY_ICONS[complaint.category] || '📋'}</span>
          <div style={{ flex: 1 }}>
            <h3 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontWeight: 700,
              fontSize: '17px',
              color: '#1A1A1A',
              margin: 0,
              lineHeight: 1.3
            }}>
              {complaint.title}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-block',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 600,
                color: '#FF6B1A',
                backgroundColor: '#FFF7ED',
                textTransform: 'capitalize',
                fontFamily: "'DM Sans', sans-serif"
              }}>
                {t('category.' + complaint.category)}
              </span>
              <StatusBadge status={complaint.status} />
              {complaint.severity && (
                <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'capitalize', backgroundColor: complaint.severity === 'critical' ? '#FEE2E2' : complaint.severity === 'high' ? '#FFEDD5' : '#F3F4F6', color: complaint.severity === 'critical' ? '#DC2626' : complaint.severity === 'high' ? '#C2410C' : '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
                {t('severity.' + complaint.severity)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <ComplaintPhoto complaint={complaint} alt={t('form.image')} unavailable={t('photo.missing')} />
      {complaint.description !== complaint.title && <p style={{
        fontFamily: "'DM Sans', sans-serif",
        fontSize: '14px',
        color: '#6B7280',
        lineHeight: 1.5,
        margin: '0 0 14px 0',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }}>
        {complaint.description}
      </p>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
            📍 {complaint.city}, {complaint.district}
          </span>
          <span style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
            🕒 {timeAgo}
          </span>
          {complaint.assignedOfficeCode && (
            <span style={{
              fontSize: '11px',
              color: '#9CA3AF',
              fontFamily: "'DM Sans', sans-serif",
              padding: '2px 6px',
              background: '#F9FAFB',
              borderRadius: '4px'
            }}>
              {complaint.assignedOfficeCode}
            </span>
          )}
        </div>

        {showUpvote && (
          <UpvoteButton
            count={upvoteCount}
            isUpvoted={isUpvoted}
            onClick={vote}
            disabled={!userId || voting}
          />
        )}
      </div>
    </div>
  );
};

function getTimeAgo(dateString, language) {
  const date = new Date(dateString);
  const seconds = Math.max(0, (Date.now() - date) / 1000);
  const relative = new Intl.RelativeTimeFormat(language + '-IN', { numeric: 'auto' });
  if (seconds < 60) return relative.format(0, 'second');
  if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), 'minute');
  if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), 'hour');
  if (seconds < 604800) return relative.format(-Math.floor(seconds / 86400), 'day');
  return date.toLocaleDateString(language + '-IN', { day: 'numeric', month: 'short' });
}

export default ComplaintCard;
