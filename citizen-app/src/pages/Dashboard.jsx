import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import ComplaintForm from '../components/ComplaintForm';
import ComplaintPhoto from '../components/ComplaintPhoto';
import ComplaintCard from '../components/ComplaintCard';
import StatusBadge from '../components/StatusBadge';
import { useRealtime } from '../context/SocketContext';
import Toast from '../components/Toast';
import { useTranslation } from 'react-i18next';

const Dashboard = () => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => new URLSearchParams(window.location.search).get('tab') === 'public' ? 'public' : 'file');
  const [myComplaints, setMyComplaints] = useState([]);
  const [publicComplaints, setPublicComplaints] = useState([]);
  const [loading, setLoading] = useState(activeTab === 'public');
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState('');

  // Public feed filters
  const [sortBy, setSortBy] = useState('newest');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate(activeTab === 'public' ? '/login?tab=public' : '/login', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, activeTab]);

  const changeTab = tab => {
    if (tab === activeTab) return;
    setLoading(tab !== 'file');
    setActiveTab(tab);
  };

  useEffect(() => {
    if (activeTab === 'file' || !isAuthenticated) return undefined;
    setLoadError(false);
    const controller = new AbortController();
    const mine = activeTab === 'my';
    const params = mine ? {} : {
      sort: sortBy === 'upvotes' ? 'upvotes' : undefined,
      category: filterCategory || undefined, status: filterStatus || undefined
    };
    API.get('/api/complaints/' + activeTab, { params, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) (mine ? setMyComplaints : setPublicComplaints)(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [activeTab, isAuthenticated, sortBy, filterCategory, filterStatus, revision]);

  const refresh = () => setRevision(value => value + 1);
  const handleUpvote = async id => {
    try {
      await API.post('/api/complaints/' + id + '/upvote');
      refresh();
    } catch {
      setToast(t('duplicates.failed'));
    }
  };

  useRealtime('connect', refresh);
  useRealtime('feed:changed', () => { if (activeTab === 'public') refresh(); });
  useRealtime('complaint:created', () => { if (activeTab === 'my') refresh(); });
  useRealtime('complaint:upvoted', () => { if (activeTab === 'my') refresh(); });
  useRealtime('complaint:status', payload => {
    if (activeTab === 'my') {
      setMyComplaints(prev => prev.map(c => c._id === payload._id ? { ...c, ...payload } : c));
      refresh();
    }
    setToast([t('toasts.status'), payload.title, t('status.' + payload.status)].join(' · '));
  });

  if (authLoading || !isAuthenticated) return null;

  const tabs = [
    { key: 'file', label: `📝 ${t('tabs.file')}` },
    { key: 'my', label: `📋 ${t('tabs.my')}` },
    { key: 'public', label: `🌐 ${t('tabs.public')}` }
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
            {t('dashboard.title')}
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            {t('dashboard.welcome')}{user?.name ? `, ${user.name}` : ''}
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
              onClick={() => changeTab(t.key)}
              style={{
                flex: 1,
                padding: '12px 6px', minWidth: 0, overflowWrap: 'anywhere',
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

        {loadError && activeTab !== 'file' && <p role="alert" style={{ marginBottom: 16 }}>
          {t('dashboard.loadError')} <button onClick={refresh}>{t('common.retry')}</button>
        </p>}
        {activeTab === 'file' && (
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            padding: 'clamp(16px, 4vw, 28px)',
            border: '1px solid #F0F0F0'
          }}>
            <h2 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '22px',
              fontWeight: 700,
              color: '#1A1A1A',
              margin: '0 0 20px'
            }}>
              {t('dashboard.fileComplaint')}
            </h2>
            <ComplaintForm
              onSuccess={code => { setToast(t('form.success') + ' ' + code); changeTab('my'); }}
              onUpvoted={() => {
                setFilterCategory('');
                setFilterStatus('');
                setSortBy('upvotes');
                setToast(t('duplicates.done'));
                changeTab('public');
              }}
            />
          </div>
        )}

        {activeTab === 'my' && (
          <div>
            {loadError ? null : loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>{t('common.loading')}...</div>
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
                  {t('dashboard.noComplaintsTitle')}
                </h3>
                <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0 }}>
                  {t('dashboard.noComplaintsDescription')}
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
                  {c.description !== c.title && <p style={{ marginBottom: 12, overflowWrap: 'anywhere' }}>{c.description}</p>}
                  <ComplaintPhoto complaint={c} alt={t('form.image')} unavailable={t('photo.missing')} />
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '6px',
                      backgroundColor: '#FFF7ED', color: '#FF6B1A',
                      fontWeight: 600, fontSize: '12px', textTransform: 'capitalize'
                    }}>{t('category.' + c.category)}</span>
                    {c.severity && <span>{t('stats.severity')} · {t('severity.' + c.severity)}</span>}
                    <span>📍 {c.assignedOfficeCode}</span>
                    <span>🕒 {new Date(c.createdAt).toLocaleDateString(i18n.language + '-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    <span>▲ {c.upvotes?.length || 0} {t('dashboard.upvotes')}</span>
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
                <option value="newest">{t('dashboard.newest')}</option>
                <option value="upvotes">{t('dashboard.mostUpvoted')}</option>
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
                <option value="">{t('dashboard.allCategories')}</option>
                <option value="water">{t('categories.water')}</option>
                <option value="roads">{t('categories.roads')}</option>
                <option value="electricity">{t('categories.electricity')}</option>
                <option value="sanitation">{t('categories.sanitation')}</option>
                <option value="parks">{t('categories.parks')}</option>
                <option value="other">{t('categories.other')}</option>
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
                <option value="">{t('dashboard.allStatuses')}</option>
                <option value="open">{t('statuses.open')}</option>
                <option value="in-progress">{t('statuses.inProgress')}</option>
                <option value="resolved">{t('statuses.resolved')}</option>
                <option value="closed">{t('statuses.closed')}</option>
              </select>
            </div>

            {loadError ? null : loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>{t('common.loading')}...</div>
            ) : publicComplaints.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px 24px',
                backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0'
              }}>
                <p style={{ fontSize: '14px', color: '#9CA3AF' }}>{t('dashboard.noPublicComplaints')}</p>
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

        {toast && <Toast message={toast} onClose={() => setToast('')} />}
      </div>
    </div>
  );
};

export default Dashboard;
