import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { LeaveRequestCreateRequest } from '../api/leave-request.dto';
import { leaveRequestApi } from '../api/leaveRequestApi';

export const leaveRequestKeys = {
  all: ['leave-requests'] as const,
  makeupOptions: (personId?: string, classSessionId?: string) =>
    ['leave-requests', 'makeup-options', personId, classSessionId] as const,
  detail: (leaveRequestId?: string) =>
    ['leave-requests', 'detail', leaveRequestId] as const,
};

export function useMakeupOptions(personId?: string, classSessionId?: string) {
  return useQuery({
    queryKey: leaveRequestKeys.makeupOptions(personId, classSessionId),
    queryFn: () => leaveRequestApi.makeupOptions(personId!, classSessionId!),
    enabled: Boolean(personId && classSessionId),
    staleTime: 30_000,
  });
}

export function useLeaveRequestDetail(leaveRequestId?: string) {
  return useQuery({
    queryKey: leaveRequestKeys.detail(leaveRequestId),
    queryFn: () => leaveRequestApi.get(leaveRequestId!),
    enabled: Boolean(leaveRequestId),
    staleTime: 30_000,
  });
}

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: LeaveRequestCreateRequest) => leaveRequestApi.create(request),
    onSuccess: (created) => {
      queryClient.setQueryData(leaveRequestKeys.detail(created.leaveRequestId), created);
      void queryClient.invalidateQueries({ queryKey: leaveRequestKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['class-sessions'] });
    },
  });
}

export function useCancelLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (leaveRequestId: string) => leaveRequestApi.cancel(leaveRequestId),
    onSuccess: (updated) => {
      queryClient.setQueryData(leaveRequestKeys.detail(updated.leaveRequestId), updated);
      void queryClient.invalidateQueries({ queryKey: leaveRequestKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['class-sessions'] });
    },
  });
}
