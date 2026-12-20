import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Permission, useCan } from '@/features/authorization';
import { useWalletPerson, WalletTransactionStatusLabel, WalletTransactionTypeLabel } from '@/features/wallet';
import { useIsReadOnly } from '@/infrastructure/query/connectivity';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { AdminEmptyState } from '@/shared/ui/admin/AdministrationPrimitives';
import { WalletListSkeleton } from '@/features/wallet/components/WalletSkeletons';
import { SegmentedTabs, SurfaceCard, PrimaryActionButton } from '@/shared/ui/commerce/CommercePrimitives';
import { InfiniteListFooter } from '@/shared/ui/InfiniteListFooter';
import { ThemedText } from '@/shared/ui/ThemedText';
import { useToast } from '@/shared/ui/Toast';
import { formatVnd } from '@/shared/utils/currency';
import { Colors, Spacing } from '@/theme';

import { WalletTransactionDetailSheet } from '../components/WalletTransactionDetailSheet';
import type { WalletTransactionsScreenProps, TransactionFilter } from '../domain/wallet-transactions.types';
import { useWalletTransactions } from '../queries/walletTransactionQueries';

export function WalletTransactionsScreen({ studentCode, context = 'admin-student', initialFilter = 'all' }: WalletTransactionsScreenProps) {
  const canReadTransactions = useCan(Permission.WALLET_TRANSACTION_READ);
  const isReadOnly = useIsReadOnly();
  const [filter, setFilter] = useState<TransactionFilter>(initialFilter);
  const [selectedId, setSelectedId] = useState<string>();
  const person = useWalletPerson(studentCode, context);
  const transactions = useWalletTransactions(
    canReadTransactions ? person.data?.personId : undefined,
    filter === 'all' ? undefined : filter === 'credit' ? 'CREDIT' : 'DEBIT',
  );
  const toast = useToast();
  const refresh = async () => {
    try {
      if (!person.data) { if (person.personIdentifier) await person.refetch(); return; }
      await transactions.refreshFirstPage();
    } catch {
      toast.show({ message: 'Không thể làm mới lịch sử giao dịch.', variant: 'error' });
    }
  };
  const failed = person.isError || transactions.isError;
  const loading = person.isLoading || (Boolean(person.data) && transactions.isInitialLoading);

  return (
    <StackScreenLayout title="Lịch sử giao dịch" scrollEnabled={false} refreshEnabled={false}>
      <FlatList
        data={transactions.items}
        keyExtractor={(item) => item.walletTransactionId}
        contentContainerStyle={styles.content}
        alwaysBounceVertical
        refreshControl={<RefreshControl refreshing={transactions.isRefreshing || person.isRefetching} onRefresh={() => void refresh()} tintColor={Colors.light.primary} colors={[Colors.light.primary]} />}
        ListHeaderComponent={<SegmentedTabs value={filter} tabs={[{ value: 'all', label: 'Tất cả' }, { value: 'credit', label: 'Tiền vào' }, { value: 'debit', label: 'Tiền ra' }]} onChange={setFilter} />}
        ListEmptyComponent={loading ? <WalletListSkeleton count={4} /> : failed || !person.data ? (
          <View style={styles.state}>
            <AdminEmptyState message="Không thể tải lịch sử giao dịch." />
            <PrimaryActionButton title="Thử lại" disabled={isReadOnly} onPress={() => void refresh()} />
          </View>
        ) : <AdminEmptyState message="Chưa có giao dịch." />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${WalletTransactionTypeLabel[item.type]}, ${formatVnd(item.amount)}`} onPress={() => setSelectedId(item.walletTransactionId)} style={({ pressed }) => pressed && styles.pressed}>
            <SurfaceCard soft>
              <ThemedText type="featureLabel">{WalletTransactionTypeLabel[item.type]}</ThemedText>
              <ThemedText type="subtitle" style={{ color: item.direction === 'CREDIT' ? Colors.light.primary : Colors.light.text }}>{item.direction === 'CREDIT' ? '+' : '-'}{formatVnd(item.amount)}</ThemedText>
              <ThemedText type="bodySmall">{item.externalReference || 'Không có mã tham chiếu'}</ThemedText>
              <ThemedText type="bodySmall">{new Date(item.createdAt).toLocaleString('vi-VN')}</ThemedText>
              <ThemedText type="bodySmall">{WalletTransactionStatusLabel[item.status]}</ThemedText>
            </SurfaceCard>
          </Pressable>
        )}
        onEndReached={() => { if (person.data && !transactions.isRefreshing) void transactions.loadNextPage(); }}
        onEndReachedThreshold={0.3}
        ListFooterComponent={<InfiniteListFooter hasItems={transactions.items.length > 0} isLoading={transactions.isFetchingNextPage} isError={transactions.isLoadMoreError} onRetry={() => void transactions.retryNextPage()} />}
      />
      {selectedId ? <WalletTransactionDetailSheet key={selectedId} transactionId={selectedId} onClose={() => setSelectedId(undefined)} /> : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.threeAndHalf, paddingTop: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three },
  state: { gap: Spacing.three, alignItems: 'center' },
  pressed: { opacity: 0.75 },
});
