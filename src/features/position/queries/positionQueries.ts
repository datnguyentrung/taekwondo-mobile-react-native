import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Permission, useCan } from "@/features/authorization";
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';

import { personKeys, usePeopleByPosition } from "@/features/person/queries/personQueries";
import { positionApi } from "../api/positionApi";
import type { AssignPeopleToPositionRequest, PositionCreateRequest, PositionResponse, PositionUpdateRequest } from "../api/position.dto";

export const POSITION_ADMIN_PAGE_SIZE = 200;

export const positionKeys = {
  all: ["positions"] as const,
  lists: () => [...positionKeys.all, "list"] as const,
  list: () =>
    [...positionKeys.lists(), { size: POSITION_ADMIN_PAGE_SIZE }] as const,
  detail: (id: string) => [...positionKeys.all, "detail", id] as const,
};

export function usePositions(options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.POSITION_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STATIC', 'tenant'),
    queryKey: positionKeys.list(),
    queryFn: () =>
      positionApi.list({ size: POSITION_ADMIN_PAGE_SIZE, sort: "name,asc" }),
    enabled: (options?.enabled ?? true) && canRead,
  });
}

export function usePosition(id?: string, options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.POSITION_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STATIC', 'tenant'),
    queryKey: positionKeys.detail(id ?? ""),
    queryFn: () => positionApi.get(id as string),
    enabled: (options?.enabled ?? true) && canRead && Boolean(id),
  });
}

export function usePositionPeople(positionId?: string) {
  const query = usePeopleByPosition(positionId);

  return {
    people: query.data?.content ?? [],
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

type PositionCallbacks<TVariables> = {
  onSuccess?: (data: PositionResponse, variables: TVariables) => void | Promise<void>;
  onError?: () => void;
};

export function useCreatePosition(
  callbacks: PositionCallbacks<PositionCreateRequest> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: PositionCreateRequest) => positionApi.create(request),
    onSuccess: async (data, variables) => {
      await invalidateEntity(queryClient, positionKeys.lists());
      await callbacks.onSuccess?.(data, variables);
    },
    onError: callbacks.onError,
  });
}

export function useUpdatePosition(
  callbacks: PositionCallbacks<{ id: string; request: PositionUpdateRequest }> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: PositionUpdateRequest }) =>
      positionApi.update(id, request),
    onSuccess: async (data, variables) => {
      await invalidateEntity(queryClient, positionKeys.all);
      await callbacks.onSuccess?.(data, variables);
    },
    onError: callbacks.onError,
  });
}

export function useAssignPeopleToPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ positionId, request }: { positionId: string; request: AssignPeopleToPositionRequest }) =>
      positionApi.assignPeople(positionId, request),
    onSuccess: async () => {
      await Promise.all([
        invalidateEntity(queryClient, positionKeys.all),
        invalidateEntity(queryClient, personKeys.lists()),
      ]);
    },
  });
}

export function useDeletePosition(callbacks: {
  onSuccess?: () => void | Promise<void>;
  onError?: () => void;
} = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      variables: string | { positionId: string; signal?: AbortSignal },
    ) =>
      positionApi.remove(
        typeof variables === "string" ? variables : variables.positionId,
        typeof variables === "string" ? undefined : variables.signal,
      ),
    onSuccess: async () => {
      await invalidateEntity(queryClient, positionKeys.lists());
      await callbacks.onSuccess?.();
    },
    onError: callbacks.onError,
  });
}
