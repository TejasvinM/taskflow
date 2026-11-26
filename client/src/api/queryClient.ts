import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isUnauthorized } from './client';
import { queryKeys } from './queryKeys';

function handleUnauthorized(err: unknown) {
  // Session expired or cookie cleared: drop the cached user so protected routes redirect to login.
  if (isUnauthorized(err)) queryClient.setQueryData(queryKeys.me, null);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (count, err) => !isUnauthorized(err) && count < 2,
    },
    mutations: { retry: false },
  },
});
