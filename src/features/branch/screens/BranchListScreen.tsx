import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { Permission, useCan } from '@/features/authorization';
import { getApiErrorMessage } from '@/infrastructure/http/httpError';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { SkeletonCardList } from '@/shared/ui/SkeletonCardList';
import { ThemedText } from '@/shared/ui/ThemedText';
import { useToast } from '@/shared/ui/Toast';
import {
  AdminAddIconButton,
  AdminButton,
  AdminCard,
  AdminSearchField,
} from '@/shared/ui/admin/AdministrationPrimitives';
import { Colors } from '@/theme';
import type { BranchCreateRequest, BranchSimpleResponse } from '../api/branch.dto';
import { BranchFormSheet } from '../components/BranchFormSheet';
import { BranchListCard } from '../components/BranchListCard';
import {
  BranchStatusLabel,
  type BranchStatus,
} from '../constants/branch.constants';
import { filterBranches } from '../domain/branch.domain';
import { useBranches, useCreateBranch } from '../queries/branchQueries';

const BRANCH_STATUS_TABS: readonly { value: BranchStatus; label: string }[] = [
  { value: 'OPERATING', label: BranchStatusLabel.OPERATING },
  { value: 'MAINTENANCE', label: BranchStatusLabel.MAINTENANCE },
  { value: 'CLOSED', label: BranchStatusLabel.CLOSED },
];

/**
 * Displays the searchable list of branches with creation support.
 */
export function BranchListScreen() {
  const router = useRouter();
  const toast = useToast();
  const canCreate = useCan(Permission.BRANCH_CREATE);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<BranchStatus>('OPERATING');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const branchesQuery = useBranches();
  const createBranch = useCreateBranch();

  const branches = branchesQuery.data?.content ?? [];
  const filteredBranches = useMemo(
    () => filterBranches(branches, search, statusFilter),
    [branches, search, statusFilter],
  );

  const handleOpenDetail = (branch: BranchSimpleResponse) => {
    router.push(
      `/branches/${branch.branchId}?name=${encodeURIComponent(branch.name)}` as Href,
    );
  };

  const handleCreate = async (request: BranchCreateRequest) => {
    try {
      const created = await createBranch.mutateAsync(request);
      setIsCreateOpen(false);
      toast.show({ message: 'Tạo cơ sở thành công', variant: 'success' });
      router.push(
        `/branches/${created.branchId}?name=${encodeURIComponent(created.name)}` as Href,
      );
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, 'Không thể tạo cơ sở. Vui lòng thử lại.'),
        variant: 'error',
      });
    }
  };

  const renderItem = ({ item }: { item: BranchSimpleResponse }) => (
    <BranchListCard branch={item} onPress={() => handleOpenDetail(item)} />
  );

  return (
    <>
      <StackScreenLayout title="Danh sách cơ sở" scrollEnabled={false}>
        <FlatList
          data={branchesQuery.isError || branchesQuery.isPending ? [] : filteredBranches}
          keyExtractor={(item) => String(item.branchId)}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={branchesQuery.isRefetching}
              onRefresh={() => void branchesQuery.refetch()}
              tintColor={Colors.light.primary}
              colors={[Colors.light.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.toolbar}>
              <SegmentedControl<BranchStatus>
                value={statusFilter}
                onChange={setStatusFilter}
                options={BRANCH_STATUS_TABS}
              />
              <View style={styles.searchRow}>
                <View style={styles.searchFieldWrap}>
                  <AdminSearchField
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Tìm tên cơ sở, địa chỉ, hotline..."
                  />
                </View>
                {canCreate ? (
                  <AdminAddIconButton
                    accessibilityLabel="Thêm cơ sở"
                    onPress={() => setIsCreateOpen(true)}
                  />
                ) : null}
              </View>
            </View>
          }
          renderItem={renderItem}
          ListEmptyComponent={
            branchesQuery.isPending ? (
              <SkeletonCardList variant="branch" count={4} />
            ) : branchesQuery.isError ? (
              <AdminCard style={styles.errorCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Không thể tải danh sách cơ sở. Vui lòng thử lại.
                </ThemedText>
                <AdminButton
                  label="Thử lại"
                  variant="secondary"
                  onPress={() => void branchesQuery.refetch()}
                />
              </AdminCard>
            ) : branches.length === 0 ? (
              <AdminCard style={styles.emptyCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Chưa có cơ sở nào
                </ThemedText>
                {canCreate ? (
                  <AdminButton requiresNetwork
                    label="Thêm cơ sở"
                    variant="primary"
                    onPress={() => setIsCreateOpen(true)}
                  />
                ) : null}
              </AdminCard>
            ) : (
              <AdminCard style={styles.emptyCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  {search.trim()
                    ? 'Không tìm thấy cơ sở phù hợp'
                    : `Không có cơ sở nào ở trạng thái "${BranchStatusLabel[statusFilter]}"`}
                </ThemedText>
                {search.trim() ? (
                  <AdminButton
                    label="Xóa từ khóa"
                    variant="secondary"
                    onPress={() => setSearch('')}
                  />
                ) : null}
              </AdminCard>
            )
          }
        />
      </StackScreenLayout>

      <BranchFormSheet
        visible={isCreateOpen}
        submitting={createBranch.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  toolbar: {
    gap: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchFieldWrap: {
    flex: 1,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  errorCard: {
    gap: 12,
  },
  errorText: {
    color: Colors.light.textSecondary,
  },
});
