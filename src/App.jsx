import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import PublicDashboard from './pages/PublicDashboard.jsx';
import CitizenDashboard from './pages/CitizenDashboard.jsx';
import CitizenSubmitPage from './pages/CitizenSubmitPage.jsx';
import CitizenComplaintsPage from './pages/CitizenComplaintsPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminComplaintsPage from './pages/AdminComplaintsPage.jsx';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage.jsx';
import Logo from './components/ui/Logo.jsx';

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4">
      <Logo size="lg" />
      <div className="w-40 h-1 rounded-full bg-navy-800 overflow-hidden">
        <div className="w-1/2 h-full bg-teal-400 animate-pulse rounded-full" />
      </div>
    </div>
  );
}

function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requireAdmin && !isAdmin) return <Navigate to="/citizen" replace />;
  return children;
}

function NotFound() {
  return (
    <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-6 text-center gap-4">
      <p className="font-mono text-6xl font-extrabold text-teal-400/70">404</p>
      <h1 className="text-2xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-slate-400 max-w-md">
        The CivicSense AI view you requested does not exist or has been moved.
      </p>
      <Link to="/" className="cs-btn-primary text-xs">
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/public-dashboard" element={<PublicDashboard />} />

            {/* Citizen Portal */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute>
                  <CitizenDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/submit"
              element={
                <ProtectedRoute>
                  <CitizenSubmitPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/complaints"
              element={
                <ProtectedRoute>
                  <CitizenComplaintsPage />
                </ProtectedRoute>
              }
            />

            {/* Administrator Console */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
