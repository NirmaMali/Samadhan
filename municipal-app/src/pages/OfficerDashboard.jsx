import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import ComplaintRow from '../components/ComplaintRow';
import { useRealtime } from '../context/SocketContext';
import Toast from '../components/Toast';

const OfficerDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortPriority, setSortPriority] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!isAuthenticated) { navigate('/'); return; }
    if (user?.role !== 'officer') { navigate('/head-dashboard'); return; }
  }, [isAuthenticated, user, navigate]);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/api/complaints/assigned', {
        params: { 
          status: filterStatus !== 'all' ? filterStatus : undefined,
          priority: sortPriority ? 'high' : undefined
        }
      });
      setComplaints(data);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    }
    setLoading(false);
  }, [filterStatus, sortPriority]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'officer') fetchComplaints();
  }, [fetchComplaints, isAuthenticated, user]);

  const allComplaints = sortPriority
    ? [...complaints].sort((a, b) => {
        const rank = { critical: 4, high: 3, medium: 2, low: 1 };
        const aScore = (rank[a.severity] || 0) * 10 + (a.upvotes?.length || 0);
        const bScore = (rank[b.severity] || 0) * 10 + (b.upvotes?.length || 0);
        return bScore - aScore;
      })
    : complaints;

  const statusCounts = {
    all: allComplaints.length,
    open: allComplaints.filter(c => c.status === 'open').length,
    'in-progress': allComplaints.filter(c => c.status === 'in-progress').length,
    resolved: allComplaints.filter(c => c.status === 'resolved').length,
    closed: allComplaints.filter(c => c.status === 'closed').length
  };

  const statuses = ['all', 'open', 'in-progress', 'resolved', 'closed'];
  const statusLabels = { all: 'All', open: 'Open', 'in-progress': 'In Progress', resolved: 'Resolved', closed: 'Closed' };
  const statusColors = { all: '#1A1A1A', open: '#DC2626', 'in-progress': '#D97706', resolved: '#059669', closed: '#6B7280' };

  useRealtime('complaint:created', payload => {
    setComplaints(prev => prev.some(c => c._id === payload._id) ? prev : [payload, ...prev]);
    setToast(`New complaint: ${payload.title}`);
  });
  useRealtime('complaint:status', payload => {
    setComplaints(prev => prev.map(c => c._id === payload._id ? { ...c, status: payload.status, severity: payload.severity || c.severity } : c));
  });

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', backgroundColor: '#FAFAFA' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            Officer Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            Department: {user?.officeCode} — Manage assigned complaints
          </p>
        </div>

        {/* Stats Summary */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '12px',
          marginBottom: '24px'
        }}>
          {[
            { label: 'Total', value: statusCounts.all, color: '#1A1A1A', bg: '#FFFFFF' },
            { label: 'Open', value: statusCounts.open, color: '#DC2626', bg: '#FEF2F2' },
            { label: 'In Progress', value: statusCounts['in-progress'], color: '#D97706', bg: '#FFFBEB' },
            { label: 'Resolved', value: statusCounts.resolved, color: '#059669', bg: '#ECFDF5' }
          ].map((s, i) => (
            <div key={i} style={{
              backgroundColor: s.bg,
              borderRadius: '14px',
              padding: '18px',
              border: '1px solid #F0F0F0',
              textAlign: 'center'
            }}>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '28px', fontWeight: 700, color: s.color }}>
                {s.value}
              </div>
              <div style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {statuses.map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: filterStatus === s ? '2px solid #FF6B1A' : '1.5px solid #E5E7EB',
                backgroundColor: filterStatus === s ? '#FFF7ED' : '#FFFFFF',
                color: filterStatus === s ? '#FF6B1A' : '#6B7280',
                fontSize: '13px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{
                display: 'inline-block',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: statusColors[s],
                marginRight: '6px'
              }} />
              {statusLabels[s]}
              <span style={{
                marginLeft: '6px',
                backgroundColor: filterStatus === s ? '#FF6B1A' : '#E5E7EB',
                color: filterStatus === s ? '#FFF' : '#6B7280',
                padding: '1px 7px',
                borderRadius: '100px',
                fontSize: '11px',
                fontWeight: 700
              }}>
                {statusCounts[s]}
              </span>
            </button>
          ))}
        </div>

        {/* Priority Toggle */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ fontSize: '14px', color: '#1A1A1A', fontWeight: 600, fontFamily: "'DM Sans', sans-serif", marginRight: '12px' }}>
            Sort by Priority
          </label>
          <button
            onClick={() => setSortPriority(prev => !prev)}
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              border: '1.5px solid #E5E7EB',
              backgroundColor: sortPriority ? '#FFEDD5' : '#FFFFFF',
              color: sortPriority ? '#C2410C' : '#6B7280',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: "'DM Sans', sans-serif",
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span style={{
              display: 'inline-block',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: sortPriority ? '#C2410C' : '#9CA3AF',
              transition: 'background-color 0.15s ease'
            }} />
            {sortPriority ? 'High Priority First' : 'Default Order'}
          </button>
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '13px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
          <input type="checkbox" checked={sortPriority} onChange={e => setSortPriority(e.target.checked)} /> Priority (severity + upvotes)
        </label>

        {/* Complaints */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#9CA3AF' }}>Loading complaints...</div>
        ) : complaints.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 24px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #F0F0F0'
          }}>
            <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>✅</span>
            <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 8px' }}>
              No complaints
            </h3>
            <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
              {filterStatus === 'all' ? 'No complaints assigned to your department' : `No ${statusLabels[filterStatus].toLowerCase()} complaints`}
            </p>
          </div>
        ) : (
          allComplaints.map(c => (
            <ComplaintRow key={c._id} complaint={c} onStatusUpdated={fetchComplaints} />
          ))
        )}

        {/* Toast Notification */}
        {toast && (
          <Toast message={toast} onClose={() => setToast('')} />
        )}
      </div>
    </div>
  );
};

export default OfficerDashboard;
