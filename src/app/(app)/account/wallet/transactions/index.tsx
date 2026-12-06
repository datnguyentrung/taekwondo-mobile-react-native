import { useLocalSearchParams } from 'expo-router';

import type { TransactionFilter } from '@/features/wallet-transaction';
import { WalletTransactionsScreen } from '@/features/wallet-transaction';

export default function AccountWalletTransactionsRoute() {
  const { transactionFilter } = useLocalSearchParams<{ transactionFilter?: TransactionFilter }>();
  return (
    <WalletTransactionsScreen
      context="account"
      initialFilter={transactionFilter ?? 'all'}
    />
  );
}
