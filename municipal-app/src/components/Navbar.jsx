import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const { connected } = useSocket();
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
      justifyContent: 'space-between'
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
        <div>
          <span style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontWeight: 700,
            fontSize: '20px',
            color: '#1A1A1A',
            letterSpacing: '-0.5px',
            display: 'block',
            lineHeight: 1.1
          }}>
            Samadhan
          </span>
          <span style={{
            fontSize: '10px',
            color: '#9CA3AF',
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 600,
            letterSpacing: '1px',
            textTransform: 'uppercase'
          }}>
            Municipality Portal
          </span>
        </div>
      </Link>

      {isAuthenticated && user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#1A1A1A',
              fontFamily: "'DM Sans', sans-serif"
            }}>
              {user.name}
            </div>
            <div style={{
              fontSize: '11px',
              color: '#9CA3AF',
              fontFamily: "'DM Sans', sans-serif"
            }}>
              {user.role === 'head' ? 'Municipal Head' : 'Officer'} • {user.officeCode}
            </div>
          </div>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: '#FFF7ED',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FF6B1A',
            fontWeight: 700,
            fontSize: '14px',
            fontFamily: "'DM Sans', sans-serif"
          }}>
            {user.name?.charAt(0)?.toUpperCase()}
          </div>
          <span style={{ fontSize: '12px', color: connected ? '#059669' : '#9CA3AF', fontWeight: 700, fontFamily: "'DM Sans', sans-serif" }}>● {connected ? 'Live' : 'Connecting'}</span>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 16px',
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
        </div>
      )}
    </nav>
  );
};

export default Navbar;
