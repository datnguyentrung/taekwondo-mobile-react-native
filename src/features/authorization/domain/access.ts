import type { PermissionValue } from './permissions';

export type PermissionSource =
  | readonly PermissionValue[]
  | ReadonlySet<PermissionValue>
  | undefined;

export function hasPermission(
  permissions: PermissionSource,
  permission: PermissionValue,
): boolean {
  if (!permissions) return false;
  return Array.isArray(permissions)
    ? permissions.includes(permission)
    : (permissions as ReadonlySet<PermissionValue>).has(permission);
}

export function canAny(
  permissions: PermissionSource,
  requiredPermissions: readonly PermissionValue[],
): boolean {
  return requiredPermissions.some((permission) =>
    hasPermission(permissions, permission),
  );
}

export function canAll(
  permissions: PermissionSource,
  requiredPermissions: readonly PermissionValue[],
): boolean {
  return requiredPermissions.every((permission) =>
    hasPermission(permissions, permission),
  );
}
