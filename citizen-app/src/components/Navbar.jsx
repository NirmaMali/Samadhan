import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import { promptInstall } from '../serviceWorkerRegistration';

const Navbar = () => {
  const { isAuthenticated, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [installable, setInstallable] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleInstallClick = () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      installPromptEvent.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('PWA installation accepted');
        } else {
          console.log('PWA installation dismissed');
        }
        setInstallPromptEvent(null);
      });
    }
  };

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPromptEvent(event);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    const available = () => setInstallable(true);
    window.addEventListener('samadhan-installable', available);
    return () => window.removeEventListener('samadhan-installable', available);
  }, []);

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
        <NavLink to="/" label={t('navbar.home')} />
        <NavLink to="/stats" label={t('navbar.statistics')} />
        {isAuthenticated ? (
          <>
            <NavLink to="/dashboard" label={t('navbar.dashboard')} />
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
              {t('navbar.logout')}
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
            {t('navbar.login')}
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: connected ? '#4CAF50' : '#F44336',
            transition: 'background-color 0.3s'
          }} />
          <span style={{
            marginLeft: '8px',
            fontSize: '13px',
            fontWeight: 500,
            fontFamily: "'DM Sans', sans-serif",
            color: '#6B7280'
          }}>
            {connected ? t('navbar.connected') : t('navbar.disconnected')}
          </span>
          <span style={{ fontSize: '12px', color: connected ? '#059669' : '#9CA3AF', fontWeight: 700, fontFamily: "'DM Sans', sans-serif" }}>● {t('navbar.live')}</span>
        </div>

        <LanguageSwitcher />
      </div>

      {installPromptEvent && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#FFFFFF',
          borderRadius: '10px',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
          padding: '16px',
          zIndex: 200
        }}>
          <p style={{
            margin: 0,
            fontSize: '14px',
            fontWeight: 500,
            fontFamily: "'DM Sans', sans-serif",
            color: '#333'
          }}>
            {t('navbar.installPwa')}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              onClick={handleInstallClick}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#FF6B1A',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'background-color 0.2s ease'
              }}
            >
              {t('navbar.install')}
            </button>
            <button
              onClick={() => setInstallPromptEvent(null)}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#6B7280',
                fontSize: '14px',
                fontWeight: 500,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { e.target.style.borderColor = '#DC2626'; e.target.style.color = '#DC2626'; }}
              onMouseLeave={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.color = '#6B7280'; }}
            >
              {t('navbar.dismiss')}
            </button>
          </div>
        </div>
      )}

      {installable && <button type="button" onClick={async () => { if (await promptInstall()) setInstallable(false); }} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #FF6B1A', background: '#FFF7ED', color: '#FF6B1A', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>{t('nav.install')}</button>}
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
