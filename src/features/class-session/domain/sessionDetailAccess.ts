import { hasPermission, Permission, type PermissionSource } from '@/features/authorization';
import type {
  ClassSessionCalendarCapabilities,
  ClassSessionCapabilities,
} from '../api/class-session.dto';
import type { SessionStatus } from '../constants/class-session.constants';

export function getSessionDetailAccess(
  permissions?: PermissionSource,
  capabilities?: Partial<ClassSessionCapabilities & ClassSessionCalendarCapabilities> | null,
  status?: SessionStatus,
) {
  const fallbackEvaluate =
    hasPermission(permissions, Permission.SESSION_ATTENDANCE_READ) &&
    hasPermission(permissions, Permission.SESSION_ATTENDANCE_UPDATE);
  const fallbackRequestLeave = hasPermission(permissions, Permission.LEAVE_REQUEST_CREATE);
  const fallbackEdit = hasPermission(permissions, Permission.CLASS_SESSION_UPDATE);
  const fallbackDelete = hasPermission(permissions, Permission.CLASS_SESSION_DELETE);

  const canCancel = capabilities?.canCancel ?? fallbackEdit;

  return {
    canEvaluate: capabilities?.canTakeAttendance ?? fallbackEvaluate,
    canRequestLeave: capabilities?.canRequestLeave ?? fallbackRequestLeave,
    canEdit: capabilities?.canEdit ?? fallbackEdit,
    canCancel: canCancel && status !== 'CANCELLED',
    canDelete: capabilities?.canDelete ?? fallbackDelete,
    canReopenAttendance: capabilities?.canReopenAttendance ?? hasPermission(permissions, Permission.SESSION_ATTENDANCE_UPDATE),
  };
}
