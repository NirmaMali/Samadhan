import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';

const ResetPassword = () => {
  const { user, isAuthenticated, loading: restoring, login } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (restoring) return;
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    // If user doesn't need reset, redirect to dashboard
    if (user && !user.mustResetPassword) {
      navigate(user.role === 'head' ? '/head-dashboard' : '/officer-dashboard');
    }
  }, [restoring, isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!newPassword || !confirmPassword) {
      setError('Both fields are required.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await API.put('/api/staff/reset-password', { newPassword, confirmPassword });
      login(data.token, { ...user, mustResetPassword: false });
      navigate(user.role === 'head' ? '/head-dashboard' : '/officer-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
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
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '14px',
            backgroundColor: '#FF6B1A', display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px',
            color: '#FFF', fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '24px'
          }}>🔒</div>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '26px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 6px'
          }}>
            Reset Your Password
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            You must set a new password before continuing
          </p>
        </div>

        {/* Warning box */}
        <div style={{
          padding: '12px 16px',
          borderRadius: '10px',
          backgroundColor: '#FFFBEB',
          border: '1px solid #FDE68A',
          fontSize: '13px',
          color: '#92400E',
          marginBottom: '20px',
          fontFamily: "'DM Sans', sans-serif",
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{ fontSize: '16px' }}>⚠️</span>
          Your account has a temporary password. Please set a new one.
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
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
              placeholder="Minimum 6 characters"
              style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
              placeholder="Re-enter your new password"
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
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            {loading && (
              <span style={{
                width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#FFF', borderRadius: '50%',
                animation: 'spin 0.6s linear infinite', display: 'inline-block'
              }} />
            )}
            {loading ? 'Updating...' : 'Set New Password'}
          </button>
        </form>

        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
};

export default ResetPassword;
