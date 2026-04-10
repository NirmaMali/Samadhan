import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backgroundColor: '#FFFFFF',
      borderBottom: '1px solid #F0F0F0',
      padding: '0 24px',
      height: '64px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      backdropFilter: 'blur(10px)'
    }}>
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          backgroundColor: '#FF6B1A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFF',
          fontFamily: "'Rajdhani', sans-serif",
          fontWeight: 700,
          fontSize: '18px'
        }}>
          S
        </div>
        <span style={{
          fontFamily: "'Rajdhani', sans-serif",
          fontWeight: 700,
          fontSize: '22px',
          color: '#1A1A1A',
          letterSpacing: '-0.5px'
        }}>
          Samadhan
        </span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <NavLink to="/" label="Home" />
        <NavLink to="/stats" label="Statistics" />
        {isAuthenticated ? (
          <>
            <NavLink to="/dashboard" label="Dashboard" />
            <button
              onClick={handleLogout}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                border: '1.5px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#6B7280',
                fontSize: '13px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = '#DC2626'; e.target.style.color = '#DC2626'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.color = '#6B7280'; }}
            >
              Logout
            </button>
          </>
        ) : (
          <Link
            to="/login"
            style={{
              padding: '8px 20px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#FF6B1A',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: "'DM Sans', sans-serif",
              textDecoration: 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Login
          </Link>
        )}
      </div>
    </nav>
  );
};

const NavLink = ({ to, label }) => (
  <Link
    to={to}
    style={{
      padding: '8px 16px',
      borderRadius: '8px',
      color: '#6B7280',
      fontSize: '13px',
      fontWeight: 500,
      fontFamily: "'DM Sans', sans-serif",
      textDecoration: 'none',
      transition: 'all 0.15s ease'
    }}
    onMouseEnter={(e) => { e.target.style.color = '#FF6B1A'; e.target.style.backgroundColor = '#FFF7ED'; }}
    onMouseLeave={(e) => { e.target.style.color = '#6B7280'; e.target.style.backgroundColor = 'transparent'; }}
  >
    {label}
  </Link>
);

export default Navbar;
