import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@shared/api/httpClient';

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;

  if (error instanceof ApiError) {
    // Do not retry deterministic client errors or intentional DevPanel forced 500s.
    if (error.status >= 400 && error.status < 500) return false;
    if (error.code === 'FORCED_SERVER_ERROR') return false;
    if (error.code === 'INVALID_RESPONSE') return false;
  }

  return true;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
