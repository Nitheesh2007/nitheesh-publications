import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginAdminApi,
  loginReaderApi,
  logoutApi,
  registerReaderApi,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data?.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const registerReader = async (payload) => {
    return registerReaderApi(payload);
  };

  const loginReader = async (payload) => {
    const data = await loginReaderApi(payload);
    setUser(data.user);
    return data;
  };

  const loginAdmin = async (payload) => {
    const data = await loginAdminApi(payload);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    const currentRole = user?.role || 'reader';
    try {
      await logoutApi(currentRole);
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isReader: user?.role === 'reader',
    isAdmin: user?.role === 'admin',
    refreshAuth,
    registerReader,
    loginReader,
    loginAdmin,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
