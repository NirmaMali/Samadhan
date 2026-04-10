import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import StatsCard from '../components/StatsCard';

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

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line
  }, [city]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data } = await API.get(`/api/stats/${city}`);
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
    setLoading(false);
  };

  const handleCitySearch = (e) => {
    e.preventDefault();
    if (inputCity.trim()) setCity(inputCity.trim());
  };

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
            City Statistics
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: '0 0 20px', fontFamily: "'DM Sans', sans-serif" }}>
            Department-wise complaint performance
          </p>

          <form onSubmit={handleCitySearch} style={{ display: 'flex', gap: '10px', maxWidth: '400px' }}>
            <input
              type="text"
              value={inputCity}
              onChange={(e) => setInputCity(e.target.value)}
              placeholder="Enter city name"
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
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#9CA3AF' }}>Loading statistics...</div>
        ) : !stats ? (
          <div style={{
            textAlign: 'center', padding: '60px', backgroundColor: '#FFF',
            borderRadius: '16px', border: '1px solid #F0F0F0', color: '#9CA3AF'
          }}>
            No statistics found for "{city}"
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
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>Total Complaints</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '36px', fontWeight: 700, color: '#059669' }}>
                  {stats.overall.resolved}
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>Resolved</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '36px', fontWeight: 700, color: '#FF6B1A' }}>
                  {stats.overall.resolutionRate}%
                </div>
                <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>Resolution Rate</div>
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
          </>
        )}
      </div>
    </div>
  );
};

export default Stats;
