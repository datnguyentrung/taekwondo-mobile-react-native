import { useMemo } from "react";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import {
  buildPermissionSignature,
  buildPersonCacheScope,
  buildTenantCacheScope,
  type QueryCacheScope,
} from "@/infrastructure/query/sqliteQueryCache";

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

  const tenantCacheScope = buildTenantCacheScope(tenantId, userId);
  const personCacheScope = buildPersonCacheScope(tenantId, userId, personId);

  return {
    isAuthenticated: Boolean(scopeKey),
    tenantId,
    userId,
    personId,
    permissionSignature,
    scopeKey,
    tenantCacheScope,
    personCacheScope,
  };
}
