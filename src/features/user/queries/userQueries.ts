import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { authSessionService } from "@/features/authentication/services/authSessionService";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { userRoleApi } from "@/features/roles";
import type { UserRoleResponse } from "@/features/roles/api/user-role.dto";
import { userPersonApi } from "@/features/person";
import type { UserPersonCreateRequest, UserPersonResponse } from "@/features/person/api/user-person.dto";
import { MOBILE_LIST_PAGE_SIZE } from "@/infrastructure/query/infiniteList.config";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";
import type {
  UserCreateRequest,
  UserDetail,
  UserListParams,
  UserSimpleResponse,
  UserUpdateRequest,
} from "../api/user.dto";
import { userApi } from "../api/userApi";

export const USER_ADMIN_PAGE_SIZE = 200;

export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (params?: UserListParams) =>
    [...userKeys.lists(), params ?? {}] as const,
  detail: (id: string) => [...userKeys.all, "detail", id] as const,
  roles: ["users", "roles"] as const,
};

export function useUsers(params?: Omit<UserListParams, "page" | "size">) {
  const queryKey = useMemo(() => userKeys.list(params), [params]);
  const fetchPage = useCallback(
    ({ page, size, signal }: { page: number; size: number; signal: AbortSignal }) =>
      userApi.list(
        {
          page,
          size,
          sort: "createdAt,desc",
          ...params,
        },
        signal,
      ),
    [params],
  );

  return useInfinitePageQuery<UserSimpleResponse>({
    queryKey,
    fetchPage,
    pageSize: MOBILE_LIST_PAGE_SIZE,
    getItemId: (item) => item.userId,
  });
}

export function useUser(id?: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: userKeys.detail(id ?? ""),
    queryFn: () => userApi.get(id as string),
    enabled: Boolean(id) && (options.enabled ?? true),
  });
}

export function useUserRoles(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: userKeys.roles,
    queryFn: () => userRoleApi.list({ size: USER_ADMIN_PAGE_SIZE }),
    enabled: options.enabled ?? true,
  });
}

type ReplaceUserRolesVariables = { userId: string; roleCodes: string[] };

export function useReplaceUserRoles(callbacks: {
  onSuccess?: (data: UserRoleResponse) => void | Promise<void>;
  onError?: () => void;
} = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roleCodes }: ReplaceUserRolesVariables) =>
      userRoleApi.replaceForUser(userId, { roleCodes }),
    onSuccess: async (data, variables) => {
      queryClient.setQueryData(userKeys.detail(variables.userId), (prev: UserDetail | undefined) => {
        if (!prev) return prev;
        const nextSet = new Set(data.roleCodes);
        return {
          ...prev,
          roles: prev.roles?.filter((role) => nextSet.has(role.code)),
        };
      });
      await queryClient.invalidateQueries({ queryKey: userKeys.roles });
      await queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.userId) });
      await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      if (useAuthStore.getState().user?.userId === variables.userId) {
        void authSessionService.refreshAccountPermissions({ force: true });
      }
      await callbacks.onSuccess?.(data);
    },
    onError: callbacks.onError,
  });
}

type UserMutationCallbacks<TData, TVariables> = {
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
  onError?: () => void;
};

type CreateUserVariables = { request: UserCreateRequest; roleCodes: string[] };

export function useCreateUser(
  callbacks: UserMutationCallbacks<UserDetail, CreateUserVariables> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ request, roleCodes }: CreateUserVariables) => {
      const created = await userApi.create(request);
      if (roleCodes.length) {
        await userRoleApi.replaceForUser(created.userId, { roleCodes });
      }
      return created;
    },
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
      await callbacks.onSuccess?.(data, variables);
    },
    onError: callbacks.onError,
  });
}

type UpdateUserVariables = { userId: string; request: UserUpdateRequest };

export function useUpdateUser(
  callbacks: UserMutationCallbacks<UserDetail, UpdateUserVariables> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, request }: UpdateUserVariables) =>
      userApi.update(userId, request),
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
      await callbacks.onSuccess?.(data, variables);
    },
    onError: callbacks.onError,
  });
}

export function useDeleteUser(callbacks: {
  onSuccess?: () => void | Promise<void>;
  onError?: () => void;
} = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: string | { userId: string; signal?: AbortSignal }) =>
      userApi.remove(typeof variables === "string" ? variables : variables.userId, typeof variables === "string" ? undefined : variables.signal),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      await callbacks.onSuccess?.();
    },
    onError: callbacks.onError,
  });
}

export function useLinkUserProfile(
  callbacks: UserMutationCallbacks<UserPersonResponse, UserPersonCreateRequest> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UserPersonCreateRequest) => userPersonApi.create(request),
    onSuccess: async (data, request) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      await queryClient.invalidateQueries({ queryKey: userKeys.detail(request.userId) });
      await callbacks.onSuccess?.(data, request);
    },
    onError: callbacks.onError,
  });
}

export function useInvalidateUser() {
  const queryClient = useQueryClient();
  return useCallback(
    async (userId?: string) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      if (userId) {
        await queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) });
      }
    },
    [queryClient],
  );
}
