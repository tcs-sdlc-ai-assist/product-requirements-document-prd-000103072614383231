import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { login as apiLogin } from '../services/api';

const AuthContext = createContext(null);

/**
 * Decode a JWT payload without verification (base64url → JSON).
 * Returns null on any failure so the app degrades to logged-out.
 *
 * @param {string} token
 * @returns {object|null}
 */
function decodeJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * AuthProvider — manages authentication state for the C-SNP platform.
 *
 * On mount it checks localStorage for an existing token and restores the
 * user from the JWT payload. login() calls the backend, stores the token,
 * and sets user state. logout() clears everything and navigates to /login.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  /* ---- Restore session on mount ---- */
  useEffect(() => {
    const stored = localStorage.getItem('csnpToken');
    if (stored) {
      const payload = decodeJwtPayload(stored);
      if (payload) {
        setToken(stored);
        setUser({
          id: payload.sub ?? payload.id,
          email: payload.email,
          name: payload.name,
          role: payload.role,
        });
      } else {
        localStorage.removeItem('csnpToken');
      }
    }
    setLoading(false);
  }, []);

  /* ---- Login ---- */
  const login = useCallback(
    async (email, password) => {
      const response = await apiLogin(email, password);
      const { token: newToken, user: newUser } = response.data;
      localStorage.setItem('csnpToken', newToken);
      setToken(newToken);
      setUser(newUser);
      return response.data;
    },
    [],
  );

  /* ---- Logout ---- */
  const logout = useCallback(() => {
    localStorage.removeItem('csnpToken');
    setToken(null);
    setUser(null);
    navigate('/login');
  }, [navigate]);

  /* ---- Derived helpers ---- */
  const isAuthenticated = !!token;

  const hasRole = useCallback(
    (role) => {
      if (!user) return false;
      return user.role === role;
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, token, loading, login, logout, isAuthenticated, hasRole }),
    [user, token, loading, login, logout, isAuthenticated, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * useAuth — access the auth context from any component.
 *
 * @returns {{ user: object|null, token: string|null, loading: boolean,
 *             login: (email: string, password: string) => Promise,
 *             logout: () => void, isAuthenticated: boolean,
 *             hasRole: (role: string) => boolean }}
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
