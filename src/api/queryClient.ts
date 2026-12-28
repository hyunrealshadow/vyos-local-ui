import { QueryClient } from '@tanstack/react-query';
import { AuthExpiredError } from './errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => !(error instanceof AuthExpiredError) && failureCount < 1,
    },
  },
});
