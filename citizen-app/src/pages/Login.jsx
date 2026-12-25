import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { useTranslation } from 'react-i18next';

const Login = () => {
  const [tab, setTab] = useState('phone');
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const destination = new URLSearchParams(window.location.search).get('tab') === 'public'
    ? '/dashboard?tab=public' : '/dashboard';

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [sentOtp, setSentOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [expiry, setExpiry] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  // Aadhaar state
  const [aadhaar, setAadhaar] = useState('');

  // Common state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate(destination, { replace: true });
  }, [isAuthenticated, navigate, destination]);

  // Countdown timer
  useEffect(() => {
    if (!expiry) return;
    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
      setTimeLeft(diff);
      if (diff === 0) {
        clearInterval(interval);
        setOtpSent(false);
        setSentOtp('');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [expiry]);

  const handleSendOtp = async () => {
    setError('');
    if (!/^\d{10}$/.test(phone)) {
      setError(t('login.invalidPhone'));
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/api/auth/send-otp', { phone });
      setOtp('');
      setSentOtp(data.otp);
      setOtpSent(true);
      setExpiry(Date.now() + 5 * 60 * 1000);
      setTimeLeft(300);
    } catch (err) {
      setError(t('login.otpFailed'));
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError(t('login.invalidOtp'));
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/api/auth/verify-otp', { phone, otp });
      login(data.token, data.citizen);
    } catch (err) {
      setError(t(err.response?.status === 400 ? 'login.invalidOtpResponse' : 'login.loginFailed'));
    }
    setLoading(false);
  };

  const handleAadhaarLogin = async () => {
    setError('');
    const cleaned = aadhaar.replace(/\s/g, '');
    if (!/^\d{12}$/.test(cleaned)) {
      setError(t('login.aadhaarInvalid'));
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/api/auth/aadhaar-login', { aadhaar: cleaned });
      login(data.token, data.citizen);
    } catch (err) {
      setError(t('login.loginFailed'));
    }
    setLoading(false);
  };

  const formatAadhaar = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1.5px solid #E5E7EB',
    fontSize: '16px',
    fontFamily: "'DM Sans', sans-serif",
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
    outline: 'none',
    transition: 'all 0.2s ease',
    boxSizing: 'border-box'
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FAFAFA',
      padding: '40px 16px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        backgroundColor: '#FFFFFF',
        borderRadius: '20px',
        padding: '36px 32px',
        border: '1px solid #F0F0F0'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '14px',
            backgroundColor: '#FF6B1A', display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 14px',
            color: '#FFF', fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '22px'
          }}>S</div>
          <h1 style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '28px',
            fontWeight: 700,
            color: '#1A1A1A',
            margin: '0 0 4px'
          }}>
            {t('login.title')}
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0 }}>
            {t('login.subtitle')}
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderRadius: '12px',
          backgroundColor: '#F3F4F6',
          padding: '4px',
          marginBottom: '24px'
        }}>
          {['phone', 'aadhaar'].map(key => (
            <button
              key={key}
              disabled={loading}
              onClick={() => { setTab(key); setError(''); }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: tab === key ? '#FFFFFF' : 'transparent',
                color: tab === key ? '#1A1A1A' : '#9CA3AF',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: tab === key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
              }}
            >
              {key === 'phone' ? `📱 ${t('login.otp')}` : `🆔 ${t('login.aadhaar')}`}
            </button>
          ))}
        </div>

        {error && (
          <div style={{
            padding: '12px 16px', borderRadius: '10px', backgroundColor: '#FEF2F2',
            color: '#DC2626', fontSize: '14px', marginBottom: '16px', border: '1px solid #FECACA'
          }}>
            {error}
          </div>
        )}

        {tab === 'phone' ? (
          <div>
            {!otpSent ? (
              <>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  {t('login.phone')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={t('login.phonePlaceholder')}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
                />
                <button
                  onClick={handleSendOtp}
                  disabled={loading || phone.length !== 10}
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
                    marginTop: '16px',
                    opacity: (loading || phone.length !== 10) ? 0.6 : 1,
                    transition: 'all 0.2s ease'
                  }}
                >
                  {loading ? t('common.loading') : t('login.sendOtp')}
                </button>
              </>
            ) : (
              <>
                {/* OTP Testing Display */}
                <div style={{
                  padding: '14px 18px',
                  borderRadius: '12px',
                  backgroundColor: '#FFFBEB',
                  border: '2px dashed #F59E0B',
                  marginBottom: '16px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#D97706', marginBottom: '6px', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    ⚠️ {t('login.demo')}
                  </div>
                  <div style={{
                    fontFamily: "'Rajdhani', sans-serif",
                    fontSize: '36px',
                    fontWeight: 700,
                    color: '#1A1A1A',
                    letterSpacing: '8px'
                  }}>
                    {sentOtp}
                  </div>
                  <div style={{ fontSize: '13px', color: '#D97706', marginTop: '4px', fontWeight: 600 }}>
                    {t('login.expires', { time: formatTime(timeLeft) })}
                  </div>
                </div>

                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                  {t('login.otpLabel')}
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={t('login.otpPlaceholder')}
                  maxLength={6}
                  style={{
                    ...inputStyle,
                    fontSize: '24px',
                    fontWeight: 700,
                    letterSpacing: '8px',
                    textAlign: 'center',
                    fontFamily: "'Rajdhani', sans-serif"
                  }}
                  onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
                />
                <button
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length !== 6}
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
                    marginTop: '16px',
                    opacity: (loading || otp.length !== 6) ? 0.6 : 1,
                    transition: 'all 0.2s ease'
                  }}
                >
                  {loading ? t('common.loading') : t('login.verifyOtp')}
                </button>
                <button
                  disabled={loading}
                  onClick={() => { setOtpSent(false); setSentOtp(''); setOtp(''); setExpiry(null); }}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: '#6B7280',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    marginTop: '8px'
                  }}
                >
                  ← {t('login.changePhone')}
                </button>
              </>
            )}
          </div>
        ) : (
          <div>
            <div style={{
              padding: '10px 14px',
              borderRadius: '10px',
              backgroundColor: '#FFF7ED',
              border: '1px solid #FFEDD5',
              fontSize: '12px',
              color: '#D97706',
              marginBottom: '16px'
            }}>
              ℹ️ {t('login.simulated')}
            </div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
              {t('login.aadhaarLabel')}
            </label>
            <input
              type="text"
              value={aadhaar}
              onChange={(e) => setAadhaar(formatAadhaar(e.target.value))}
              placeholder={t('login.aadhaarPlaceholder')}
              style={{
                ...inputStyle,
                fontSize: '20px',
                fontWeight: 600,
                letterSpacing: '2px',
                textAlign: 'center',
                fontFamily: "'Rajdhani', sans-serif"
              }}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
            <button
              onClick={handleAadhaarLogin}
              disabled={loading || aadhaar.replace(/\s/g, '').length !== 12}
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
                marginTop: '16px',
                opacity: (loading || aadhaar.replace(/\s/g, '').length !== 12) ? 0.6 : 1,
                transition: 'all 0.2s ease'
              }}
            >
              {loading ? t('common.loading') : t('login.login')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
