import {
  useAuthStore,
  type AuthzStatus,
} from '@/features/authentication/store/auth.store';
import type { PermissionValue } from '../domain/permissions';
import {
  canAll,
  canAny,
  hasPermission,
  type PermissionSource,
} from '../domain/access';

function usePermissionSource(): PermissionSource {
  return useAuthStore(
    (state) => state.permissionSet ?? state.user?.permissions,
  );
}

export function usePermissions(): readonly PermissionValue[] | undefined {
  return useAuthStore((state) => state.user?.permissions);
}

export function usePermissionSet(): ReadonlySet<PermissionValue> {
  return useAuthStore((state) => state.permissionSet);
}

export function useCan(permission: PermissionValue): boolean {
  const permissions = usePermissionSource();
  return hasPermission(permissions, permission);
}

export function useCanAny(
  requiredPermissions: readonly PermissionValue[],
): boolean {
  const permissions = usePermissionSource();
  return canAny(permissions, requiredPermissions);
}

export function useCanAll(
  requiredPermissions: readonly PermissionValue[],
): boolean {
  const permissions = usePermissionSource();
  return canAll(permissions, requiredPermissions);
}

export function useAuthzStatus(): AuthzStatus {
  return useAuthStore((state) => state.authzStatus ?? 'unknown');
}

export function useIsPlatformOwner(): boolean {
  return useAuthStore((state) => state.platformOwner ?? false);
}
