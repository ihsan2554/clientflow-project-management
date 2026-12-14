import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { TOKEN_KEY, setUnauthorizedHandler } from '../services/api';
import { authApi } from '../services';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  const logout = useCallback(
    (opts = {}) => {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      if (opts.redirect !== false) navigate('/login');
      if (opts.expired) toast.info('Your session expired. Please sign in again.');
    },
    [navigate, toast]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (localStorage.getItem(TOKEN_KEY)) logout({ expired: true });
    });
  }, [logout]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const { user: u, token } = await authApi.login(credentials);
    localStorage.setItem(TOKEN_KEY, token);
    api.defaults.headers.Authorization = `Bearer ${token}`;
    setUser(u);
    return u;
  };

  const register = async (payload) => {
    const { user: u, token } = await authApi.register(payload);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  };

  const refresh = async () => {
    const u = await authApi.me();
    setUser(u);
    return u;
  };

  const hasRole = (...roles) => (user ? roles.includes(user.role) : false);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refresh, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
