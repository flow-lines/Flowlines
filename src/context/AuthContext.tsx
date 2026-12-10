import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { AdminUser } from '../types';
import { ensureAdminRegistration } from '../services/firestoreSync';
import { BOOTSTRAP_ADMIN_EMAIL } from '../utils/serverSecurity';

interface AuthContextType {
  user: AdminUser | null;
  token: string | null;
  firebaseEmail: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  firebaseEmail: null,
  isAuthenticated: false,
  isAdmin: false,
  isStaff: false,
  authLoading: true,
  authError: null,
  signInWithGoogle: async () => false,
  logout: async () => {},
  getAuthHeaders: () => ({}),
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [firebaseEmail, setFirebaseEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Clear legacy demo keys if any existed in localStorage
  useEffect(() => {
    try {
      localStorage.removeItem('flowlines_user');
      localStorage.removeItem('flowlines_token');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setToken(null);
        setFirebaseEmail(null);
        setAuthError(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      setFirebaseEmail(fbUser.email || null);

      try {
        const idToken = await fbUser.getIdToken();
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        });

        if (res.ok) {
          const data = await res.json();
          const verifiedUser: AdminUser = {
            id: data.user.id || fbUser.uid,
            email: data.user.email || fbUser.email || '',
            fullName: data.user.fullName || fbUser.displayName || fbUser.email || '',
            role: data.user.role === 'admin' ? 'admin' : 'staff',
          };
          setUser(verifiedUser);
          setToken(idToken);
          setAuthError(null);

          if ((verifiedUser.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
            ensureAdminRegistration(fbUser.uid, verifiedUser.email, verifiedUser.fullName);
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          setUser(null);
          setToken(null);
          setAuthError(
            errData.error ||
              'الحساب غير مصرح له بالدخول إلى لوحة التحكم. يرجى تسجيل الدخول بحساب الموظف المعتمد.'
          );
        }
      } catch (err: any) {
        setUser(null);
        setToken(null);
        setAuthError(err?.message || 'تعذر التحقق من الجلسة مع الخادم.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setUser(null);
        setToken(null);
        setFirebaseEmail(cred.user.email || null);
        setAuthError(
          errData.error ||
            'هذا البريد الإلكتروني غير مدرج في قائمة الطاقم المصرح له بالدخول.'
        );
        return false;
      }

      const data = await res.json();
      setUser({
        id: data.user.id || cred.user.uid,
        email: data.user.email || cred.user.email || '',
        fullName: data.user.fullName || cred.user.displayName || '',
        role: data.user.role === 'admin' ? 'admin' : 'staff',
      });
      setToken(idToken);
      setFirebaseEmail(cred.user.email || null);
      setAuthError(null);
      return true;
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('قام المتصفح بحظر نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.');
      } else {
        setAuthError(err?.message || 'فشل تسجيل الدخول عبر Google.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setToken(null);
    setFirebaseEmail(null);
    setAuthError(null);
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        firebaseEmail,
        isAuthenticated: !!user && !!token,
        isAdmin: user?.role === 'admin',
        isStaff: user?.role === 'staff',
        authLoading,
        authError,
        signInWithGoogle,
        logout,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
