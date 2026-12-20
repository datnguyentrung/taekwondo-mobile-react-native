import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { deleteQueryCacheByQueryKey } from "./queryCacheStore";

/**
 * Entity-level invalidation for memory AND the persistent cache. Persisted rows are
 * removed first so a refetch can never be overwritten by a stale snapshot, and an
 * offline restart cannot resurrect pre-mutation data.
 */
export async function invalidateEntity(
  queryClient: QueryClient,
  queryKey: QueryKey,
): Promise<void> {
  await deleteQueryCacheByQueryKey(queryKey);
  await queryClient.invalidateQueries({ queryKey });
}

/** Drops an entity from memory and SQLite without refetching (e.g. revoked content). */
export async function removeEntity(
  queryClient: QueryClient,
  queryKey: QueryKey,
): Promise<void> {
  await deleteQueryCacheByQueryKey(queryKey);
  queryClient.removeQueries({ queryKey });
}
