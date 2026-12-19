import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import {
  AdminCard,
  AdminEmptyState,
} from '@/shared/ui/admin/AdministrationPrimitives';
import { LeaveRequestListSkeleton } from '../components/LeaveRequestSkeletons';
import { InfiniteListFooter } from '@/shared/ui/InfiniteListFooter';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, radii } from '@/theme';
import type { LeaveRequestSimpleResponse } from '../api/leave-request.dto';
import { LeaveRequestCard } from '../components/LeaveRequestCard';
import { LeaveRequestReviewSheet } from '../components/LeaveRequestReviewSheet';
import {
  ADMIN_LEAVE_TABS,
  getAdminEmptyCopy,
  getAdminTabSummary,
  type AdminLeaveTab,
} from '../domain/adminLeaveRequest';
import {
  prefetchAdminLeaveRequests,
  useAdminLeaveRequests,
  useLeaveRequestPendingCount,
} from '../queries/leaveRequestQueries';

export function AdminLeaveRequestsScreen() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const canReviewPermission = useCan(Permission.LEAVE_REQUEST_REVIEW);
  const isAdminRole = Boolean(
    user?.roles.some((role) => role === 'SUPER_ADMIN' || role === 'SYSTEM_ADMIN'),
  );
  const canReview = canReviewPermission || isAdminRole;

  const [activeTab, setActiveTab] = useState<AdminLeaveTab>('PENDING');
  const [selectedItem, setSelectedItem] = useState<LeaveRequestSimpleResponse>();
  const flatListRef = useRef<FlatList<LeaveRequestSimpleResponse>>(null);
  const scrollOffsetsRef = useRef<Record<AdminLeaveTab, number>>({
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
    ALL: 0,
  });

  const statusFilter = activeTab === 'ALL' ? undefined : activeTab;
  const listQuery = useAdminLeaveRequests(statusFilter, canReview);
  const pendingCountQuery = useLeaveRequestPendingCount(canReview);

  // Selective prefetching: warm the first page of APPROVED after PENDING succeeds.
  useEffect(() => {
    if (!canReview || activeTab !== 'PENDING' || !listQuery.isSuccess) return;
    void prefetchAdminLeaveRequests(queryClient, 'APPROVED');
  }, [activeTab, canReview, listQuery.isSuccess, queryClient]);

  const pendingCount = pendingCountQuery.data?.pendingCount ?? 0;

  const tabOptions = useMemo(
    () =>
      ADMIN_LEAVE_TABS.map((tab) =>
        tab.value === 'PENDING' ? { ...tab, badge: pendingCount } : tab,
      ),
    [pendingCount],
  );

  const handleTabChange = useCallback((nextTab: AdminLeaveTab) => {
    setActiveTab(nextTab);
    const savedOffset = scrollOffsetsRef.current[nextTab] ?? 0;
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToOffset({ offset: savedOffset, animated: false });
    });
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetsRef.current[activeTab] = event.nativeEvent.contentOffset.y;
    },
    [activeTab],
  );

  const handleRefresh = useCallback(() => {
    if (activeTab === 'PENDING') {
      void Promise.all([
        listQuery.refreshFirstPage(),
        pendingCountQuery.refetch(),
      ]);
      return;
    }
    void listQuery.refreshFirstPage();
  }, [activeTab, listQuery, pendingCountQuery]);

  const handleAlreadyProcessed = useCallback(() => {
    void listQuery.refreshFirstPage();
    void pendingCountQuery.refetch();
  }, [listQuery, pendingCountQuery]);

  if (!canReview) {
    return (
      <StackScreenLayout title="Duyệt đơn xin nghỉ">
        <View style={styles.deniedWrap}>
          <AdminEmptyState message="Bạn không có quyền xét duyệt đơn xin nghỉ." />
        </View>
      </StackScreenLayout>
    );
  }

  const emptyCopy = getAdminEmptyCopy(activeTab);
  const summaryText = getAdminTabSummary(
    activeTab,
    listQuery.totalElements || listQuery.items.length,
  );

  return (
    <>
      <StackScreenLayout
        title="Duyệt đơn xin nghỉ"
        scrollEnabled={false}
        refreshEnabled={false}
      >
        <FlatList
          ref={flatListRef}
          data={listQuery.items}
          keyExtractor={(item) => item.leaveRequestId}
          renderItem={({ item }) => (
            <LeaveRequestCard item={item} onPress={setSelectedItem} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onEndReachedThreshold={0.4}
          onEndReached={() => void listQuery.loadNextPage()}
          refreshControl={
            <RefreshControl
              refreshing={listQuery.isRefreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.light.primary}
              colors={[Colors.light.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <SegmentedControl
                options={tabOptions}
                value={activeTab}
                onChange={handleTabChange}
                style={styles.segmentedControl}
              />
              <ThemedText type="bodySmall" style={styles.summaryText}>
                {summaryText}
              </ThemedText>
            </View>
          }
          ListEmptyComponent={
            listQuery.isInitialLoading ? (
              <LeaveRequestListSkeleton count={4} />
            ) : listQuery.isError ? (
              <AdminCard style={styles.errorCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Không thể tải danh sách đơn xin nghỉ.
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  onPress={handleRefresh}
                  style={styles.retryButton}
                >
                  <ThemedText type="action" style={styles.retryText}>
                    Thử lại
                  </ThemedText>
                </Pressable>
              </AdminCard>
            ) : (
              <AdminEmptyState message={`${emptyCopy.title}. ${emptyCopy.subtitle}`} />
            )
          }
          ListFooterComponent={
            <InfiniteListFooter
              hasItems={listQuery.items.length > 0}
              isLoading={listQuery.isFetchingNextPage}
              isError={listQuery.isLoadMoreError}
              onRetry={() => void listQuery.retryNextPage()}
            />
          }
        />
      </StackScreenLayout>

      <LeaveRequestReviewSheet
        item={selectedItem}
        onClose={() => setSelectedItem(undefined)}
        onAlreadyProcessed={handleAlreadyProcessed}
      />
    </>
  );
}

const styles = StyleSheet.create({
  deniedWrap: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  listContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  listHeader: {
    gap: 8,
  },
  segmentedControl: {
    marginVertical: 0,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  errorCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  errorText: {
    color: Colors.light.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 9,
    backgroundColor: Colors.light.primary,
  },
  retryText: {
    color: Colors.light.surface,
  },
});
