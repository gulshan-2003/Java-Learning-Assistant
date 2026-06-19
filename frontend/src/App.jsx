import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import RoadmapViewer from './pages/RoadmapViewer';
import AITutor from './pages/AITutor';
import CodingPlayground from './pages/CodingPlayground';
import HibernatePractice from './pages/HibernatePractice';
import SecurityPractice from './pages/SecurityPractice';
import AdminDashboard from './pages/AdminDashboard';
import RestPlayground from './pages/RestPlayground';

// Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="w-10 h-10 border-t-2 border-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Route Guard for unauthenticated pages
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="w-10 h-10 border-t-2 border-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Authentication Mappings */}
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } />

          {/* Secure Playground Panel Routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/roadmap/:syllabusType" element={
            <ProtectedRoute>
              <RoadmapViewer />
            </ProtectedRoute>
          } />

          <Route path="/tutor" element={
            <ProtectedRoute>
              <AITutor />
            </ProtectedRoute>
          } />

          <Route path="/playground" element={
            <ProtectedRoute>
              <CodingPlayground />
            </ProtectedRoute>
          } />

          <Route path="/practice/hibernate" element={
            <ProtectedRoute>
              <HibernatePractice />
            </ProtectedRoute>
          } />

          <Route path="/practice/security" element={
            <ProtectedRoute>
              <SecurityPractice />
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          <Route path="/practice/rest" element={
            <ProtectedRoute>
              <RestPlayground />
            </ProtectedRoute>
          } />

          {/* Fallback mapping */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
