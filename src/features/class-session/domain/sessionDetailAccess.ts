import { Permission, type PermissionValue } from '@/features/authorization';

export function getSessionDetailAccess(permissions?: readonly PermissionValue[]) {
  return {
    canEvaluate: Boolean(permissions?.includes(Permission.SESSION_ATTENDANCE_READ) && permissions.includes(Permission.SESSION_ATTENDANCE_UPDATE)),
    canRequestLeave: Boolean(permissions?.includes(Permission.LEAVE_REQUEST_CREATE)),
  };
}
