import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiStatus, setAiStatus] = useState({
    geminiConfigured: false,
    provider: 'rule-based',
    modeLabel: 'Rule-Based Fallback',
    model: 'civicsense-rules-v2',
  });

  const refreshSession = useCallback(async () => {
    try {
      const status = await api.aiStatus().catch(() => null);
      if (status) setAiStatus(status);
      const res = await api.me();
      setUser(res.user);
    } catch {
      setUser(null);
      if (getStoredToken()) setStoredToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    if (res.token) setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await api.register(payload);
    if (res.token) setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        aiStatus,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        isCitizen: user?.role === 'citizen',
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
