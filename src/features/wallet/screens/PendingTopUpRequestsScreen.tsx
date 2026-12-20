import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Permission, useCanAny } from '@/features/authorization';
import { useIsReadOnly } from '@/infrastructure/query/connectivity';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { AdminEmptyState } from '@/shared/ui/admin/AdministrationPrimitives';
import { WalletListSkeleton } from '@/features/wallet/components/WalletSkeletons';
import { PrimaryActionButton, SurfaceCard } from '@/shared/ui/commerce/CommercePrimitives';
import { InfiniteListFooter } from '@/shared/ui/InfiniteListFooter';
import { ThemedText } from '@/shared/ui/ThemedText';
import { useToast } from '@/shared/ui/Toast';
import { formatVnd } from '@/shared/utils/currency';
import { Colors, Spacing } from '@/theme';

import { TopUpRequestDetailSheet } from '../components/TopUpRequestDetailSheet';
import { useWalletPerson } from '../hooks/useWalletPerson';
import { usePendingTopUpRequests } from '../queries/pendingTopUpRequestQueries';

export function PendingTopUpRequestsScreen({ studentCode, context = 'admin-student' }: { studentCode?: string; context?: 'account' | 'admin-student' }) {
  const canReadPending = useCanAny([
    Permission.WALLET_TOP_UP_REQUEST_READ,
    Permission.WALLET_TOP_UP_REVIEW,
  ]);
  const isReadOnly = useIsReadOnly();
  const person = useWalletPerson(studentCode, context);
  const requests = usePendingTopUpRequests(canReadPending ? person.data?.personId : undefined);
  const [selectedId, setSelectedId] = useState<string>();
  const toast = useToast();
  const refresh = async () => {
    try {
      if (!person.data) { if (person.personIdentifier) await person.refetch(); return; }
      await requests.refreshFirstPage();
    } catch {
      toast.show({ message: 'Không thể làm mới yêu cầu chờ duyệt.', variant: 'error' });
    }
  };
  const loading = person.isLoading || (Boolean(person.data) && requests.isInitialLoading);
  const failed = person.isError || requests.isError;
  return (
    <StackScreenLayout title="Yêu cầu chờ duyệt" scrollEnabled={false} refreshEnabled={false}>
      <FlatList
        data={requests.items}
        keyExtractor={(item) => item.topUpRequestId}
        contentContainerStyle={styles.content}
        alwaysBounceVertical
        refreshControl={<RefreshControl refreshing={requests.isRefreshing || person.isRefetching} onRefresh={() => void refresh()} tintColor={Colors.light.primary} colors={[Colors.light.primary]} />}
        ListEmptyComponent={loading ? <WalletListSkeleton count={4} /> : failed || !person.data ? <View style={styles.state}>
          <AdminEmptyState message="Không thể tải yêu cầu chờ duyệt." />
          <PrimaryActionButton title="Thử lại" disabled={isReadOnly} onPress={() => void refresh()} />
        </View> : <AdminEmptyState message="Không có yêu cầu đang chờ duyệt." />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" accessibilityLabel={`Xem yêu cầu nạp ${formatVnd(item.amount)}`} onPress={() => setSelectedId(item.topUpRequestId)} style={({ pressed }) => pressed && styles.pressed}>
            <SurfaceCard soft>
              <ThemedText type="featureLabel">Yêu cầu nạp tiền</ThemedText>
              <ThemedText type="subtitle" style={styles.primary}>{formatVnd(item.amount)}</ThemedText>
              <ThemedText type="bodySmall">{new Date(item.submittedAt || item.createdAt).toLocaleString('vi-VN')}</ThemedText>
              <ThemedText type="bodySmall">Chờ duyệt</ThemedText>
              {item.note ? <ThemedText type="bodySmall" numberOfLines={2}>{item.note}</ThemedText> : null}
            </SurfaceCard>
          </Pressable>
        )}
        onEndReached={() => { if (person.data && !requests.isRefreshing) void requests.loadNextPage(); }}
        onEndReachedThreshold={0.3}
        ListFooterComponent={<InfiniteListFooter hasItems={requests.items.length > 0} isLoading={requests.isFetchingNextPage} isError={requests.isLoadMoreError} onRetry={() => void requests.retryNextPage()} />}
      />
      {selectedId ? <TopUpRequestDetailSheet key={selectedId} requestId={selectedId} onClose={() => setSelectedId(undefined)} /> : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.threeAndHalf, paddingTop: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three },
  state: { gap: Spacing.three, alignItems: 'center' },
  primary: { color: Colors.light.primary },
  pressed: { opacity: 0.75 },
});
