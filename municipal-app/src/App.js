import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import HeadDashboard from './pages/HeadDashboard';
import OfficerDashboard from './pages/OfficerDashboard';
import ResetPassword from './pages/ResetPassword';

const ProtectedRoute = ({ children, allowedRole }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#9CA3AF' }}>Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/" />;

  // Force password reset before accessing any dashboard
  if (user?.mustResetPassword) {
    return <Navigate to="/reset-password" />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    return <Navigate to={user?.role === 'head' ? '/head-dashboard' : '/officer-dashboard'} />;
  }

  return children;
};

function AppContent() {
  const { isAuthenticated, user } = useAuth();

  // Don't show navbar on reset-password page
  const showNavbar = isAuthenticated && !(user?.mustResetPassword);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FAFAFA' }}>
      {showNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route
          path="/head-dashboard"
          element={
            <ProtectedRoute allowedRole="head">
              <HeadDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer-dashboard"
          element={
            <ProtectedRoute allowedRole="officer">
              <OfficerDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <AppContent />
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
