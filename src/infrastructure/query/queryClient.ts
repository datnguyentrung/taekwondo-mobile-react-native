import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      // Never queue writes while offline: the HTTP client rejects them immediately
      // so they cannot fire unexpectedly after reconnect.
      networkMode: 'always',
      retry: false,
    },
  },
});
