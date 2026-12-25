import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import StatsCard from '../components/StatsCard';
import HeatMap from '../components/HeatMap';
import { useTranslation } from 'react-i18next';
import { useRealtime } from '../context/SocketContext';

const DEPT_NAMES = {
  WTR: 'water',
  RDS: 'roads',
  ELE: 'electricity',
  SAN: 'sanitation',
  PRK: 'parks',
  OTH: 'other'
};

const Stats = () => {
  const [city, setCity] = useState('Hunsur');
  const [inputCity, setInputCity] = useState('Hunsur');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [heatPoints, setHeatPoints] = useState([]);
  const [heatLoading, setHeatLoading] = useState(false);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [heatVersion, setHeatVersion] = useState(0);

  const { t } = useTranslation();

  const [failed, setFailed] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    API.get('/api/stats/' + encodeURIComponent(city), { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setStats(data?.overall && data.departments ? data : null);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        setStats(null);
        setFailed(err.response?.status !== 404);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [city, heatVersion]);

  useEffect(() => {
    const controller = new AbortController();
    setHeatLoading(true);
    setMapError(false);
    const timer = setTimeout(async () => {
      try {
        const { data } = await API.get('/api/stats/heatmap', {
          params: { city, category: category || undefined, status: status || undefined },
          signal: controller.signal
        });
        if (!controller.signal.aborted) setHeatPoints(data.points || []);
      } catch {
        if (!controller.signal.aborted) setMapError(true);
      } finally {
        if (!controller.signal.aborted) setHeatLoading(false);
      }
    }, 300);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [city, category, status, heatVersion]);

  const refresh = () => setHeatVersion(v => v + 1);
  const handleCitySearch = (e) => {
    e.preventDefault();
    if (inputCity.trim() === city) refresh();
    else if (inputCity.trim()) setCity(inputCity.trim());
  };

  useRealtime('connect', refresh);
  useRealtime('feed:changed', payload => {
    if (payload.city.toLowerCase() === city.toLowerCase()) refresh();
  });

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', backgroundColor: '#FAFAFA' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px' }}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            {t('stats.title')}
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: '0 0 20px', fontFamily: "'DM Sans', sans-serif" }}>
            {t('stats.subtitle')}
          </p>

          <form onSubmit={handleCitySearch} style={{ display: 'flex', gap: '10px', maxWidth: '400px' }}>
            <input
              type="text"
              value={inputCity}
              onChange={(e) => setInputCity(e.target.value)}
              placeholder={t('stats.enterCity')}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1.5px solid #E5E7EB',
                fontSize: '14px',
                fontFamily: "'DM Sans', sans-serif",
                backgroundColor: '#FFFFFF',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            <button
              type="submit"
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: '#FF6B1A',
                color: '#FFF',
                fontSize: '14px',
                fontWeight: 700,
                fontFamily: "'Rajdhani', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {t('stats.search')}
            </button>
          </form>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#9CA3AF' }}>{t('stats.loading')}</div>
        ) : !stats ? (
          <div style={{
            textAlign: 'center', padding: '60px', backgroundColor: '#FFF',
            borderRadius: '16px', border: '1px solid #F0F0F0', color: '#9CA3AF'
          }}>
            {failed ? t('stats.failed') : t('stats.notFound', { city })}
          </div>
        ) : (
          <>
            {/* Overall Summary */}
            <div style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #F0F0F0',
              marginBottom: '24px',
              display: 'flex',
              justifyContent: 'space-around',
              flexWrap: 'wrap',
              gap: '20px'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '36px', fontWeight: 700, color: '#1A1A1A' }}>
                  {stats.overall.total}
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{t('stats.total')}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '36px', fontWeight: 700, color: '#059669' }}>
                  {stats.overall.resolved}
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{t('stats.resolved')}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '36px', fontWeight: 700, color: '#FF6B1A' }}>
                  {stats.overall.resolutionRate}%
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{t('stats.resolutionRate')}</div>
              </div>
            </div>

            {/* Department Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '16px'
            }}>
              {Object.entries(stats.departments).map(([code, deptStats]) => (
                <StatsCard
                  key={code}
                  deptCode={code}
                  deptName={DEPT_NAMES[code] || 'other'}
                  stats={deptStats}
                />
              ))}
            </div>

            {/* Problem Hotspots Section */}
            <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '28px 0 14px' }}>{t('stats.hotspots')}</h2>
            <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0', padding: '16px', marginBottom: '24px' }}>
              {mapError ? <p role="alert">{t('stats.mapError')} <button onClick={refresh}>{t('common.retry')}</button></p> :
                <HeatMap points={heatPoints} loading={heatLoading} category={category} status={status} onCategoryChange={setCategory} onStatusChange={setStatus} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Stats;
