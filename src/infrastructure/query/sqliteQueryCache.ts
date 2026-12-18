import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import { initializeDatabase } from "@/infrastructure/database/database";
import { appMetadataRepository } from "@/infrastructure/database/repositories/appMetadataRepository";

export const DEFAULT_SQLITE_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type PersistedQueryEnvelope<T> = {
  v: 1;
  cachedAt: number;
  data: T;
};

export type CachedQuerySnapshot<T> = {
  data: T;
  cachedAt: number;
};

export type QueryCacheScope = {
  isAuthenticated: boolean;
  tenantId: string | null;
  userId: string | null;
  personId: string | null;
  permissionSignature: string;
  scopeKey: string | null;
};

/**
 * Produces a deterministic compact signature for a permission list
 * so cached entries remain isolated across role/permission changes.
 */
export function buildPermissionSignature(
  permissions?: readonly string[] | null,
): string {
  if (!permissions || permissions.length === 0) return "none";
  const sorted = [...permissions].sort().join(",");
  let hash = 2166136261;
  for (let i = 0; i < sorted.length; i += 1) {
    hash ^= sorted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Returns the active tenant, user, person context, and permission signature
 * used to isolate both TanStack Query keys and SQLite cache snapshots.
 */
export function useQueryCacheScope(): QueryCacheScope {
  const tenantId = useAuthStore((state) => state.activeTenant?.tenantId ?? null);
  const userId = useAuthStore((state) => state.user?.userId ?? null);
  const personId = useAuthStore((state) => state.activeContext?.personId ?? null);
  const permissions = useAuthStore((state) => state.user?.permissions);

  const permissionSignature = useMemo(
    () => buildPermissionSignature(permissions),
    [permissions],
  );

  const scopeKey = useMemo(() => {
    if (!tenantId || !userId) return null;
    return `t=${tenantId}:u=${userId}:p=${personId ?? "none"}:perm=${permissionSignature}`;
  }, [tenantId, userId, personId, permissionSignature]);

  return {
    isAuthenticated: Boolean(scopeKey),
    tenantId,
    userId,
    personId,
    permissionSignature,
    scopeKey,
  };
}

export function buildScopedCacheKey(
  scopeKey: string | null | undefined,
  resourceKey: string,
): string | null {
  if (!scopeKey) return null;
  return `qcache:v1:${scopeKey}:${resourceKey}`;
}

export async function readCachedQuerySnapshot<T>(
  cacheKey: string | null | undefined,
  maxAgeMs = DEFAULT_SQLITE_CACHE_MAX_AGE_MS,
): Promise<CachedQuerySnapshot<T> | null> {
  if (!cacheKey) return null;
  try {
    await initializeDatabase();
    const row = await appMetadataRepository.getByKey(cacheKey);
    if (!row?.value) return null;

    const parsed = JSON.parse(row.value) as Partial<PersistedQueryEnvelope<T>>;
    if (
      parsed?.v !== 1 ||
      typeof parsed.cachedAt !== "number" ||
      !("data" in parsed)
    ) {
      return null;
    }

    if (Date.now() - parsed.cachedAt > maxAgeMs) {
      return null;
    }

    return {
      data: parsed.data as T,
      cachedAt: parsed.cachedAt,
    };
  } catch {
    return null;
  }
}

export async function writeCachedQuerySnapshot<T>(
  cacheKey: string | null | undefined,
  data: T,
): Promise<void> {
  if (!cacheKey) return;
  try {
    await initializeDatabase();
    const payload: PersistedQueryEnvelope<T> = {
      v: 1,
      cachedAt: Date.now(),
      data,
    };
    await appMetadataRepository.upsert({
      key: cacheKey,
      value: JSON.stringify(payload),
      updatedAt: new Date(payload.cachedAt),
    });
  } catch {
    // Non-fatal: SQLite persistence failure must never break API or UI flow.
  }
}

/**
 * Hydrates TanStack Query from the existing SQLite `app_metadata` store
 * when no in-memory cache exists for `queryKey`, enabling instant cache-first
 * rendering followed by background revalidation (SWR).
 */
export function useSqliteQueryHydration<T>({
  queryKey,
  cacheKey,
  enabled = true,
  maxAgeMs = DEFAULT_SQLITE_CACHE_MAX_AGE_MS,
}: {
  queryKey: QueryKey;
  cacheKey?: string | null;
  enabled?: boolean;
  maxAgeMs?: number;
}): { isHydrating: boolean } {
  const queryClient = useQueryClient();
  const [settledCacheKey, setSettledCacheKey] = useState<string | null>(null);

  const shouldHydrate = Boolean(
    enabled && cacheKey && queryClient.getQueryData(queryKey) === undefined,
  );

  useEffect(() => {
    if (!shouldHydrate || !cacheKey) {
      return;
    }

    let cancelled = false;

    void readCachedQuerySnapshot<T>(cacheKey, maxAgeMs).then((snapshot) => {
      if (cancelled) return;
      if (
        snapshot !== null &&
        queryClient.getQueryData(queryKey) === undefined
      ) {
        queryClient.setQueryData(queryKey, snapshot.data, {
          updatedAt: snapshot.cachedAt,
        });
      }
      setSettledCacheKey(cacheKey);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, maxAgeMs, queryClient, shouldHydrate]);

  return {
    isHydrating: shouldHydrate && settledCacheKey !== cacheKey,
  };
}
