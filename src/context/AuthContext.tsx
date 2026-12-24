import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { vyosApi } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import type { AuthUser, LoginRequest } from '@/api/types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  getIsAuthenticated: () => boolean;
  login: (req: LoginRequest) => Promise<void>;
  logout: () => void;
}

const SESSION_KEY = 'vyos-ui-session';

const AuthContext = createContext<AuthContextValue | null>(null);

function getInitialUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token: string; user: AuthUser };
    if (parsed?.token && parsed?.user?.username) {
      vyosApi.setToken(parsed.token);
      return parsed.user;
    }
  } catch {
    window.sessionStorage.removeItem(SESSION_KEY);
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getInitialUser);
  const userRef = useRef<AuthUser | null>(user);

  const getIsAuthenticated = useCallback(() => Boolean(userRef.current), []);

  const login = useCallback(async (req: LoginRequest) => {
    const res = await vyosApi.login(req);
    vyosApi.setToken(res.token);
    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ token: res.token, user: res.user }),
    );
    userRef.current = res.user;
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    vyosApi.setToken(null);
    queryClient.clear();
    window.sessionStorage.removeItem(SESSION_KEY);
    userRef.current = null;
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), getIsAuthenticated, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
