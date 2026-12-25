import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';

// --- City Head credentials (mirrors backend CITY_HEADS) ---
const CITY_HEADS = {
  "Bangalore":   { email: "head@bbmpmun.in",     password: "head123", officeCode: "KA-BNG-BNG" },
  "Mysore":      { email: "head@mysurmun.in",     password: "head123", officeCode: "KA-MYS-MYS" },
  "Hunsur":      { email: "head@hunsurmun.in",    password: "head123", officeCode: "KA-MYS-HUN" },
  "Mangalore":   { email: "head@mangalmun.in",    password: "head123", officeCode: "KA-DK-MNG" },
  "Hubli":       { email: "head@hublimun.in",     password: "head123", officeCode: "KA-DWD-HBL" },
  "Dharwad":     { email: "head@dharwadmun.in",   password: "head123", officeCode: "KA-DWD-DWD" },
  "Belagavi":    { email: "head@belagavimun.in",  password: "head123", officeCode: "KA-BGM-BGM" },
  "Kalaburagi":  { email: "head@gulbargamun.in",  password: "head123", officeCode: "KA-GBG-GBG" },
  "Ballari":     { email: "head@ballarimun.in",   password: "head123", officeCode: "KA-BLR-BLR" },
  "Shivamogga":  { email: "head@shimogamun.in",   password: "head123", officeCode: "KA-SMG-SMG" },
  "Tumkur":      { email: "head@tumkurmun.in",    password: "head123", officeCode: "KA-TMK-TMK" },
  "Raichur":     { email: "head@raichurmun.in",   password: "head123", officeCode: "KA-RCH-RCH" },
  "Vijayapura":  { email: "head@vijaypuramun.in", password: "head123", officeCode: "KA-BJP-BJP" },
  "Davanagere":  { email: "head@davangmun.in",    password: "head123", officeCode: "KA-DVG-DVG" },
  "Udupi":       { email: "head@udupimun.in",     password: "head123", officeCode: "KA-UDP-UDP" },
  "Hassan":      { email: "head@hassanmun.in",    password: "head123", officeCode: "KA-HSN-HSN" },
  "Mandya":      { email: "head@mandyamun.in",    password: "head123", officeCode: "KA-MDY-MDY" },
  "Chikmagalur": { email: "head@chikmun.in",      password: "head123", officeCode: "KA-CKM-CKM" },
  "Chitradurga": { email: "head@chitramun.in",    password: "head123", officeCode: "KA-CTD-CTD" },
  "Kolar":       { email: "head@kolarmun.in",     password: "head123", officeCode: "KA-KLR-KLR" },
  "Bidar":       { email: "head@bidarmun.in",     password: "head123", officeCode: "KA-BDR-BDR" },
  "Gadag":       { email: "head@gadagmun.in",     password: "head123", officeCode: "KA-GDG-GDG" },
  "Hospet":      { email: "head@hospetmun.in",    password: "head123", officeCode: "KA-HSP-HSP" },
  "Bagalkot":    { email: "head@bagalkmun.in",    password: "head123", officeCode: "KA-BGK-BGK" },
};

