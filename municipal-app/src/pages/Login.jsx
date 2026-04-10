import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'head' ? '/head-dashboard' : '/officer-dashboard');
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/api/auth/staff-login', { email, password });
      login(data.token, data.staff);
      navigate(data.staff.role === 'head' ? '/head-dashboard' : '/officer-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1.5px solid #E5E7EB',
    fontSize: '15px',
    fontFamily: "'DM Sans', sans-serif",
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
    outline: 'none',
    transition: 'all 0.2s ease',
    boxSizing: 'border-box'
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FAFAFA',
      padding: '40px 16px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: '#FFFFFF',
        borderRadius: '20px',
        padding: '40px 36px',
        border: '1px solid #F0F0F0'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '14px',
            backgroundColor: '#FF6B1A', display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px',
            color: '#FFF', fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '24px'
          }}>S</div>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            Municipality Portal
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            Staff login for complaint management
          </p>
        </div>

        {error && (
          <div style={{
            padding: '12px 16px', borderRadius: '10px', backgroundColor: '#FEF2F2',
            color: '#DC2626', fontSize: '14px', marginBottom: '16px', border: '1px solid #FECACA',
            fontFamily: "'DM Sans', sans-serif"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              placeholder="Enter your email"
              style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              placeholder="Enter your password"
              style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: '#FF6B1A',
              color: '#FFF',
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: "'Rajdhani', sans-serif",
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.2s ease',
              letterSpacing: '0.5px'
            }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {/* Demo Credentials */}
        <div style={{
          marginTop: '28px',
          padding: '18px',
          backgroundColor: '#F9FAFB',
          borderRadius: '12px',
          border: '1px solid #F0F0F0'
        }}>
          <div style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#9CA3AF',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '12px',
            fontFamily: "'DM Sans', sans-serif"
          }}>
            Demo Credentials
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { role: 'Municipal Head', email: 'head@hunsurmun.in', password: 'head123' },
              { role: 'Water Officer', email: 'water@hunsurmun.in', password: 'staff123' },
              { role: 'Roads Officer', email: 'roads@hunsurmun.in', password: 'staff123' },
              { role: 'Electricity Officer', email: 'elec@hunsurmun.in', password: 'staff123' }
            ].map((cred, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => { setEmail(cred.email); setPassword(cred.password); setError(''); }}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: '#FFFFFF',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontFamily: "'DM Sans', sans-serif",
                  transition: 'all 0.15s ease',
                  textAlign: 'left',
                  width: '100%'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#FF6B1A'; e.currentTarget.style.backgroundColor = '#FFF7ED'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E5E7EB'; e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
              >
                <span style={{ fontWeight: 600, color: '#374151' }}>{cred.role}</span>
                <span style={{ color: '#9CA3AF' }}>{cred.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
