import { Navigate, Outlet, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useAuth } from '../context/AuthContext';
import { ShieldOff } from 'lucide-react';

/**
 * ProtectedRoute — guards routes behind authentication and optional role checks.
 *
 * Usage:
 *   <Route element={<ProtectedRoute />}>            — any authenticated user
 *   <Route element={<ProtectedRoute allowedRoles={['admin']} />}> — admin only
 *   <ProtectedRoute>{children}</ProtectedRoute>     — wrapping children directly
 *
 * @param {{ allowedRoles?: string[], children?: React.ReactNode }} props
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  /* ---- Wait for the auth provider to finish restoring the session ---- */
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  /* ---- Not authenticated → redirect to login (preserve intended URL) ---- */
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  /* ---- Role check (when allowedRoles is provided) ---- */
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user?.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-error-50 dark:bg-error-900/30">
            <ShieldOff
              className="h-8 w-8 text-error-500"
              aria-hidden="true"
            />
          </div>
          <h2 className="text-2xl font-semibold text-foreground">
            403 — Forbidden
          </h2>
          <p className="max-w-md text-foreground-muted">
            You do not have permission to access this page. Please contact your
            administrator if you believe this is an error.
          </p>
        </div>
      );
    }
  }

  /* ---- Authorized → render children or nested routes ---- */
  return children ?? <Outlet />;
}

ProtectedRoute.propTypes = {
  /** Optional list of role strings that are allowed to access this route. */
  allowedRoles: PropTypes.arrayOf(PropTypes.string),
  /** Child elements to render when authorized (alternative to Outlet). */
  children: PropTypes.node,
};
