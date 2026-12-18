import type { PropsWithChildren, ReactNode } from 'react';

import { useCanAny } from '@/features/authorization';
import type { PermissionValue } from '@/features/authorization';

import { ForbiddenScreen } from './ForbiddenScreen';

type RequireAnyPermissionProps = PropsWithChildren<{
  permissions: readonly PermissionValue[];
  fallback?: ReactNode;
}>;

/** Route guard that passes when the user holds at least one of `permissions`. */
export function RequireAnyPermission({
  permissions,
  fallback,
  children,
}: RequireAnyPermissionProps) {
  const allowed = useCanAny(permissions);

  if (allowed) return children;
  return fallback ?? <ForbiddenScreen />;
}
