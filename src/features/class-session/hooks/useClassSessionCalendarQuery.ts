import {
  selectCurrentContextType,
  selectCurrentPersonId,
  selectCurrentUserId,
  useAuthStore,
} from '@/features/authentication';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import type { RelationshipType } from '@/features/authentication/domain/auth.types';
import { selectCurrentTenantId } from '@/features/authentication/store/auth.store';
import {
  canAny,
  Permission,
  type PermissionSource,
  type PermissionValue,
  useCan,
  usePermissions,
} from '@/features/authorization';
import { classSessionApi } from '../api/classSessionApi';
import type { ClassSessionCalendarParams } from '../api/class-session.dto';

export const CLASS_SESSION_CALENDAR_QUERY_KEY = 'class-session-calendar';

const OPERATIONAL_CALENDAR_PERMISSIONS: readonly PermissionValue[] = [
  Permission.COACH_TIMESHEET_READ,
  Permission.SESSION_ATTENDANCE_UPDATE,
  Permission.CLASS_SESSION_CREATE,
  Permission.CLASS_SESSION_UPDATE,
  Permission.COURSE_STAFF_ASSIGNMENT_READ,
  Permission.LEAVE_REQUEST_REVIEW,
];

export function shouldUsePersonalTimetable(
  relationshipType: RelationshipType | null,
  permissions?: PermissionSource,
): boolean {
  if (relationshipType === 'GUARDIAN') {
    return true;
  }
  if (relationshipType === 'MANAGER') {
    return false;
  }
  if (canAny(permissions, OPERATIONAL_CALENDAR_PERMISSIONS)) {
    return false;
  }
  return true;
}

export function useClassSessionCalendarQuery(params: ClassSessionCalendarParams, enabled: boolean = true) {
  const personId = useAuthStore(selectCurrentPersonId);
  const contextType = useAuthStore(selectCurrentContextType);
  const userId = useAuthStore(selectCurrentUserId);
  const tenantId = useAuthStore(selectCurrentTenantId);
  const permissions = usePermissions();
  const canRead = useCan(Permission.CLASS_SESSION_READ);
  const personal = shouldUsePersonalTimetable(contextType, permissions);

  return useCachedQuery({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: [
      CLASS_SESSION_CALENDAR_QUERY_KEY,
      personal ? 'personal' : 'operational',
      tenantId,
      userId,
      contextType,
      personId,
      params.fromDate,
      params.toDate,
    ],
    queryFn: () => classSessionApi.getCalendar(params, personal),
    enabled: Boolean(tenantId && (!personal || personId) && params.fromDate && params.toDate && enabled && canRead),
    staleTime: 60 * 1000,
  });
}
