'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  registerAction,
  loginAction,
  logoutAction,
  getCurrentUserAction,
} from '@/app/actions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await getCurrentUserAction();
      setUser(res?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const res = await getCurrentUserAction();
        if (active) {
          setUser(res?.user || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  async function signUp(email, password) {
    const formData = new FormData();
    formData.append('email', email);
    formData.append('password', password);
    const res = await registerAction(formData);
    if (res?.error) {
      throw new Error(res.error);
    }
    return res;
  }

  async function signIn(email, password) {
    const formData = new FormData();
    formData.append('email', email);
    formData.append('password', password);
    const res = await loginAction(formData);
    if (res?.error) {
      throw new Error(res.error);
    }
    setUser(res?.user || null);
    return res;
  }

  async function signOut() {
    await logoutAction();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
