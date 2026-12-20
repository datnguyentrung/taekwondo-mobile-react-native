/** Scope types and helpers shared by the persistent query cache. Storage lives in queryCacheStore.ts. */

export type QueryCacheScope = {
  isAuthenticated: boolean;
  tenantId: string | null;
  userId: string | null;
  personId: string | null;
  permissionSignature: string;
  /** Full in-memory identity (tenant, user, person, permissions). Used inside query keys. */
  scopeKey: string | null;
  /** Row scope for tenant-level data: `t=<tenant>:u=<user>`. */
  tenantCacheScope: string | null;
  /** Row scope for person-level data: `t=<tenant>:u=<user>:p=<person>`. */
  personCacheScope: string | null;
};

/**
 * Produces a deterministic compact signature for a permission list
 * so cached entries are discarded when role/permissions change.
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

export function buildTenantCacheScope(
  tenantId: string | null,
  userId: string | null,
): string | null {
  return tenantId && userId ? `t=${tenantId}:u=${userId}` : null;
}

export function buildPersonCacheScope(
  tenantId: string | null,
  userId: string | null,
  personId: string | null,
): string | null {
  const tenantScope = buildTenantCacheScope(tenantId, userId);
  return tenantScope ? `${tenantScope}:p=${personId ?? "none"}` : null;
}
