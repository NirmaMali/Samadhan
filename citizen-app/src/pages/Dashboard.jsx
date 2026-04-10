import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import ComplaintForm from '../components/ComplaintForm';
import ComplaintCard from '../components/ComplaintCard';
import StatusBadge from '../components/StatusBadge';

const Dashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('file');
  const [myComplaints, setMyComplaints] = useState([]);
  const [publicComplaints, setPublicComplaints] = useState([]);
  const [loadingMy, setLoadingMy] = useState(false);
  const [loadingPublic, setLoadingPublic] = useState(false);

  // Public feed filters
  const [sortBy, setSortBy] = useState('newest');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  const fetchMyComplaints = useCallback(async () => {
    setLoadingMy(true);
    try {
      const { data } = await API.get('/api/complaints/my');
      setMyComplaints(data);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    }
    setLoadingMy(false);
  }, []);

  const fetchPublicComplaints = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const params = { sort: sortBy === 'upvotes' ? 'upvotes' : undefined };
      if (filterCategory) params.category = filterCategory;
      if (filterStatus) params.status = filterStatus;
      const { data } = await API.get('/api/complaints/public', { params });
      setPublicComplaints(data);
    } catch (err) {
      console.error('Failed to fetch public complaints:', err);
    }
    setLoadingPublic(false);
  }, [sortBy, filterCategory, filterStatus]);

  useEffect(() => {
    if (activeTab === 'my') fetchMyComplaints();
    if (activeTab === 'public') fetchPublicComplaints();
  }, [activeTab, fetchMyComplaints, fetchPublicComplaints]);

  const handleUpvote = async (complaintId) => {
    try {
      await API.post(`/api/complaints/${complaintId}/upvote`);
      fetchPublicComplaints();
    } catch (err) {
      console.error('Upvote error:', err);
    }
  };

  const tabs = [
    { key: 'file', label: '📝 File Complaint' },
    { key: 'my', label: '📋 My Complaints' },
    { key: 'public', label: '🌐 Public Feed' }
  ];

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', backgroundColor: '#FAFAFA' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 16px' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            Welcome back{user?.name ? `, ${user.name}` : ''}
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: '#F3F4F6',
          borderRadius: '14px',
          padding: '4px',
          marginBottom: '24px'
        }}>
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: activeTab === t.key ? '#FFFFFF' : 'transparent',
                color: activeTab === t.key ? '#1A1A1A' : '#9CA3AF',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: activeTab === t.key ? '0 1px 4px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'file' && (
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            padding: '28px',
            border: '1px solid #F0F0F0'
          }}>
            <h2 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '22px',
              fontWeight: 700,
              color: '#1A1A1A',
              margin: '0 0 20px'
            }}>
              File a New Complaint
            </h2>
            <ComplaintForm onSuccess={() => { setActiveTab('my'); fetchMyComplaints(); }} />
          </div>
        )}

        {activeTab === 'my' && (
          <div>
            {loadingMy ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>Loading...</div>
            ) : myComplaints.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '60px 24px',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #F0F0F0'
              }}>
                <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>📝</span>
                <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 8px' }}>
                  No complaints yet
                </h3>
                <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0 }}>
                  File your first complaint to get started
                </p>
              </div>
            ) : (
              myComplaints.map(c => (
                <div key={c._id} style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  padding: '20px 24px',
                  border: '1px solid #F0F0F0',
                  marginBottom: '12px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <h3 style={{
                      fontFamily: "'Rajdhani', sans-serif",
                      fontSize: '17px',
                      fontWeight: 700,
                      color: '#1A1A1A',
                      margin: 0
                    }}>
                      {c.title}
                    </h3>
                    <StatusBadge status={c.status} />
                  </div>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '6px',
                      backgroundColor: '#FFF7ED', color: '#FF6B1A',
                      fontWeight: 600, fontSize: '12px', textTransform: 'capitalize'
                    }}>{c.category}</span>
                    <span>📍 {c.assignedOfficeCode}</span>
                    <span>🕒 {new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    <span>▲ {c.upvotes?.length || 0} upvotes</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'public' && (
          <div>
            {/* Filters */}
            <div style={{
              display: 'flex',
              gap: '10px',
              marginBottom: '16px',
              flexWrap: 'wrap',
              alignItems: 'center'
            }}>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #E5E7EB',
                  backgroundColor: '#FFF',
                  fontSize: '13px',
                  fontFamily: "'DM Sans', sans-serif",
                  color: '#374151',
                  cursor: 'pointer'
                }}
              >
                <option value="newest">Newest</option>
                <option value="upvotes">Most Upvoted</option>
              </select>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #E5E7EB',
                  backgroundColor: '#FFF',
                  fontSize: '13px',
                  fontFamily: "'DM Sans', sans-serif",
                  color: '#374151',
                  cursor: 'pointer'
                }}
              >
                <option value="">All Categories</option>
                <option value="water">Water</option>
                <option value="roads">Roads</option>
                <option value="electricity">Electricity</option>
                <option value="sanitation">Sanitation</option>
                <option value="parks">Parks</option>
                <option value="other">Other</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #E5E7EB',
                  backgroundColor: '#FFF',
                  fontSize: '13px',
                  fontFamily: "'DM Sans', sans-serif",
                  color: '#374151',
                  cursor: 'pointer'
                }}
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {loadingPublic ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>Loading...</div>
            ) : publicComplaints.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px 24px',
                backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0'
              }}>
                <p style={{ fontSize: '14px', color: '#9CA3AF' }}>No public complaints found</p>
              </div>
            ) : (
              publicComplaints.map(c => (
                <ComplaintCard
                  key={c._id}
                  complaint={c}
                  onUpvote={handleUpvote}
                  userId={user?.id}
                  showUpvote={true}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
