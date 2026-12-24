import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from '@tanstack/react-router';
import { AuthExpiredError, vyosApi } from '@/api/client';
import type { DashboardData } from '@/api/types';
import { useAuth } from './AuthContext';

interface RouterDataContextValue {
  data: DashboardData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const RouterDataContext = createContext<RouterDataContextValue | null>(null);

export function RouterDataProvider({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await vyosApi.getDashboardData();
        setData(res);
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          logout();
          void navigate({ to: '/login', replace: true });
          return;
        }
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logout, navigate],
  );

  useEffect(() => {
    void load(false);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void load(true);
      }
    }, 15_000);
    return () => window.clearInterval(id);
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return (
    <RouterDataContext.Provider value={{ data, loading, refreshing, error, refresh }}>
      {children}
    </RouterDataContext.Provider>
  );
}

export function useRouterData(): RouterDataContextValue {
  const ctx = useContext(RouterDataContext);
  if (!ctx) throw new Error('useRouterData must be used within RouterDataProvider');
  return ctx;
}