// --- City Staff credentials (mirrors backend CITY_STAFF) ---
const CITY_STAFF = {
  "Bangalore":   [
    { role: "Water Officer",       email: "water@bbmpmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@bbmpmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@bbmpmun.in",     password: "staff123" },
  ],
  "Mysore":      [
    { role: "Water Officer",       email: "water@mysurmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@mysurmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@mysurmun.in",    password: "staff123" },
  ],
  "Hunsur":      [
    { role: "Water Officer",       email: "water@hunsurmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@hunsurmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@hunsurmun.in",   password: "staff123" },
  ],
  "Mangalore":   [
    { role: "Water Officer",       email: "water@mangalmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@mangalmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@mangalmun.in",   password: "staff123" },
  ],
  "Hubli":       [
    { role: "Water Officer",       email: "water@hublimun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hublimun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hublimun.in",    password: "staff123" },
  ],
  "Dharwad":     [
    { role: "Water Officer",       email: "water@dharwadmun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@dharwadmun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@dharwadmun.in",  password: "staff123" },
  ],
  "Belagavi":    [
    { role: "Water Officer",       email: "water@belagavimun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@belagavimun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@belagavimun.in",   password: "staff123" },
  ],
  "Kalaburagi":  [
    { role: "Water Officer",       email: "water@gulbargamun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@gulbargamun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@gulbargamun.in",  password: "staff123" },
  ],
  "Ballari":     [
    { role: "Water Officer",       email: "water@ballarimun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@ballarimun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@ballarimun.in",   password: "staff123" },
  ],
  "Shivamogga":  [
    { role: "Water Officer",       email: "water@shimogamun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@shimogamun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@shimogamun.in",   password: "staff123" },
  ],
  "Tumkur":      [
    { role: "Water Officer",       email: "water@tumkurmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@tumkurmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@tumkurmun.in",    password: "staff123" },
  ],
  "Raichur":     [
    { role: "Water Officer",       email: "water@raichurmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@raichurmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@raichurmun.in",   password: "staff123" },
  ],
  "Vijayapura":  [
    { role: "Water Officer",       email: "water@vijaypuramun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@vijaypuramun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@vijaypuramun.in",  password: "staff123" },
  ],
  "Davanagere":  [
    { role: "Water Officer",       email: "water@davangmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@davangmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@davangmun.in",    password: "staff123" },
  ],
  "Udupi":       [
    { role: "Water Officer",       email: "water@udupimun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@udupimun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@udupimun.in",     password: "staff123" },
  ],
  "Hassan":      [
    { role: "Water Officer",       email: "water@hassanmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hassanmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hassanmun.in",    password: "staff123" },
  ],
  "Mandya":      [
    { role: "Water Officer",       email: "water@mandyamun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@mandyamun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@mandyamun.in",    password: "staff123" },
  ],
  "Chikmagalur": [
    { role: "Water Officer",       email: "water@chikmun.in",     password: "staff123" },
    { role: "Roads Officer",       email: "roads@chikmun.in",     password: "staff123" },
    { role: "Electricity Officer", email: "elec@chikmun.in",      password: "staff123" },
  ],
  "Chitradurga": [
    { role: "Water Officer",       email: "water@chitramun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@chitramun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@chitramun.in",    password: "staff123" },
  ],
  "Kolar":       [
    { role: "Water Officer",       email: "water@kolarmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@kolarmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@kolarmun.in",     password: "staff123" },
  ],
  "Bidar":       [
    { role: "Water Officer",       email: "water@bidarmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@bidarmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@bidarmun.in",     password: "staff123" },
  ],
  "Gadag":       [
    { role: "Water Officer",       email: "water@gadagmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@gadagmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@gadagmun.in",     password: "staff123" },
  ],
  "Hospet":      [
    { role: "Water Officer",       email: "water@hospetmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hospetmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hospetmun.in",    password: "staff123" },
  ],
  "Bagalkot":    [
    { role: "Water Officer",       email: "water@bagalkmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@bagalkmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@bagalkmun.in",    password: "staff123" },
  ],
};

const CITY_LIST = Object.keys(CITY_HEADS);

const Login = () => {
  const [selectedCity, setSelectedCity] = useState('');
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
    if (!selectedCity) { setError('Please select your city.'); return; }
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post('/api/auth/staff-login', { email, password, city: selectedCity });
      login(data.token, data.staff);
      navigate(data.staff.role === 'head' ? '/head-dashboard' : '/officer-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  // Build the demo credentials rows dynamically based on selected city
  const getDemoCredentials = () => {
    const creds = [];

    if (selectedCity) {
      // Head credentials for the selected city
      if (CITY_HEADS[selectedCity]) {
        creds.push({
          role: 'Municipal Head',
          email: CITY_HEADS[selectedCity].email,
          password: CITY_HEADS[selectedCity].password
        });
      }

      // Officer credentials for the selected city
      if (CITY_STAFF[selectedCity]) {
        creds.push(...CITY_STAFF[selectedCity]);
      }
    }

    return creds;
  };

  const demoTitle = selectedCity
    ? `Demo Credentials — ${selectedCity}`
    : 'Demo Credentials';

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

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '6px',
    fontFamily: "'DM Sans', sans-serif"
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
          {/* City Dropdown */}
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>
              City
            </label>
            <select
              value={selectedCity}
              onChange={(e) => { setSelectedCity(e.target.value); setEmail(''); setPassword(''); setError(''); }}
              style={{
                ...inputStyle,
                color: selectedCity ? '#1A1A1A' : '#9CA3AF',
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239CA3AF' d='M6 8.825a.7.7 0 0 1-.5-.2L1.675 4.8a.7.7 0 0 1 .988-.988L6 7.15l3.337-3.338a.7.7 0 0 1 .988.988L6.5 8.625a.7.7 0 0 1-.5.2Z'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 16px center',
                paddingRight: '40px',
                cursor: 'pointer'
              }}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            >
              <option value="" disabled>Select your city</option>
              {CITY_LIST.map((city) => (
                <option key={city} value={city} style={{ color: '#1A1A1A' }}>{city}</option>
              ))}
            </select>
          </div>

          {/* Email */}
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>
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

          {/* Password */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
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
            {demoTitle}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {getDemoCredentials().map((cred, idx) => (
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
