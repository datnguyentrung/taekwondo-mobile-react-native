import { StyleSheet, View } from 'react-native';

import { WalletTransactionDirectionLabel, WalletTransactionStatusLabel, WalletTransactionTypeLabel } from '@/features/wallet';
import { useScreenRefresh } from '@/infrastructure/query/useScreenRefresh';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { AdminEmptyState, AdminLoadingState } from '@/shared/ui/admin/AdministrationPrimitives';
import { InfoRow, PrimaryActionButton } from '@/shared/ui/commerce/CommercePrimitives';
import { ThemedText } from '@/shared/ui/ThemedText';
import { formatVnd } from '@/shared/utils/currency';
import { Spacing } from '@/theme';
import { useWalletTransaction } from '../queries/walletTransactionQueries';

export function WalletTransactionDetailSheet({ transactionId, onClose }: { transactionId: string; onClose: () => void }) {
  const query = useWalletTransaction(transactionId);
  const { refreshing, onRefresh } = useScreenRefresh([query]);
  const transaction = query.data;
  return (
    <BottomSheetWindow visible title="Chi tiết giao dịch" onClose={onClose} keyboardAware={false} refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.content}>
        {query.isLoading ? <AdminLoadingState /> : query.isError || !transaction ? <>
          <AdminEmptyState message="Không thể tải chi tiết giao dịch." />
          <PrimaryActionButton title="Thử lại" onPress={() => void query.refetch()} />
        </> : <>
          <InfoRow label="Mã giao dịch" value={transaction.walletTransactionId} />
          <InfoRow label="Người sở hữu ví" value={transaction.wallet.person.fullName} />
          <InfoRow label="Loại giao dịch" value={WalletTransactionTypeLabel[transaction.type]} />
          <InfoRow label="Chiều giao dịch" value={WalletTransactionDirectionLabel[transaction.direction]} />
          <InfoRow label="Số tiền" value={formatVnd(transaction.amount)} />
          <InfoRow label="Số dư trước" value={formatVnd(transaction.balanceBefore)} />
          <InfoRow label="Số dư sau" value={formatVnd(transaction.balanceAfter)} />
          <InfoRow label="Trạng thái" value={WalletTransactionStatusLabel[transaction.status]} />
          <InfoRow label="Ngày tạo" value={new Date(transaction.createdAt).toLocaleString('vi-VN')} />
          <InfoRow label="Ngày duyệt" value={transaction.reviewedAt ? new Date(transaction.reviewedAt).toLocaleString('vi-VN') : 'Chưa duyệt'} />
          <InfoRow label="Tham chiếu" value={transaction.externalReference || 'Không có'} />
          <ThemedText type="featureLabel">Ghi chú</ThemedText>
          <ThemedText type="bodySmall">{transaction.note || 'Không có'}</ThemedText>
        </>}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({ content: { paddingTop: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three } });
