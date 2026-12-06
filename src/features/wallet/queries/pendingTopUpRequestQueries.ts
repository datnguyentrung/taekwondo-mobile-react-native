import { useCallback, useMemo } from 'react';
import { useInfinitePageQuery } from '@/infrastructure/query/useInfinitePageQuery';
import { walletTopUpRequestApi } from '../api/walletTopUpRequestApi';
import { walletTopUpRequestKeys } from './walletTopUpRequestQueries';

export function usePendingTopUpRequests(personId?: string) {
  const queryKey = useMemo(() => [...walletTopUpRequestKeys.all, 'pending-person', personId], [personId]);
  const fetchPage = useCallback(({ page, size, signal }: { page: number; size: number; signal: AbortSignal }) =>
    walletTopUpRequestApi.listPendingForPerson(personId!, { page, size }, signal), [personId]);
  return useInfinitePageQuery({
    queryKey, fetchPage, enabled: Boolean(personId),
    getItemId: (item) => item.topUpRequestId,
  });
}
