import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { AdminUser } from '../types';

interface AuthContextType {
  user: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  needsSetup: boolean;
  envLocked: boolean;
  authLoading: boolean;
  authError: string | null;
  setupAdminPassword: (password: string) => Promise<boolean>;
  loginWithPassword: (password: string) => Promise<boolean>;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  logout: () => Promise<void>;
  refreshAuthStatus: () => Promise<void>;
  clearAuthError: () => void;
  getAuthHeaders: () => Record<string, string>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isAuthenticated: false,
  isAdmin: false,
  needsSetup: false,
  envLocked: false,
  authLoading: true,
  authError: null,
  setupAdminPassword: async () => false,
  loginWithPassword: async () => false,
  changeAdminPassword: async () => ({ ok: false }),
  logout: async () => {},
  refreshAuthStatus: async () => {},
  clearAuthError: () => {},
  getAuthHeaders: () => ({}),
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Token stays strictly in React memory (never persisted in localStorage/sessionStorage)
  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [envLocked, setEnvLocked] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.removeItem('flowlines_user');
      localStorage.removeItem('flowlines_token');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/auth/status', { headers });
      if (res.ok) {
        const data = await res.json();
        setNeedsSetup(Boolean(data.needsSetup));
        setEnvLocked(Boolean(data.envLocked));
        if (data.authenticated && data.user && token) {
          setUser(data.user);
        } else if (!data.authenticated) {
          setUser(null);
          setToken(null);
        }
      }
    } catch {
      // Non-fatal check on startup
    } finally {
      setAuthLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshAuthStatus();
    // Run initial status probe once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setupAdminPassword = useCallback(async (password: string): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'تعذر حفظ كلمة المرور.');
        return false;
      }
      setToken(data.token);
      setUser(data.user);
      setNeedsSetup(false);
      setEnvLocked(Boolean(data.envLocked));
      return true;
    } catch (err: any) {
      setAuthError(err?.message || 'تعذر الاتصال بالخادم.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loginWithPassword = useCallback(async (password: string): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        if (data.needsSetup) setNeedsSetup(true);
        setAuthError(data.error || 'كلمة المرور غير صحيحة.');
        return false;
      }
      setToken(data.token);
      setUser(data.user);
      setNeedsSetup(false);
      setEnvLocked(Boolean(data.envLocked));
      return true;
    } catch (err: any) {
      setAuthError(err?.message || 'تعذر تسجيل الدخول.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const changeAdminPassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string; message?: string }> => {
      if (!token) {
        return { ok: false, error: 'الجلسة غير نشطة.' };
      }
      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'تعذر تحديث كلمة المرور.' };
        }
        setToken(data.token);
        return { ok: true, message: data.message || 'تم تحديث كلمة المرور بنجاح.' };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'تعذر الاتصال بالخادم.' };
      }
    },
    [token]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setUser(null);
    setToken(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isAdmin: user?.role === 'admin',
        needsSetup,
        envLocked,
        authLoading,
        authError,
        setupAdminPassword,
        loginWithPassword,
        changeAdminPassword,
        logout,
        refreshAuthStatus,
        clearAuthError,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
