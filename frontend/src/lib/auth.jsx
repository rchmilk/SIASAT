import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, getStoredUser, getToken, setSession } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [ready, setReady] = useState(false);

  const signOutLocal = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  useEffect(() => {
    const handler = () => signOutLocal();
    window.addEventListener('siasat:unauthorized', handler);
    return () => window.removeEventListener('siasat:unauthorized', handler);
  }, [signOutLocal]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const res = await api.get('/me');
        if (active) {
          setUser(res.data);
          setSession(null, res.data);
        }
      } catch {
        if (active) signOutLocal();
      } finally {
        if (active) setReady(true);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [signOutLocal]);

  const login = useCallback(async (email, password) => {
    const res = await api.post('/login', { login: email, password });
    setSession(res.data.token, res.data.user);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/logout');
    } catch {
      // Sesi lokal tetap dibersihkan meskipun token sudah tidak berlaku.
    }
    signOutLocal();
  }, [signOutLocal]);

  const refreshUser = useCallback(async () => {
    const res = await api.get('/me');
    setUser(res.data);
    setSession(null, res.data);
    return res.data;
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout, refreshUser }),
    [user, ready, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
