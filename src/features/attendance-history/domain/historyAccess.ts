import type { PermissionValue } from '@/features/authorization';
import { hasPermission, Permission } from '@/features/authorization';

export type AttendanceHistoryMode = 'student' | 'coach' | 'trial';

export type AttendanceHistoryNavigationDecision =
  | { type: 'route'; mode: AttendanceHistoryMode }
  | { type: 'picker' }
  | { type: 'forbidden' };

export function getAvailableAttendanceHistoryModes(
  permissions: readonly PermissionValue[] | undefined,
): AttendanceHistoryMode[] {
  const availableModes: AttendanceHistoryMode[] = [];
  if (hasPermission(permissions, Permission.SESSION_ATTENDANCE_READ)) {
    availableModes.push('student');
  }
  if (hasPermission(permissions, Permission.COACH_TIMESHEET_READ)) {
    availableModes.push('coach');
  }
  if (hasPermission(permissions, Permission.TRIAL_REGISTRATION_READ)) {
    availableModes.push('trial');
  }
  return availableModes;
}

export function getAttendanceHistoryNavigationDecision(
  permissions: readonly PermissionValue[] | undefined,
): AttendanceHistoryNavigationDecision {
  const availableModes = getAvailableAttendanceHistoryModes(permissions);

  if (availableModes.length > 1) {
    return { type: 'picker' };
  }
  if (availableModes.length === 1) {
    return { type: 'route', mode: availableModes[0] };
  }
  return { type: 'forbidden' };
}
