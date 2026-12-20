import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { deleteQueryCacheByQueryKey } from '@/infrastructure/query/queryCacheStore';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';

import type { PageResponse } from '@/infrastructure/http/pagination.types';
import { useInfinitePageQuery } from '@/infrastructure/query/useInfinitePageQuery';
import type {
  LeaveRequestCreateRequest,
  LeaveRequestPendingCountResponse,
  LeaveRequestResponse,
  LeaveRequestSimpleResponse,
} from '../api/leave-request.dto';
import { leaveRequestApi } from '../api/leaveRequestApi';
import type { LeaveRequestStatus } from '../constants/leave-request.constants';

export const ADMIN_LEAVE_PAGE_SIZE = 30;
export const ADMIN_LEAVE_PENDING_STALE_TIME = 30_000;
export const ADMIN_LEAVE_OTHER_STALE_TIME = 120_000;
export const ADMIN_LEAVE_GC_TIME = 10 * 60_000;

export function getAdminLeaveTabStaleTime(status?: LeaveRequestStatus): number {
  return status === 'PENDING'
    ? ADMIN_LEAVE_PENDING_STALE_TIME
    : ADMIN_LEAVE_OTHER_STALE_TIME;
}

export const leaveRequestKeys = {
  all: ['leave-requests'] as const,
  adminList: (status?: LeaveRequestStatus) =>
    ['leave-requests', 'admin-list', status ?? 'ALL'] as const,
  pendingCount: () => ['leave-requests', 'pending-count'] as const,
  makeupOptions: (personId?: string, classSessionId?: string) =>
    ['leave-requests', 'makeup-options', personId, classSessionId] as const,
  detail: (leaveRequestId?: string) =>
    ['leave-requests', 'detail', leaveRequestId] as const,
};

export function useAdminLeaveRequests(
  status?: LeaveRequestStatus,
  enabled = true,
) {
  return useInfinitePageQuery<LeaveRequestSimpleResponse>({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: leaveRequestKeys.adminList(status),
    enabled,
    pageSize: ADMIN_LEAVE_PAGE_SIZE,
    staleTime: getAdminLeaveTabStaleTime(status),
    gcTime: ADMIN_LEAVE_GC_TIME,
    getItemId: (item) => item.leaveRequestId,
    fetchPage: ({ page, size, signal }) =>
      leaveRequestApi.list({ status, page, size }, signal),
  });
}

export function prefetchAdminLeaveRequests(
  queryClient: QueryClient,
  status?: LeaveRequestStatus,
) {
  return queryClient.prefetchInfiniteQuery<
    PageResponse<LeaveRequestSimpleResponse>,
    Error,
    InfiniteData<PageResponse<LeaveRequestSimpleResponse>, number>,
    ReturnType<typeof leaveRequestKeys.adminList>,
    number
  >({
    queryKey: leaveRequestKeys.adminList(status),
    initialPageParam: 0,
    staleTime: getAdminLeaveTabStaleTime(status),
    gcTime: ADMIN_LEAVE_GC_TIME,
    queryFn: ({ pageParam, signal }) =>
      leaveRequestApi.list(
        { status, page: Number(pageParam), size: ADMIN_LEAVE_PAGE_SIZE },
        signal,
      ),
    getNextPageParam: (lastPage: PageResponse<LeaveRequestSimpleResponse>) =>
      lastPage.last ? undefined : lastPage.pageNumber + 1,
  });
}

export function useLeaveRequestPendingCount(enabled = true) {
  return useQuery({
    queryKey: leaveRequestKeys.pendingCount(),
    queryFn: () => leaveRequestApi.pendingCount(),
    enabled,
    staleTime: ADMIN_LEAVE_PENDING_STALE_TIME,
    gcTime: ADMIN_LEAVE_GC_TIME,
  });
}

export function useMakeupOptions(personId?: string, classSessionId?: string) {
  return useQuery({
    queryKey: leaveRequestKeys.makeupOptions(personId, classSessionId),
    queryFn: () => leaveRequestApi.makeupOptions(personId!, classSessionId!),
    enabled: Boolean(personId && classSessionId),
    staleTime: 30_000,
  });
}

