import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { classScheduleApi } from '../api/classScheduleApi';
import type {
  ClassScheduleCreateRequest,
  ClassScheduleUpdateRequest,
} from '../api/class-schedule.dto';

export const CLASS_SCHEDULE_PAGE_SIZE = 200;

export const classScheduleKeys = {
  all: ['class-schedules'] as const,
  lists: () => [...classScheduleKeys.all, 'list'] as const,
  byBranch: (branchId: number) => [...classScheduleKeys.lists(), { branchId }] as const,
};

/**
 * Fetches class schedules belonging to a specific branch.
 */
export function useBranchClassSchedules(branchId?: number) {
  return useQuery({
    queryKey: classScheduleKeys.byBranch(branchId ?? 0),
    queryFn: () =>
      classScheduleApi.list({
        branchId,
        size: CLASS_SCHEDULE_PAGE_SIZE,
      }),
    enabled: typeof branchId === 'number' && Number.isFinite(branchId) && branchId > 0,
    staleTime: 30_000,
  });
}

/**
 * Creates a class schedule and invalidates branch schedule queries.
 */
export function useCreateClassSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ClassScheduleCreateRequest) => classScheduleApi.create(request),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: classScheduleKeys.byBranch(variables.branchId),
      });
    },
  });
}

/**
 * Updates a class schedule and invalidates branch schedule queries.
 */
export function useUpdateClassSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      scheduleId,
      request,
    }: {
      scheduleId: string;
      request: ClassScheduleUpdateRequest;
    }) => classScheduleApi.update(scheduleId, request),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: classScheduleKeys.byBranch(variables.request.branchId),
      });
    },
  });
}

/**
 * Deletes a class schedule with optional AbortSignal support and invalidates branch schedule queries.
 */
export function useDeleteClassSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      scheduleId,
      signal,
    }: {
      scheduleId: string;
      branchId: number;
      signal?: AbortSignal;
    }) => classScheduleApi.remove(scheduleId, signal),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: classScheduleKeys.byBranch(variables.branchId),
      });
    },
  });
}
