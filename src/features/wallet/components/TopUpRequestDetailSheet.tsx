import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useScreenRefresh } from '@/infrastructure/query/useScreenRefresh';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { AdminEmptyState, AdminLoadingState } from '@/shared/ui/admin/AdministrationPrimitives';
import { InfoRow, PrimaryActionButton } from '@/shared/ui/commerce/CommercePrimitives';
import { ThemedText } from '@/shared/ui/ThemedText';
import { formatVnd } from '@/shared/utils/currency';
import { Spacing } from '@/theme';

import { WalletTopUpRequestStatusLabel } from '../constants/top-up-request.constants';
import { useTopUpProofUrl, useTopUpRequest } from '../queries/walletTopUpRequestQueries';

export function TopUpRequestDetailSheet({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const query = useTopUpRequest(requestId);
  const request = query.data;
  const proof = useTopUpProofUrl(requestId, Boolean(request?.proofAttached));
  const { refreshing, onRefresh } = useScreenRefresh(request?.proofAttached ? [query, proof] : [query]);
  return (
    <BottomSheetWindow visible title="Chi tiết yêu cầu nạp tiền" keyboardAware={false} onClose={onClose} refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.content}>
        {query.isLoading ? <AdminLoadingState /> : query.isError || !request ? <>
          <AdminEmptyState message="Không thể tải chi tiết yêu cầu." />
          <PrimaryActionButton title="Thử lại" onPress={() => void query.refetch()} />
        </> : <>
          <InfoRow label="Mã yêu cầu" value={request.topUpRequestId} />
          <InfoRow label="Học viên" value={request.studentName} />
          <InfoRow label="Mã học viên" value={request.personCode || 'Chưa có'} />
          <InfoRow label="Số tiền" value={formatVnd(request.amount)} />
          <InfoRow label="Trạng thái" value={WalletTopUpRequestStatusLabel[request.status]} />
          <InfoRow label="Ngày tạo" value={new Date(request.createdAt).toLocaleString('vi-VN')} />
          <InfoRow label="Ngày gửi" value={request.submittedAt ? new Date(request.submittedAt).toLocaleString('vi-VN') : 'Chưa gửi'} />
          {request.reviewedAt ? <InfoRow label="Ngày duyệt" value={new Date(request.reviewedAt).toLocaleString('vi-VN')} /> : null}
          <ThemedText type="featureLabel">Ghi chú</ThemedText>
          <ThemedText type="bodySmall">{request.note || 'Không có'}</ThemedText>
          {request.rejectionReason ? <>
            <ThemedText type="featureLabel">Lý do từ chối</ThemedText>
            <ThemedText type="bodySmall">{request.rejectionReason}</ThemedText>
          </> : null}
          <ThemedText type="featureLabel">Ảnh chứng từ</ThemedText>
          {request.proofAttached ? <>
            {proof.isLoading ? <AdminLoadingState /> : null}
            {proof.data?.url ? <Image source={{ uri: proof.data.url }} contentFit="contain" style={styles.proof} accessibilityLabel="Ảnh chứng từ chuyển khoản" /> : null}
            {proof.isError ? <PrimaryActionButton title="Tải lại ảnh chứng từ" onPress={() => void proof.refetch()} /> : null}
          </> : <ThemedText type="bodySmall">Chưa có chứng từ</ThemedText>}
        </>}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three },
  proof: { width: '100%', aspectRatio: 1 },
});
