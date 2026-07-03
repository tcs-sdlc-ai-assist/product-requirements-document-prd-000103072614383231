import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/ToastProvider';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Eligibility from './pages/Eligibility';
import Enrollment from './pages/Enrollment';
import Benefits from './pages/Benefits';
import Providers from './pages/Providers';
import Care from './pages/Care';
import Claims from './pages/Claims';
import Compliance from './pages/Compliance';

/**
 * App — root component for the C-SNP Lifecycle Management Platform.
 *
 * Provider nesting (outermost → innermost):
 *   ErrorBoundary → BrowserRouter → AuthProvider → ThemeProvider → ToastProvider
 *
 * AuthProvider depends on BrowserRouter (uses useNavigate), so it must be nested
 * inside the router. ThemeProvider and ToastProvider are router-independent but
 * placed inside AuthProvider so toasts/theme are available to all authenticated
 * views.
 */
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <Routes>
                {/* Public route — no Layout, no auth guard */}
                <Route path="/login" element={<Login />} />

                {/* Protected routes — wrapped in Layout + ProtectedRoute */}

                {/* All-roles routes */}
                <Route
                  path="/"
                  element={
                    <Layout>
                      <ProtectedRoute>
                        <Navigate to="/dashboard" replace />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <Layout>
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/eligibility"
                  element={
                    <Layout>
                      <ProtectedRoute>
                        <Eligibility />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/enrollment"
                  element={
                    <Layout>
                      <ProtectedRoute>
                        <Enrollment />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                {/* Role-restricted routes */}
                <Route
                  path="/benefits"
                  element={
                    <Layout>
                      <ProtectedRoute allowedRoles={['payer_ops', 'qa_readonly']}>
                        <Benefits />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/providers"
                  element={
                    <Layout>
                      <ProtectedRoute allowedRoles={['payer_ops', 'qa_readonly']}>
                        <Providers />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/care"
                  element={
                    <Layout>
                      <ProtectedRoute allowedRoles={['payer_ops', 'care_management', 'qa_readonly']}>
                        <Care />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/claims"
                  element={
                    <Layout>
                      <ProtectedRoute allowedRoles={['payer_ops', 'claims', 'qa_readonly']}>
                        <Claims />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                <Route
                  path="/compliance"
                  element={
                    <Layout>
                      <ProtectedRoute allowedRoles={['payer_ops', 'qa_readonly']}>
                        <Compliance />
                      </ProtectedRoute>
                    </Layout>
                  }
                />

                {/* Catch-all — redirect to dashboard */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
