import { Permission } from '@/features/authorization';
import { getSessionDetailAccess } from './sessionDetailAccess';

describe('getSessionDetailAccess', () => {
  it('prefers backend capabilities over global permission fallback', () => {
    const permissions = new Set([
      Permission.SESSION_ATTENDANCE_READ,
      Permission.SESSION_ATTENDANCE_UPDATE,
      Permission.LEAVE_REQUEST_CREATE,
      Permission.CLASS_SESSION_UPDATE,
      Permission.CLASS_SESSION_DELETE,
    ]);

    const access = getSessionDetailAccess(
      permissions,
      {
        canTakeAttendance: false,
        canEdit: false,
        canCancel: false,
        canDelete: false,
        canReopenAttendance: false,
        canRequestLeave: false,
      },
      'SCHEDULED',
    );

    expect(access).toEqual({
      canEvaluate: false,
      canRequestLeave: false,
      canEdit: false,
      canCancel: false,
      canDelete: false,
      canReopenAttendance: false,
    });
  });

  it('uses CLASS_SESSION_UPDATE for canCancel when capabilities are absent and disables on CANCELLED', () => {
    const permissions = new Set([Permission.CLASS_SESSION_UPDATE]);

    expect(getSessionDetailAccess(permissions, undefined, 'SCHEDULED').canCancel).toBe(true);
    expect(getSessionDetailAccess(permissions, undefined, 'CANCELLED').canCancel).toBe(false);
    expect(getSessionDetailAccess(new Set([Permission.CLASS_SESSION_DELETE]), undefined, 'SCHEDULED').canCancel).toBe(false);
  });
});
