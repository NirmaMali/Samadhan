import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { useRealtime } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import ComplaintCard from '../components/ComplaintCard';
import { useTranslation } from 'react-i18next';

const Home = () => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [city] = useState('Hunsur');
  const [loadingComplaints, setLoadingComplaints] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    API.get('/api/complaints/public', { params: { city, limit: 5 }, signal })
      .then(({ data }) => {
        if (signal.aborted) return;
        setRecentComplaints(data);
        setLoadError(false);
      })
      .catch(() => { if (!signal.aborted) setLoadError(true); })
      .finally(() => { if (!signal.aborted) setLoadingComplaints(false); });
    API.get('/api/stats/' + city, { signal })
      .then(({ data }) => { if (!signal.aborted) setStats(data); })
      .catch(() => { if (!signal.aborted) setStats(null); });
    return () => controller.abort();
  }, [city, revision]);

  const refresh = () => setRevision(value => value + 1);
  useRealtime('connect', refresh);
  useRealtime('feed:changed', payload => { if (payload.city === city) refresh(); });

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Hero Section */}
      <section style={{
        padding: '80px 24px 60px',
        textAlign: 'center',
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #F0F0F0'
      }}>
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-block',
            padding: '6px 16px',
            borderRadius: '100px',
            backgroundColor: '#FFF7ED',
            color: '#FF6B1A',
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '20px',
            border: '1px solid #FFEDD5'
          }}>
            🏛️ {t('home.badge')}
          </div>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '52px',
            fontWeight: 700,
            color: '#1A1A1A',
            lineHeight: 1.1,
            margin: '0 0 16px'
          }}>
            {t('home.headline1')}<br />
            <span style={{ color: '#FF6B1A' }}>{t('home.headline2')}</span>
          </h1>
          <p style={{
            fontSize: '17px',
            color: '#6B7280',
            lineHeight: 1.6,
            margin: '0 0 32px',
            maxWidth: '500px',
            marginLeft: 'auto',
            marginRight: 'auto'
          }}>
            {t('home.description')}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={isAuthenticated ? '/dashboard' : '/login'} style={{
              padding: '14px 32px',
              borderRadius: '12px',
              backgroundColor: '#FF6B1A',
              color: '#FFF',
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: "'Rajdhani', sans-serif",
              textDecoration: 'none',
              transition: 'all 0.2s ease',
              letterSpacing: '0.5px'
            }}>
              {t('home.report')}
            </Link>
            <Link to="/stats" style={{
              padding: '14px 32px',
              borderRadius: '12px',
              backgroundColor: '#FFFFFF',
              color: '#1A1A1A',
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: "'Rajdhani', sans-serif",
              textDecoration: 'none',
              border: '1.5px solid #E5E7EB',
              transition: 'all 0.2s ease'
            }}>
              {t('home.statistics')}
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section style={{ padding: '60px 24px', backgroundColor: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            textAlign: 'center',
            marginBottom: '40px'
          }}>
            {t('home.how')}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            {[
              { step: '01', title: t('home.step1Title'), desc: t('home.step1Desc'), icon: '📝' },
              { step: '02', title: t('home.step2Title'), desc: t('home.step2Desc'), icon: '📊' },
              { step: '03', title: t('home.step3Title'), desc: t('home.step3Desc'), icon: '✅' }
            ].map((item, idx) => (
              <div key={idx} style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                padding: '28px 24px',
                textAlign: 'center',
                border: '1px solid #F0F0F0',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <span style={{ fontSize: '36px', display: 'block', marginBottom: '12px' }}>{item.icon}</span>
                <div style={{
                  fontFamily: "'Rajdhani', sans-serif",
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#FF6B1A',
                  marginBottom: '6px',
                  letterSpacing: '2px'
                }}>
                  STEP {item.step}
                </div>
                <h3 style={{
                  fontFamily: "'Rajdhani', sans-serif",
                  fontSize: '22px',
                  fontWeight: 700,
                  margin: '0 0 8px',
                  color: '#1A1A1A'
                }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: 1.5, margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* City Stats Bar */}
      {stats && (
        <section style={{
          padding: '24px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #F0F0F0'
        }}>
          <div style={{
            maxWidth: '900px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'center',
            gap: '40px',
            flexWrap: 'wrap'
          }}>
            <StatItem label={t('home.total')} value={stats.overall.total} />
            <StatItem label={t('home.resolved')} value={`${stats.overall.resolutionRate}%`} color="#059669" />
            <StatItem
              label={t('home.topDepartment')}
              value={getTopDept(stats.departments)}
              color="#FF6B1A"
            />
          </div>
        </section>
      )}

      {/* Live Feed */}
      <section style={{ padding: '60px 24px', backgroundColor: '#FAFAFA' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '24px',
              fontWeight: 700,
              color: '#1A1A1A',
              margin: 0
            }}>
              {t('home.recent', { city })}
            </h2>
            <Link to="/dashboard?tab=public" style={{
              fontSize: '13px',
              fontWeight: 600,
              color: '#FF6B1A',
              textDecoration: 'none',
              fontFamily: "'DM Sans', sans-serif"
            }}>
              {t('home.viewAll')} →
            </Link>
          </div>

          {loadingComplaints ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>{t('common.loading')}</div>
          ) : loadError ? (
            <p role="alert">{t('dashboard.loadError')} <button onClick={refresh}>{t('common.retry')}</button></p>
          ) : recentComplaints.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: '#9CA3AF',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #F0F0F0'
            }}>
              {t('dashboard.noPublicComplaints')}
            </div>
          ) : (
            recentComplaints.map(c => (
              <ComplaintCard key={c._id} complaint={c} showUpvote={false} />
            ))
          )}
        </div>
      </section>
    </div>
  );
};

const StatItem = ({ label, value, color = '#1A1A1A' }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{
      fontFamily: "'Rajdhani', sans-serif",
      fontSize: '32px',
      fontWeight: 700,
      color
    }}>
      {value}
    </div>
    <div style={{ fontSize: '13px', color: '#9CA3AF' }}>{label}</div>
  </div>
);

function getTopDept(departments) {
  if (!departments) return '-';
  let top = { code: '-', total: 0 };
  for (const [code, stats] of Object.entries(departments)) {
    if (stats.total > top.total) {
      top = { code, total: stats.total };
    }
  }
  return top.code;
}

export default Home;
