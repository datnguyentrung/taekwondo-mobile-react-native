import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { javaApi } from '@/infrastructure/http/httpClient';
import { courseApi } from '../api/courseApi';
import type { CourseScheduleResponse } from '../api/course.dto';
import { courseCatalogKeys, useUpdateCourseSchedule } from './courseCatalogQueries';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn(), put: jest.fn() } }));

it('keeps the old schedule and adds its dated successor after saving a type change', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
  const old = { courseScheduleId: 'old', sessionType: 'STANDARD', startDate: '2026-01-01', endDate: null };
  client.setQueryData(courseCatalogKeys.detail('course'), { courseSchedules: [old] });
  const successor = { ...old, courseScheduleId: 'new', sessionType: 'REQUIRED', startDate: '2099-01-05' };
  (javaApi.put as jest.Mock).mockResolvedValueOnce({ data: successor });
  const hook = await renderHook(() => useUpdateCourseSchedule(), { wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  try {
    await act(async () => {
      await hook.result.current.mutateAsync({ courseId: 'course', courseScheduleId: 'old', request: {
        branchId: 1, weekday: 'MONDAY', startTime: '18:00', endTime: '19:30', sessionType: 'REQUIRED', startDate: '2026-01-01', endDate: null, status: 'ACTIVE', effectiveFrom: '2099-01-05',
      } });
    });
    expect(javaApi.put).toHaveBeenCalledWith('/course-schedules/old', expect.objectContaining({ effectiveFrom: '2099-01-05', sessionType: 'REQUIRED' }), { signal: undefined });
    const cached = client.getQueryData<{ courseSchedules: CourseScheduleResponse[] }>(courseCatalogKeys.detail('course'))!;
    expect(cached.courseSchedules).toEqual([
      { ...old, endDate: '2099-01-04', successorScheduleId: 'new' }, successor,
    ]);
  } finally {
    await hook.unmount();
    client.clear();
  }
});

it('loads the backend type-change policy for the chosen course schedule', async () => {
  const policy = { requiresEffectiveDate: true, enrollmentCount: 2, bookingCount: 6, suggestedEffectiveFrom: '2099-01-05' };
  (javaApi.get as jest.Mock).mockResolvedValueOnce({ data: policy });
  expect(await courseApi.typeChangePolicy('schedule')).toEqual(policy);
  expect(javaApi.get).toHaveBeenCalledWith('/course-schedules/schedule/type-change-policy', { signal: undefined });
});

it('marks course list stale without refetching immediately after updating a schedule', async () => {
  (javaApi.get as jest.Mock).mockClear();
  (javaApi.put as jest.Mock).mockResolvedValueOnce({
    data: { courseScheduleId: 'old', sessionType: 'REQUIRED', startDate: '2026-01-01', endDate: null },
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
  });
  client.setQueryData(courseCatalogKeys.list(), { content: [] });
  client.setQueryData(courseCatalogKeys.detail('course'), {
    courseSchedules: [{ courseScheduleId: 'old', sessionType: 'STANDARD', startDate: '2026-01-01', endDate: null }],
  });

  const hook = await renderHook(() => useUpdateCourseSchedule(), {
    wrapper: ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  try {
    await act(async () => {
      await hook.result.current.mutateAsync({
        courseId: 'course',
        courseScheduleId: 'old',
        request: {
          branchId: 1,
          weekday: 'MONDAY',
          startTime: '18:00',
          endTime: '19:30',
          sessionType: 'REQUIRED',
          startDate: '2026-01-01',
          endDate: null,
          status: 'ACTIVE',
        },
      });
    });
    expect(javaApi.get).not.toHaveBeenCalled();
    expect(client.getQueryState(courseCatalogKeys.list())?.isInvalidated).toBe(true);
  } finally {
    await hook.unmount();
    client.clear();
  }
});
