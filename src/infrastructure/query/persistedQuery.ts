import {
  useQuery,
  useQueryClient,
  type QueryFunctionContext,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { getCachePolicy, type CachePolicyName } from "./cachePolicy";
import { isDeviceOnline } from "./networkStatus";
import {
  readQueryCache,
  getCacheEpoch,
  writeQueryCache,
  type QueryCacheTarget,
} from "./queryCacheStore";
import type { QueryCacheScope } from "./sqliteQueryCache";

/**
 * Declares how a query is persisted. `scope` comes from `useQueryCacheScope()`;
 * `level` picks tenant-wide or per-person row scope. `disabled` skips persistence
 * (e.g. free-text search results).
 */
export type QueryPersistence = {
  policy: CachePolicyName;
  scope: QueryCacheScope;
  level?: "tenant" | "person";
  disabled?: boolean;
};

export function buildQueryCacheTarget(
  queryKey: QueryKey,
  persistence?: QueryPersistence,
): QueryCacheTarget | null {
  if (!persistence || persistence.disabled || persistence.policy === "NONE") return null;
  const { scope, level = "person", policy } = persistence;
  const scopeKey = level === "tenant" ? scope.tenantCacheScope : scope.personCacheScope;
  if (!scopeKey) return null;
  return {
    cacheKey: `qc1|${scopeKey}|${JSON.stringify(queryKey)}`,
    scopeKey,
    permSig: scope.permissionSignature,
    policy,
  };
}

export function useQueryCacheTarget(
  queryKey: QueryKey,
  persistence?: QueryPersistence,
): QueryCacheTarget | null {
  const policy = persistence?.policy;
  const disabled = persistence?.disabled;
  const level = persistence?.level;
  const scope = persistence?.scope;
  const keyJson = JSON.stringify(queryKey);
  return useMemo(
    () =>
      buildQueryCacheTarget(
        JSON.parse(keyJson) as QueryKey,
        scope && policy ? { policy, scope, level, disabled } : undefined,
      ),
    // scope strings drive identity; the scope object itself changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keyJson, policy, disabled, level, scope?.tenantCacheScope, scope?.personCacheScope, scope?.permissionSignature],
  );
}

/**
 * Fills the in-memory query from SQLite when memory is empty, so screens render
 * immediately and the normal staleTime logic revalidates in the background.
 */
export function useQueryCacheHydration<T>({
  queryKey,
  target,
  enabled = true,
}: {
  queryKey: QueryKey;
  target: QueryCacheTarget | null;
  enabled?: boolean;
}): { isHydrating: boolean } {
  const queryClient = useQueryClient();
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const cacheKey = target?.cacheKey ?? null;

  const shouldHydrate = Boolean(
    enabled && target && queryClient.getQueryData(queryKey) === undefined,
  );

  useEffect(() => {
    if (!shouldHydrate || !target) return;
    let cancelled = false;

    void readQueryCache<T>(target, isDeviceOnline()).then((snapshot) => {
      if (cancelled) return;
      if (snapshot && queryClient.getQueryData(queryKey) === undefined) {
        queryClient.setQueryData(queryKey, snapshot.data, {
          updatedAt: snapshot.cachedAt,
        });
      }
      setSettledKey(target.cacheKey);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, queryClient, shouldHydrate]);

  return { isHydrating: shouldHydrate && settledKey !== cacheKey };
}

export type CachedQueryOptions<TData> = Omit<
  UseQueryOptions<TData, Error, TData, QueryKey>,
  "queryFn"
> & {
  queryFn: (context: QueryFunctionContext<QueryKey>) => Promise<TData>;
  persistence?: QueryPersistence;
};

/** useQuery + policy defaults + SQLite hydration/write-through. */
export function useCachedQuery<TData>({
  persistence,
  queryFn,
  ...options
}: CachedQueryOptions<TData>) {
  const target = useQueryCacheTarget(options.queryKey, persistence);
  const policy = persistence ? getCachePolicy(persistence.policy) : null;
  const { isHydrating } = useQueryCacheHydration<TData>({
    queryKey: options.queryKey,
    target,
    enabled: options.enabled !== false,
  });

  const query = useQuery<TData, Error, TData, QueryKey>({
    ...options,
    staleTime: options.staleTime ?? policy?.staleTime,
    gcTime: options.gcTime ?? policy?.gcTime,
    queryFn: async (context) => {
      const epoch = getCacheEpoch();
      const data = await queryFn(context);
      if (target) void writeQueryCache(target, data, epoch);
      return data;
    },
  });

  return {
    ...query,
    hasData: Boolean(query.data),
    // A paused fetch (offline, nothing cached) is not "loading": show the empty/offline state.
    isInitialLoading:
      (query.isPending || isHydrating) && !query.data && query.fetchStatus !== "paused",
    isOfflineWithoutData: !query.data && !isHydrating && query.fetchStatus === "paused",
    isBackgroundFetching: Boolean(query.data && query.isFetching),
  };
}
