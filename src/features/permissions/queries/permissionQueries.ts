import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useQueryPersistence } from "@/features/authentication/hooks/useQueryPersistence";
import { useCachedQuery } from "@/infrastructure/query/persistedQuery";

import type { PermissionResponse, PermissionUpdateRequest } from "../api/permission.dto";
import { permissionApi } from "../api/permissionApi";

export const PERMISSION_ADMIN_PAGE_SIZE = 200;

export const permissionKeys = {
  all: ["permissions"] as const,
  lists: () => [...permissionKeys.all, "list"] as const,
  list: () =>
    [...permissionKeys.lists(), { size: PERMISSION_ADMIN_PAGE_SIZE }] as const,
  catalog: (roleCode?: string) =>
    [...permissionKeys.all, "catalog", roleCode ?? "all"] as const,
  detail: (id: number) => [...permissionKeys.all, "detail", id] as const,
};

type CatalogOptions = { roleCode?: string; enabled?: boolean };

export function usePermissionsCatalog(
  roleCodeOrOptions?: string | CatalogOptions,
  options: { enabled?: boolean } = {},
) {
  const roleCode =
    typeof roleCodeOrOptions === "string"
      ? roleCodeOrOptions
      : roleCodeOrOptions?.roleCode;
  const enabled =
    typeof roleCodeOrOptions === "string"
      ? (options.enabled ?? true)
      : (roleCodeOrOptions?.enabled ?? options.enabled ?? true);
  const persistence = useQueryPersistence("STANDARD", "tenant");

  return useCachedQuery({
    queryKey: permissionKeys.catalog(roleCode),
    queryFn: () => permissionApi.getCatalog(roleCode),
    enabled,
    persistence,
  });
}

export function usePermission(id?: number, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: permissionKeys.detail(id ?? 0),
    queryFn: () => permissionApi.get(id as number),
    enabled: Boolean(id) && (options.enabled ?? true),
  });
}

export function useUpdatePermission(callbacks: {
  onSuccess?: (data: PermissionResponse) => void | Promise<void>;
  onError?: () => void;
} = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: PermissionUpdateRequest }) =>
      permissionApi.update(id, request),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: permissionKeys.lists() });
      await queryClient.invalidateQueries({
        queryKey: [...permissionKeys.all, "catalog"],
      });
      await queryClient.invalidateQueries({
        queryKey: permissionKeys.detail(data.permissionId),
      });
      await callbacks.onSuccess?.(data);
    },
    onError: callbacks.onError,
  });
}
