import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { AuthExpiredError } from '@/api/errors';
import { dashboardQueryOptions } from '@/api/modules/dashboard';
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

  const query = useQuery(dashboardQueryOptions());

  useEffect(() => {
    if (query.error instanceof AuthExpiredError) {
      logout();
      void navigate({ to: '/login', replace: true });
    }
  }, [query.error, logout, navigate]);

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query]);

  const errorMessage =
    query.error && !(query.error instanceof AuthExpiredError)
      ? query.error instanceof Error
        ? query.error.message
        : 'Unknown error'
      : null;

  return (
    <RouterDataContext.Provider
      value={{
        data: query.data ?? null,
        loading: query.isPending,
        refreshing: query.isFetching && !query.isPending,
        error: errorMessage,
        refresh,
      }}
    >
      {children}
    </RouterDataContext.Provider>
  );
}

export function useRouterData(): RouterDataContextValue {
  const ctx = useContext(RouterDataContext);
  if (!ctx) throw new Error('useRouterData must be used within RouterDataProvider');
  return ctx;
}