export function useLeaveRequestDetail(leaveRequestId?: string) {
  return useCachedQuery({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: leaveRequestKeys.detail(leaveRequestId),
    queryFn: () => leaveRequestApi.get(leaveRequestId!),
    enabled: Boolean(leaveRequestId),
    staleTime: 30_000,
    gcTime: ADMIN_LEAVE_GC_TIME,
  });
}

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: LeaveRequestCreateRequest) => leaveRequestApi.create(request),
    onSuccess: (created) => {
      queryClient.setQueryData(leaveRequestKeys.detail(created.leaveRequestId), created);
      void invalidateEntity(queryClient, leaveRequestKeys.all);
      void invalidateEntity(queryClient, ['class-sessions']);
      void invalidateEntity(queryClient, ['class-session-calendar']);
    },
  });
}

export function useCancelLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (leaveRequestId: string) => leaveRequestApi.cancel(leaveRequestId),
    onSuccess: (updated) => {
      queryClient.setQueryData(leaveRequestKeys.detail(updated.leaveRequestId), updated);
      void invalidateEntity(queryClient, leaveRequestKeys.all);
      void invalidateEntity(queryClient, ['class-sessions']);
      void invalidateEntity(queryClient, ['class-session-calendar']);
    },
  });
}

export interface ReviewLeaveRequestVariables {
  leaveRequestId: string;
  reviewNote?: string;
}

export function applyReviewedLeaveRequestToCache(
  queryClient: QueryClient,
  updated: LeaveRequestResponse,
) {
  queryClient.setQueryData(leaveRequestKeys.detail(updated.leaveRequestId), updated);

  let removedFromPending = false;
  queryClient.setQueryData<InfiniteData<PageResponse<LeaveRequestSimpleResponse>, number>>(
    leaveRequestKeys.adminList('PENDING'),
    (existing) => {
      if (!existing) return existing;
      const pages = existing.pages.map((page) => {
        const filtered = page.content.filter(
          (item) => item.leaveRequestId !== updated.leaveRequestId,
        );
        const didRemove = filtered.length !== page.content.length;
        if (didRemove) {
          removedFromPending = true;
        }
        return {
          ...page,
          content: filtered,
          totalElements: Math.max(0, page.totalElements - (didRemove ? 1 : 0)),
        };
      });
      return removedFromPending ? { ...existing, pages } : existing;
    },
  );

  queryClient.setQueryData<LeaveRequestPendingCountResponse>(
    leaveRequestKeys.pendingCount(),
    (existing) => {
      if (!existing) return existing;
      return {
        pendingCount: Math.max(0, existing.pendingCount - 1),
      };
    },
  );
}

export async function invalidateAfterLeaveReview(
  queryClient: QueryClient,
  targetStatus: LeaveRequestStatus,
): Promise<void> {
  // Persisted snapshots of these entities are now stale; drop them before refetch.
  await Promise.all([
    deleteQueryCacheByQueryKey(leaveRequestKeys.all),
    deleteQueryCacheByQueryKey(['class-sessions']),
    deleteQueryCacheByQueryKey(['class-session-calendar']),
  ]);
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: leaveRequestKeys.adminList('PENDING'),
      exact: true,
      refetchType: 'active',
    }),
    queryClient.invalidateQueries({
      queryKey: leaveRequestKeys.adminList(targetStatus),
      exact: true,
      refetchType: 'active',
    }),
    queryClient.invalidateQueries({
      queryKey: leaveRequestKeys.adminList(undefined),
      exact: true,
      refetchType: 'active',
    }),
    queryClient.invalidateQueries({
      queryKey: leaveRequestKeys.pendingCount(),
      exact: true,
      refetchType: 'active',
    }),
    queryClient.invalidateQueries({
      queryKey: ['class-sessions'],
      refetchType: 'active',
    }),
    queryClient.invalidateQueries({
      queryKey: ['class-session-calendar'],
      refetchType: 'active',
    }),
  ]);
}

export function useApproveLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leaveRequestId, reviewNote }: ReviewLeaveRequestVariables) =>
      leaveRequestApi.approve(
        leaveRequestId,
        reviewNote?.trim() ? { reviewNote: reviewNote.trim() } : undefined,
      ),
    onSuccess: async (updated) => {
      applyReviewedLeaveRequestToCache(queryClient, updated);
      await invalidateAfterLeaveReview(queryClient, 'APPROVED');
    },
  });
}

export function useRejectLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leaveRequestId, reviewNote }: ReviewLeaveRequestVariables) =>
      leaveRequestApi.reject(
        leaveRequestId,
        reviewNote?.trim() ? { reviewNote: reviewNote.trim() } : undefined,
      ),
    onSuccess: async (updated) => {
      applyReviewedLeaveRequestToCache(queryClient, updated);
      await invalidateAfterLeaveReview(queryClient, 'REJECTED');
    },
  });
}
