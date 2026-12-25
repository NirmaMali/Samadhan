import React, { createContext, useContext, useState, useEffect } from 'react';
import { clearSession, isSessionKey, restoreSession, saveSession } from './session';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(restoreSession);

  useEffect(() => {
    const sync = event => {
      if (isSessionKey(event.key)) setSession(restoreSession());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const login = (token, user) => setSession(saveSession(token, user));
  const logout = () => {
    clearSession();
    setSession(null);
  };

  return (
    <AuthContext.Provider key={session?.user.id} value={{
      user: session?.user || null, token: session?.token || null, loading: false, login, logout,
      isAuthenticated: !!session
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
