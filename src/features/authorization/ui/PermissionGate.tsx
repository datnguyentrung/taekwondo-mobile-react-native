import type { PropsWithChildren, ReactNode } from 'react';

import { useAuthStore } from '@/features/authentication/store/auth.store';
import { canAll, canAny, hasPermission } from '../domain/access';
import type { PermissionValue } from '../domain/permissions';

type PermissionGateProps = PropsWithChildren<{
  permission?: PermissionValue;
  anyOf?: readonly PermissionValue[];
  allOf?: readonly PermissionValue[];
  fallback?: ReactNode;
}>;

export function PermissionGate({
  permission,
  anyOf,
  allOf,
  fallback = null,
  children,
}: PermissionGateProps) {
  const permissions = useAuthStore(
    (state) => state.permissionSet ?? state.user?.permissions,
  );
  const allowed =
    (permission === undefined || hasPermission(permissions, permission)) &&
    (anyOf === undefined || canAny(permissions, anyOf)) &&
    (allOf === undefined || canAll(permissions, allOf));
  return allowed ? children : fallback;
}
