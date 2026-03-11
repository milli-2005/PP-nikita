import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from '../api/axios';
import { setTokens, clearTokens, getAccessToken, getRefreshToken } from '../api/axios';

const AuthContext = createContext(null);

const USER_STORAGE_KEY = 'user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(!!getAccessToken());

  const fetchUser = useCallback(async () => {
    if (!getAccessToken()) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await axios.get('/users/me/');
      setUser(data);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data));
    } catch {
      setUser(null);
      clearTokens();
      localStorage.removeItem(USER_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    const onLogout = () => {
      setUser(null);
      localStorage.removeItem(USER_STORAGE_KEY);
    };
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await axios.post('/auth/token/', { username, password });
    setTokens(data.access, data.refresh);
    const userRes = await axios.get('/users/me/');
    setUser(userRes.data);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userRes.data));
    return userRes.data;
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
  }, []);

  const value = { user, loading, login, logout, refreshUser: fetchUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
