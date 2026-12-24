import { QueryClient } from '@tanstack/react-query';
import { AuthExpiredError } from './client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => !(error instanceof AuthExpiredError) && failureCount < 1,
    },
  },
});
