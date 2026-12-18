import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  buildScopedCacheKey,
  useSqliteQueryHydration,
  writeCachedQuerySnapshot,
} from "@/infrastructure/query/sqliteQueryCache";
import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import type { CoursePurchaseHistoryGroupResponse } from "../api/course-purchase.dto";
import { coursePurchaseApi } from "../api/coursePurchaseApi";

export const coursePurchaseKeys = {
  all: ["course-purchases"] as const,
  historyByPerson: (personId: string, scopeKey?: string | null) =>
    [
      ...coursePurchaseKeys.all,
      "history",
      "person",
      personId,
      scopeKey ?? "anon",
    ] as const,
};

/**
 * Fetches course purchase history grouped by course for a specific person,
 * with SQLite cache-first hydration and background revalidation.
 */
export function usePersonCoursePurchaseHistory(
  personId?: string | null,
  enabled = true,
) {
  const { scopeKey } = useQueryCacheScope();
  const isEnabled = Boolean(personId) && enabled;

  const queryKey = useMemo(
    () => coursePurchaseKeys.historyByPerson(personId ?? "", scopeKey),
    [personId, scopeKey],
  );

  const sqliteCacheKey = useMemo(
    () =>
      personId
        ? buildScopedCacheKey(scopeKey, `course-purchases:person:${personId}`)
        : null,
    [personId, scopeKey],
  );

  const { isHydrating } = useSqliteQueryHydration<
    CoursePurchaseHistoryGroupResponse[]
  >({
    queryKey,
    cacheKey: sqliteCacheKey,
    enabled: isEnabled,
  });

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await coursePurchaseApi.historyByPerson(
        personId as string,
      );
      if (sqliteCacheKey) {
        void writeCachedQuerySnapshot(sqliteCacheKey, response);
      }
      return response;
    },
    enabled: isEnabled,
  });

  return {
    ...query,
    hasData: Boolean(query.data),
    isInitialLoading: (query.isPending || isHydrating) && !query.data,
    isBackgroundFetching: Boolean(query.data && query.isFetching),
  };
}
