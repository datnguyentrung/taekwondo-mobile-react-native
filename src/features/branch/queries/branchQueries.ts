import { useMutation, useQueryClient } from '@tanstack/react-query';
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';

import { branchApi } from '../api/branchApi';
import type {
  BranchCreateRequest,
  BranchListParams,
  BranchUpdateRequest,
} from '../api/branch.dto';

export const BRANCH_LIST_PAGE_SIZE = 200;

export const branchKeys = {
  all: ['branches'] as const,
  lists: () => [...branchKeys.all, 'list'] as const,
  list: (params: BranchListParams) => [...branchKeys.lists(), params] as const,
  details: () => [...branchKeys.all, 'detail'] as const,
  detail: (branchId: number) => [...branchKeys.details(), branchId] as const,
};

/**
 * Fetches the paginated list of branches.
 */
export function useBranches(params: BranchListParams = {}) {
  const resolvedParams: BranchListParams = {
    size: BRANCH_LIST_PAGE_SIZE,
    sort: 'name,asc',
    ...params,
  };

  return useCachedQuery({
    persistence: useQueryPersistence('LONG', 'tenant'),
    queryKey: branchKeys.list(resolvedParams),
    queryFn: () => branchApi.list(resolvedParams),
  });
}

/**
 * Fetches full details for a single branch.
 */
export function useBranch(branchId?: number) {
  return useCachedQuery({
    persistence: useQueryPersistence('LONG', 'tenant'),
    queryKey: branchKeys.detail(branchId ?? 0),
    queryFn: () => branchApi.get(branchId as number),
    enabled: typeof branchId === 'number' && Number.isFinite(branchId) && branchId > 0,
  });
}

/**
 * Creates a new branch and invalidates branch list queries.
 */
export function useCreateBranch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: BranchCreateRequest) => branchApi.create(request),
    onSuccess: async () => {
      await invalidateEntity(queryClient, branchKeys.lists());
    },
  });
}

/**
 * Updates an existing branch and refreshes branch caches.
 */
export function useUpdateBranch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ branchId, request }: { branchId: number; request: BranchUpdateRequest }) =>
      branchApi.update(branchId, request),
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(branchKeys.detail(variables.branchId), updated);
      await invalidateEntity(queryClient, branchKeys.lists());
    },
  });
}

/**
 * Deletes a branch with optional AbortSignal support and invalidates branch caches.
 */
export function useDeleteBranch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ branchId, signal }: { branchId: number; signal?: AbortSignal }) =>
      branchApi.remove(branchId, signal),
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({ queryKey: branchKeys.detail(variables.branchId) });
      await invalidateEntity(queryClient, branchKeys.lists());
    },
  });
}
