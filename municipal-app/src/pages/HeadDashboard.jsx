import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import DeptStatsTable from '../components/DeptStatsTable';
import ComplaintRow from '../components/ComplaintRow';

const HeadDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [activeView, setActiveView] = useState('overview');

  useEffect(() => {
    if (!isAuthenticated) { navigate('/'); return; }
    if (user?.role !== 'head') { navigate('/officer-dashboard'); return; }
  }, [isAuthenticated, user, navigate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [complaintsRes, statsRes] = await Promise.all([
        API.get('/api/complaints/assigned', { params: { status: filterStatus !== 'all' ? filterStatus : undefined } }),
        API.get(`/api/stats/Hunsur`)
      ]);
      setComplaints(complaintsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
    setLoading(false);
  }, [filterStatus]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'head') fetchData();
  }, [fetchData, isAuthenticated, user]);

  const statusCounts = {
    all: complaints.length,
    open: complaints.filter(c => c.status === 'open').length,
    'in-progress': complaints.filter(c => c.status === 'in-progress').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    closed: complaints.filter(c => c.status === 'closed').length
  };

  const statuses = ['all', 'open', 'in-progress', 'resolved', 'closed'];
  const statusLabels = { all: 'All', open: 'Open', 'in-progress': 'In Progress', resolved: 'Resolved', closed: 'Closed' };

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', backgroundColor: '#FAFAFA' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            Head Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            Office: {user?.officeCode} — Overview of all departments
          </p>
        </div>

        {/* View Tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: '#F3F4F6',
          borderRadius: '14px',
          padding: '4px',
          marginBottom: '24px',
          maxWidth: '400px'
        }}>
          {[
            { key: 'overview', label: '📊 Overview' },
            { key: 'complaints', label: '📋 All Complaints' }
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveView(t.key)}
              style={{
                flex: 1,
                padding: '10px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: activeView === t.key ? '#FFFFFF' : 'transparent',
                color: activeView === t.key ? '#1A1A1A' : '#9CA3AF',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: activeView === t.key ? '0 1px 4px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#9CA3AF' }}>Loading...</div>
        ) : activeView === 'overview' ? (
          <>
            {/* Summary Stat Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '14px',
              marginBottom: '24px'
            }}>
              {[
                { label: 'Total', value: stats?.overall?.total || 0, color: '#1A1A1A', bg: '#FFFFFF' },
                { label: 'Open', value: statusCounts.open, color: '#DC2626', bg: '#FEF2F2' },
                { label: 'In Progress', value: statusCounts['in-progress'], color: '#D97706', bg: '#FFFBEB' },
                { label: 'Resolved', value: statusCounts.resolved + statusCounts.closed, color: '#059669', bg: '#ECFDF5' }
              ].map((s, i) => (
                <div key={i} style={{
                  backgroundColor: s.bg,
                  borderRadius: '14px',
                  padding: '20px',
                  border: '1px solid #F0F0F0',
                  textAlign: 'center'
                }}>
                  <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '32px', fontWeight: 700, color: s.color }}>
                    {s.value}
                  </div>
                  <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Department Performance Table */}
            <h2 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '20px',
              fontWeight: 700,
              color: '#1A1A1A',
              margin: '0 0 14px'
            }}>
              Department Performance
            </h2>
            <DeptStatsTable stats={stats} />
          </>
        ) : (
          <>
            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {statuses.map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: filterStatus === s ? '2px solid #FF6B1A' : '1.5px solid #E5E7EB',
                    backgroundColor: filterStatus === s ? '#FFF7ED' : '#FFFFFF',
                    color: filterStatus === s ? '#FF6B1A' : '#6B7280',
                    fontSize: '13px',
                    fontWeight: 600,
                    fontFamily: "'DM Sans', sans-serif",
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {statusLabels[s]} ({statusCounts[s]})
                </button>
              ))}
            </div>

            {/* Complaints List */}
            {complaints.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px',
                backgroundColor: '#FFF', borderRadius: '16px', border: '1px solid #F0F0F0',
                color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif"
              }}>
                No complaints found
              </div>
            ) : (
              complaints.map(c => (
                <ComplaintRow key={c._id} complaint={c} onStatusUpdated={fetchData} />
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HeadDashboard;
