import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useInfinitePageQuery } from '@/infrastructure/query/useInfinitePageQuery';
import type { WalletTransactionDirection } from '@/features/wallet';
import { walletTransactionApi } from '../api/walletTransactionApi';

export function useWalletTransactions(personId?: string, direction?: WalletTransactionDirection) {
  const queryKey = useMemo(() => ['wallet-transactions', 'person', personId, direction], [personId, direction]);
  const fetchPage = useCallback(({ page, size, signal }: { page: number; size: number; signal: AbortSignal }) =>
    walletTransactionApi.list({ personId: personId!, direction, page, size, sort: ['createdAt,desc', 'walletTransactionId,desc'] }, signal), [personId, direction]);
  return useInfinitePageQuery({
    queryKey, fetchPage, enabled: Boolean(personId),
    getItemId: (item) => item.walletTransactionId,
  });
}

export function useWalletTransaction(id?: string) {
  return useQuery({
    queryKey: ['wallet-transactions', 'detail', id],
    queryFn: () => walletTransactionApi.get(id!),
    enabled: Boolean(id),
  });
}
