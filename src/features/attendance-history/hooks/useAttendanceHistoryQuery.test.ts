/* eslint-disable react/display-name */
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

import { useAttendanceHistoryQuery } from './useAttendanceHistoryQuery';
import { emptyHistoryFilters } from '../screens/AttendanceHistoryScreen/historyFilter.logic';
import { sessionAttendanceApi } from '@/features/session-attendance/api/sessionAttendanceApi';
import { coachTimesheetApi } from '@/features/coach-timesheet/api/coachTimesheetApi';
import { usePermissions } from '@/features/authorization';

// Mock authorization
jest.mock('@/features/authorization', () => ({
  usePermissions: jest.fn(() => ['SESSION_ATTENDANCE_READ', 'COACH_TIMESHEET_READ']),
  hasPermission: jest.fn((perms, p) => perms?.includes(p)),
  Permission: {
    SESSION_ATTENDANCE_READ: 'SESSION_ATTENDANCE_READ',
    SESSION_ATTENDANCE_UPDATE: 'SESSION_ATTENDANCE_UPDATE',
    SESSION_ATTENDANCE_DELETE: 'SESSION_ATTENDANCE_DELETE',
    COACH_TIMESHEET_READ: 'COACH_TIMESHEET_READ',
    COACH_TIMESHEET_UPDATE: 'COACH_TIMESHEET_UPDATE',
    COACH_TIMESHEET_DELETE: 'COACH_TIMESHEET_DELETE',
  },
}));

// Mock cache persistence scope (User/Person/Tenant isolation)
jest.mock('@/features/authentication/hooks/useQueryPersistence', () => ({
  useQueryPersistence: jest.fn(() => ({
    policy: 'STANDARD',
    level: 'person',
    disabled: true,
    scope: {
      scopeKey: 'tenant-1:user-1:person-1',
      tenantCacheScope: 'tenant-1:user-1',
      personCacheScope: 'tenant-1:user-1:person-1',
      permissionSignature: 'sig-1',
    },
  })),
}));

jest.mock('@/features/crm/queries/crm.queries', () => ({
  useCrmTenantId: jest.fn(() => 'tenant-1'),
}));

// Mock APIs
jest.mock('@/features/session-attendance/api/sessionAttendanceApi', () => ({
  sessionAttendanceApi: {
    list: jest.fn().mockResolvedValue({ content: [], totalElements: 0 }),
  },
}));

jest.mock('@/features/coach-timesheet/api/coachTimesheetApi', () => ({
  coachTimesheetApi: {
    list: jest.fn().mockResolvedValue({ content: [], totalElements: 0 }),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useAttendanceHistoryQuery', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (usePermissions as jest.Mock).mockReturnValue([
      'SESSION_ATTENDANCE_READ',
      'COACH_TIMESHEET_READ',
    ]);
    (sessionAttendanceApi.list as jest.Mock).mockResolvedValue({
      content: [],
      totalElements: 0,
    });
    (coachTimesheetApi.list as jest.Mock).mockResolvedValue({
      content: [],
      totalElements: 0,
    });
  });

  it('returns empty array (never mock data) when student API returns empty list in client-filter mode', async () => {
    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'student',
          filters: { ...emptyHistoryFilters, year: 2026, quarter: 3 },
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    expect(result.current.strategy).toBe('client-filter');
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(sessionAttendanceApi.list).toHaveBeenCalledWith({
      from: '2026-07-01',
      to: '2026-09-30',
      page: 0,
      size: 50,
    });
    expect(result.current.records).toEqual([]);
    expect(result.current.rawRecords).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('returns empty array (never mock data) when student API returns empty list in server-filter mode', async () => {
    (usePermissions as jest.Mock).mockReturnValue([
      'SESSION_ATTENDANCE_READ',
      'SESSION_ATTENDANCE_UPDATE',
    ]);

    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'student',
          filters: { ...emptyHistoryFilters, year: 2026, quarter: 3 },
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    expect(result.current.strategy).toBe('server-filter');
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.records).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('returns empty array (never mock data) when coach API returns empty list', async () => {
    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'coach',
          filters: { ...emptyHistoryFilters, year: 2026, quarter: 3 },
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(coachTimesheetApi.list).toHaveBeenCalledWith({
      from: '2026-07-01',
      to: '2026-09-30',
      page: 0,
      size: 50,
    });
    expect(result.current.records).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('exposes error state and returns empty records when API fails', async () => {
    (sessionAttendanceApi.list as jest.Mock).mockRejectedValue(
      new Error('Network error'),
    );

    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'student',
          filters: { ...emptyHistoryFilters, year: 2026, quarter: 1 },
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.records).toEqual([]);
  });

  it('filters student attendance by courseId when course history mode is used', async () => {
    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'student',
          courseId: 'course-1',
          dateRangeOverride: { from: '2026-04-01', to: '2026-06-30' },
          filters: emptyHistoryFilters,
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    expect(result.current.strategy).toBe('server-filter');
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(sessionAttendanceApi.list).toHaveBeenCalledWith({
      from: '2026-04-01',
      to: '2026-06-30',
      courseId: 'course-1',
      page: 0,
      size: 50,
    });
    expect(result.current.records).toEqual([]);
  });

  it('maps real session branch and shift time without hardcoded Cơ sở 2 or Ca 1', async () => {
    (sessionAttendanceApi.list as jest.Mock).mockResolvedValue({
      content: [
        {
          sessionAttendanceId: 'att-real-1',
          classSession: {
            classSessionId: 'sess-1',
            sessionDate: '2026-07-15',
            startTime: '18:00:00',
            endTime: '19:30:00',
            scheduleLevel: 'BASIC',
          },
          studentEnrollment: {
            studentEnrollmentId: 'enr-1',
            studentPerson: {
              personId: 'person-1',
              fullName: 'Nguyễn Minh An',
            },
            courseSchedules: [
              {
                courseScheduleId: 'sch-1',
                branch: { branchId: 9, name: 'Cơ sở Văn Quán' },
                weekday: 'WEDNESDAY',
              },
            ],
          },
          attendanceStatus: 'PRESENT',
          evaluationStatus: 'GOOD',
          note: null,
          createdAt: '2026-07-15T18:00:00.000Z',
        },
      ],
      totalElements: 1,
    });

    const rendered = renderHook(
      () =>
        useAttendanceHistoryQuery({
          mode: 'student',
          filters: { ...emptyHistoryFilters, year: 2026, quarter: 3 },
          enabled: true,
        }),
      { wrapper: createWrapper() },
    );

    const { result } = await rendered;

    await waitFor(() => expect(result.current.records).toHaveLength(1));
    expect(result.current.records[0]).toMatchObject({
      id: 'att-real-1',
      name: 'Nguyễn Minh An',
      branchLabel: 'Cơ sở Văn Quán',
      branchId: 9,
      shiftLabel: '18:00–19:30',
      dateLabel: '15-07-2026',
    });
  });
});
