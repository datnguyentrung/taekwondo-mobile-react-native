import { useLocalSearchParams } from 'expo-router';

import type { TransactionFilter } from '@/features/wallet-transaction';
import { WalletTransactionsScreen } from '@/features/wallet-transaction';

export default function StudentWalletTransactionsRoute() {
  const { studentCode, transactionFilter } = useLocalSearchParams<{
    studentCode?: string;
    transactionFilter?: TransactionFilter;
  }>();
  return (
    <WalletTransactionsScreen
      context="admin-student"
      studentCode={studentCode}
      initialFilter={transactionFilter ?? 'all'}
    />
  );
}
