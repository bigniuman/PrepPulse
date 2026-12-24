import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { RoleCategory, UserProfile } from '../types/api';
import { fetchMeApi, loginApi, registerApi } from '../services/authApi';
import { clearToken, getToken, saveToken } from '../services/tokenStorage';
import { setUnauthorizedHandler } from '../services/apiClient';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    targetRole: RoleCategory;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(async () => {
    await clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      try {
        const token = await getToken();
        if (token) {
          const profile = await fetchMeApi();
          if (mounted) setUser(profile);
        }
      } catch {
        await clearToken();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await loginApi(email, password);
    await saveToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      targetRole: RoleCategory;
    }) => {
      const res = await registerApi(payload);
      await saveToken(res.token);
      setUser(res.user);
    },
    []
  );

  return (
    <AuthContext.Provider value={{ user, loading, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
