import { useMemo } from 'react';

import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import { usePermissions } from '@/features/authorization';
import { coachTimesheetApi } from '@/features/coach-timesheet/api/coachTimesheetApi';
import { fetchTrialRegistrations } from '@/features/crm/api/crm.api';
import { useCrmTenantId } from '@/features/crm/queries/crm.queries';
import { sessionAttendanceApi } from '@/features/session-attendance/api/sessionAttendanceApi';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';

import type { AttendanceHistoryMode } from '../domain/historyAccess';
import type { HistoryDateRange } from '../domain/historyDateRange';
import {
  determineFilterStrategy,
  type FilterStrategy,
} from '../domain/historyFilterStrategy';
import {
  mapCoachTimesheetToHistoryRecord,
  mapStudentAttendanceToHistoryRecord,
  mapTrialRegistrationToHistoryRecord,
  type HistoryRecordViewModel,
} from '../domain/historyMappers';
import {
  filterHistoryRecords,
  getHistoryFilterDateRange,
} from '../screens/AttendanceHistoryScreen/historyFilter.logic';
import type { HistoryFilterState } from '../screens/AttendanceHistoryScreen/historyFilter.types';

export type UseAttendanceHistoryQueryParams = {
  mode: AttendanceHistoryMode;
  filters: HistoryFilterState;
  courseId?: string;
  studentPersonId?: string;
  leadId?: string;
  trialRegistrationId?: string;
  dateRangeOverride?: HistoryDateRange;
  enabled?: boolean;
};

export type UseAttendanceHistoryQueryResult = {
  records: HistoryRecordViewModel[];
  rawRecords: HistoryRecordViewModel[];
  isLoading: boolean;
  isError: boolean;
  isOfflineWithoutData: boolean;
  hasData: boolean;
  strategy: FilterStrategy;
  refetch: () => void;
};

export function useAttendanceHistoryQuery({
  mode,
  filters,
  courseId,
  studentPersonId,
  leadId,
  trialRegistrationId,
  dateRangeOverride,
  enabled = true,
}: UseAttendanceHistoryQueryParams): UseAttendanceHistoryQueryResult {
  const permissions = usePermissions();
  const tenantId = useCrmTenantId();
  const persistence = useQueryPersistence('STANDARD', 'person');
  const scopeKey =
    persistence.scope.personCacheScope ??
    persistence.scope.scopeKey ??
    tenantId ??
    'anon';

  const permissionStrategy = useMemo(
    () =>
      mode === 'trial'
        ? ('server-filter' as FilterStrategy)
        : determineFilterStrategy({ mode, permissions }),
    [mode, permissions],
  );
  const strategy =
    mode === 'trial' || courseId || studentPersonId
      ? 'server-filter'
      : permissionStrategy;

  const dateRange = useMemo(
    () => dateRangeOverride ?? getHistoryFilterDateRange(filters),
    [dateRangeOverride, filters],
  );

  const queryKey = useMemo(() => {
    if (mode === 'trial') {
      return [
        'crm',
        tenantId,
        scopeKey,
        'trials',
        'history',
        dateRange,
        filters,
        courseId,
        leadId,
        trialRegistrationId,
      ];
    }
    if (courseId || studentPersonId) {
      return [
        'session-attendances',
        scopeKey,
        'course',
        courseId ?? '',
        'student',
        studentPersonId ?? '',
        dateRange,
        filters,
      ];
    }
    if (strategy === 'client-filter') {
      return [
        mode === 'student' ? 'session-attendances' : 'coach-timesheets',
        scopeKey,
        'client-all',
        dateRange,
      ];
    }
    return [
      mode === 'student' ? 'session-attendances' : 'coach-timesheets',
      scopeKey,
      'server-filter',
      dateRange,
      filters,
    ];
  }, [
    courseId,
    studentPersonId,
    dateRange,
    mode,
    strategy,
    filters,
    tenantId,
    scopeKey,
    leadId,
    trialRegistrationId,
  ]);

  const queryFn = async (): Promise<HistoryRecordViewModel[]> => {
    if (mode === 'trial') {
      const res = await fetchTrialRegistrations({
        fromDate: dateRange?.from,
        toDate: dateRange?.to,
        courseId,
        leadId,
        branchIds: filters.branchIds.length ? filters.branchIds : undefined,
        shifts: filters.shifts.length ? filters.shifts : undefined,
        weekdays: filters.weekdays.length ? filters.weekdays : undefined,
        scheduleLevels: filters.scheduleLevels.length
          ? filters.scheduleLevels
          : undefined,
        locations: filters.locations.length ? filters.locations : undefined,
        page: 0,
        size: 50,
      });
      const items = res?.content ?? [];
      const filtered = trialRegistrationId
        ? items.filter((item) => item.trialRegistrationId === trialRegistrationId)
        : items;
      return filtered.map(mapTrialRegistrationToHistoryRecord);
    }

    if (mode === 'student') {
      if (courseId || studentPersonId) {
        const res = await sessionAttendanceApi.list({
          from: dateRange?.from,
          to: dateRange?.to,
          courseId,
          studentPersonId,
          page: 0,
          size: 50,
        });

        return (res?.content ?? []).map((item) =>
          mapStudentAttendanceToHistoryRecord(item),
        );
      }

      if (strategy === 'client-filter') {
        const res = await sessionAttendanceApi.list({
          from: dateRange?.from,
          to: dateRange?.to,
          page: 0,
          size: 50,
        });
        return (res?.content ?? []).map((item) =>
          mapStudentAttendanceToHistoryRecord(item),
        );
      }

      // Server filter mode
      const res = await sessionAttendanceApi.list({
        from: dateRange?.from,
        to: dateRange?.to,
        branchId:
          filters.branchIds.length === 1 ? filters.branchIds[0] : undefined,
        weekday:
          filters.weekdays.length === 1 ? filters.weekdays[0] : undefined,
        scheduleLevel:
          filters.scheduleLevels.length === 1
            ? filters.scheduleLevels[0]
            : undefined,
        location:
          filters.locations.length === 1 ? filters.locations[0] : undefined,
        page: 0,
        size: 50,
      });

      return (res?.content ?? []).map((item) =>
        mapStudentAttendanceToHistoryRecord(item),
      );
    }

    // Coach mode
    const res = await coachTimesheetApi.list({
      from: dateRange?.from ?? '',
      to: dateRange?.to ?? '',
      page: 0,
      size: 50,
    });

    return (res?.content ?? []).map((item) =>
      mapCoachTimesheetToHistoryRecord(item),
    );
  };

  const query = useCachedQuery<HistoryRecordViewModel[]>({
    persistence,
    queryKey,
    queryFn,
    enabled,
    staleTime: 30_000,
  });

  const rawRecords = useMemo(() => query.data ?? [], [query.data]);

  const visibleRecords = useMemo(() => {
    if (!enabled) return [];
    if (mode === 'trial') return rawRecords;
    return filterHistoryRecords(rawRecords, filters);
  }, [rawRecords, filters, enabled, mode]);

  return {
    records: visibleRecords,
    rawRecords,
    isLoading: query.isInitialLoading,
    isError: query.isError,
    isOfflineWithoutData: query.isOfflineWithoutData,
    hasData: query.data !== undefined,
    strategy,
    refetch: query.refetch,
  };
}
