import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { PageResponse } from "@/infrastructure/http/pagination.types";

import { MOBILE_LIST_PAGE_SIZE } from "./infiniteList.config";
import { getCachePolicy } from "./cachePolicy";
import {
  useQueryCacheHydration,
  useQueryCacheTarget,
  type QueryPersistence,
} from "./persistedQuery";
import { getCacheEpoch, writeQueryCache } from "./queryCacheStore";

export type InfinitePageFetcher<TItem> = (input: {
  page: number;
  size: number;
  signal: AbortSignal;
}) => Promise<PageResponse<TItem>>;

export type InfinitePageQueryOptions<TItem> = {
  queryKey: QueryKey;
  fetchPage: InfinitePageFetcher<TItem>;
  getItemId: (item: TItem) => string | number;
  enabled?: boolean;
  pageSize?: number;
  staleTime?: number;
  gcTime?: number;
  /** Persist the first page to SQLite. Omit for memory-only lists. */
  persistence?: QueryPersistence;
};

/**
 * Pagination transport/state seam. Screens own their FlatList and rendering;
 * this hook owns page metadata, deduplication, SQLite SWR hydration, and request sequencing.
 */
export function useInfinitePageQuery<TItem>({
  queryKey,
  fetchPage,
  getItemId,
  enabled = true,
  pageSize = MOBILE_LIST_PAGE_SIZE,
  staleTime,
  gcTime,
  persistence,
}: InfinitePageQueryOptions<TItem>) {
  const queryClient = useQueryClient();
  const nextPagePromise = useRef<Promise<unknown> | null>(null);
  const refreshController = useRef<AbortController | null>(null);
  const [isRefreshingFirstPage, setIsRefreshingFirstPage] = useState(false);

  const target = useQueryCacheTarget(queryKey, persistence);
  const policy = persistence ? getCachePolicy(persistence.policy) : null;
  const { isHydrating } = useQueryCacheHydration<
    InfiniteData<PageResponse<TItem>, number>
  >({ queryKey, target, enabled });

  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const page = Number(pageParam);
      const epoch = getCacheEpoch();
      const response = await fetchPage({ page, size: pageSize, signal });
      if (page === 0 && target) {
        void writeQueryCache<InfiniteData<PageResponse<TItem>, number>>(target, {
          pages: [response],
          pageParams: [0],
        }, epoch);
      }
      return response;
    },
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.pageNumber + 1,
    enabled,
    staleTime: staleTime ?? policy?.staleTime,
    gcTime: gcTime ?? policy?.gcTime,
  });

  useEffect(
    () => () => {
      refreshController.current?.abort();
    },
    [queryKey],
  );

  const items = useMemo(() => {
    const seen = new Set<string | number>();
    return (query.data?.pages.flatMap((page) => page.content) ?? []).filter(
      (item) => {
        const id = getItemId(item);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      },
    );
  }, [getItemId, query.data]);

  const loadNextPage = useCallback(async () => {
    if (!query.hasNextPage || query.isFetchingNextPage || nextPagePromise.current) {
      return;
    }

    const request = query.fetchNextPage();
    nextPagePromise.current = request;
    try {
      await request;
    } finally {
      nextPagePromise.current = null;
    }
  }, [query.fetchNextPage, query.hasNextPage, query.isFetchingNextPage]);

  const refreshFirstPage = useCallback(async () => {
    refreshController.current?.abort();
    const controller = new AbortController();
    refreshController.current = controller;
    setIsRefreshingFirstPage(true);

    try {
      await queryClient.cancelQueries({ queryKey, exact: true });
      const epoch = getCacheEpoch();
      const firstPage = await fetchPage({
        page: 0,
        size: pageSize,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const nextData: InfiniteData<PageResponse<TItem>, number> = {
        pages: [firstPage],
        pageParams: [0],
      };
      queryClient.setQueryData<InfiniteData<PageResponse<TItem>, number>>(
        queryKey,
        nextData,
      );
      if (target) void writeQueryCache(target, nextData, epoch);
    } finally {
      if (refreshController.current === controller) {
        refreshController.current = null;
        setIsRefreshingFirstPage(false);
      }
    }
  }, [fetchPage, pageSize, queryClient, queryKey, target]);

  const hasData = Boolean(query.data);

  return {
    ...query,
    items,
    hasData,
    totalElements: query.data?.pages[0]?.totalElements ?? 0,
    isInitialLoading:
      (query.isPending || isHydrating) && !query.data && query.fetchStatus !== "paused",
    isOfflineWithoutData: !query.data && !isHydrating && query.fetchStatus === "paused",
    isBackgroundFetching: Boolean(
      query.data &&
        query.isFetching &&
        !isRefreshingFirstPage &&
        !query.isFetchingNextPage,
    ),
    isRefreshing: isRefreshingFirstPage,
    isLoadMoreError: query.isFetchNextPageError,
    loadNextPage,
    retryNextPage: loadNextPage,
    refreshFirstPage,
  };
}
