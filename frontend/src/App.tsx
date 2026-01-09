import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import MainLayout from './components/layouts/MainLayout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import StockDetail from './pages/StockDetail';
import Screener from './pages/Screener';
import Portfolio from './pages/Portfolio';
import Watchlist from './pages/Watchlist';
import Backtest from './pages/Backtest';
import Journal from './pages/Journal';
import Community from './pages/Community';
import PostDetail from './components/community/PostDetail';
import News from './pages/News';
import Dividends from './pages/Dividends';
import TaxReports from './pages/TaxReports';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 border-t-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirects to dashboard if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 border-t-gray-900"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <MainLayout>
            <Dashboard />
          </MainLayout>
        }
      />
      <Route
        path="/stock/:code"
        element={
          <MainLayout>
            <StockDetail />
          </MainLayout>
        }
      />
      <Route
        path="/screener"
        element={
          <MainLayout>
            <Screener />
          </MainLayout>
        }
      />
      <Route
        path="/portfolio"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Portfolio />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/watchlist"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Watchlist />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/backtest"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Backtest />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/journal"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Journal />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/community"
        element={
          <MainLayout>
            <Community />
          </MainLayout>
        }
      />
      <Route
        path="/community/posts/:id"
        element={
          <MainLayout>
            <PostDetail />
          </MainLayout>
        }
      />
      <Route
        path="/news"
        element={
          <MainLayout>
            <News />
          </MainLayout>
        }
      />
      <Route
        path="/dividends"
        element={
          <MainLayout>
            <Dividends />
          </MainLayout>
        }
      />
      <Route
        path="/tax"
        element={
          <ProtectedRoute>
            <MainLayout>
              <TaxReports />
            </MainLayout>
          </ProtectedRoute>
        }
      />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;