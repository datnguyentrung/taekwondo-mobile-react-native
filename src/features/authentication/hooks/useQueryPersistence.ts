import type { CachePolicyName } from "@/infrastructure/query/cachePolicy";
import type { QueryPersistence } from "@/infrastructure/query/persistedQuery";

import { useQueryCacheScope } from "./useQueryCacheScope";

/**
 * Builds the `persistence` option for `useCachedQuery` / `useInfinitePageQuery`
 * from the active session scope. `tenant` data is shared by every person of the
 * same user; `person` data is isolated per active person.
 */
export function useQueryPersistence(
  policy: CachePolicyName,
  level: "tenant" | "person" = "person",
  disabled = false,
): QueryPersistence {
  const scope = useQueryCacheScope();
  return { policy, scope, level, disabled };
}
