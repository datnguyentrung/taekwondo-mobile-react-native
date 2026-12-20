import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { useInfinitePageQuery } from '@/infrastructure/query/useInfinitePageQuery';
import { marketingApi } from '../api/marketing.api';
import { mapContentDtoToItem } from '../api/marketing.mapper';
import { manualSyncDeadline, type ManualSyncResult } from '../domain/manualSync';
import { useMarketingStore } from '../store/marketing.store';

type Detail = { dto: Record<string, any>; receivedAt: number };
const detailKey = (tenant: string | undefined, actor: string | undefined, id: string) => ['marketing-content-detail', tenant, actor, id];

export function useMarketingContentDetail(id: string) {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const canRead = useCan(Permission.MARKETING_CONTENT_READ);
  const [active, setActive] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const polling = useRef({ id, since: 0 });
  useEffect(() => { polling.current = { id, since: Date.now() }; }, [id]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  const detail = useQuery({
    queryKey: detailKey(tenant, actor, id),
    enabled: !!tenant && !!id && active && canRead,
    queryFn: async ({ signal }): Promise<Detail> => ({ dto: await marketingApi.getContentById(id, signal), receivedAt: Date.now() }),
    refetchInterval: query => query.state.data?.dto.syncStatus === 'PENDING' && Date.now() - polling.current.since < 180_000 ? 2500 : false,
  });
  const history = useQuery({
    queryKey: ['marketing-content-history', tenant, actor, id],
    enabled: !!tenant && !!id && active && canRead,
    queryFn: ({ signal }) => marketingApi.getContentHistory(id, signal),
  });
  useEffect(() => {
    if (detail.data) useMarketingStore.getState().cacheContent(detail.data.dto);
  }, [detail.data]);
  const dto = detail.data?.dto;
  useEffect(() => { polling.current = { id, since: Date.now() }; }, [id, dto?.syncStatus, dto?.nextManualSyncAt]);
  const previousStatus = useRef<string | undefined>(undefined);
  const refetchHistory = history.refetch;
  useEffect(() => {
    if (previousStatus.current === 'PENDING' && dto?.syncStatus === 'SUCCESS') void refetchHistory();
    previousStatus.current = dto?.syncStatus;
  }, [dto?.syncStatus, refetchHistory]);
  return {
    detail, history,
    item: dto ? mapContentDtoToItem(dto) : undefined,
    deadline: detail.data ? manualSyncDeadline(dto?.nextManualSyncAt, dto?.serverTime, detail.data.receivedAt) : null,
    refresh: () => { polling.current.since = Date.now(); return Promise.all([detail.refetch(), history.refetch()]); },
  };
}

export function useContentMetricHistoryInfinite(id: string, enabled = true) {
  const tenant = useAuthStore((s) => s.activeTenant?.tenantId);
  const actor = useAuthStore((s) => s.user?.userId);
  const queryKey = useMemo(
    () => ['marketing-content-history-paged', tenant, actor, id],
    [tenant, actor, id],
  );
  const fetchPage = useCallback(
    ({ page, size, signal }: { page: number; size: number; signal: AbortSignal }) =>
      marketingApi.getContentHistory(id, signal, { page, size }),
    [id],
  );
  const query = useInfinitePageQuery({
    queryKey,
    fetchPage,
    getItemId: (item) => item.capturedAt,
    pageSize: 20,
    enabled: enabled && !!tenant && !!id,
  });
  const totalElements = query.data?.pages[0]?.totalElements ?? query.items.length;
  return { ...query, totalElements };
}

export function useSyncMarketingContent() {
  const client = useQueryClient();
  return useMutation({
    onMutate: () => {
      const state = useAuthStore.getState();
      return { tenant: state.activeTenant?.tenantId, actor: state.user?.userId };
    },
    mutationFn: (id: string) => marketingApi.syncContent(id),
    onSuccess: async (result: ManualSyncResult, id, scope) => {
      const key = detailKey(scope?.tenant, scope?.actor, id);
      await client.cancelQueries({ queryKey: key, exact: true });
      client.setQueryData<Detail>(key, old => old ? ({
        dto: { ...old.dto, nextManualSyncAt: result.nextManualSyncAt, serverTime: result.serverTime,
          ...(result.status === 'ACCEPTED' ? { syncStatus: 'PENDING', lastSyncError: null } : {}) }, receivedAt: Date.now(),
      }) : old);
    },
  });
}

export function useUpdateMarketingContent() {
  const client = useQueryClient();
  return useMutation({
    onMutate: () => {
      const state = useAuthStore.getState();
      return { tenant: state.activeTenant?.tenantId, actor: state.user?.userId };
    },
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof marketingApi.patchContent>[1];
    }) => marketingApi.patchContent(id, payload),
    onSuccess: async (dto: Record<string, any>, { id }, scope) => {
      const key = detailKey(scope?.tenant, scope?.actor, id);
      await client.cancelQueries({ queryKey: key, exact: true });
      client.setQueryData<Detail>(key, { dto, receivedAt: Date.now() });
      useMarketingStore.getState().cacheContent(dto);
      void useMarketingStore.getState().fetchContents();
    },
  });
}

export function useDeleteMarketingContent() {
  const client = useQueryClient();
  return useMutation({
    onMutate: () => {
      const state = useAuthStore.getState();
      return { tenant: state.activeTenant?.tenantId, actor: state.user?.userId };
    },
    mutationFn: (id: string) => marketingApi.deleteContent(id),
    onSuccess: async (_data, id, scope) => {
      const key = detailKey(scope?.tenant, scope?.actor, id);
      client.removeQueries({ queryKey: key, exact: true });
      void useMarketingStore.getState().fetchContents();
    },
  });
}
