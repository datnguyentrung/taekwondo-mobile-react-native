export type TransactionFilter = 'all' | 'credit' | 'debit';

export type WalletTransactionsScreenProps = {
  studentCode?: string;
  context?: 'admin-student' | 'account';
  initialFilter?: TransactionFilter;
};
