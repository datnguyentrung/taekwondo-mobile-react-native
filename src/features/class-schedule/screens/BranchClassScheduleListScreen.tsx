import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import {
  PostUpdateSuggestionCard,
  buildPostUpdateSuggestion,
  capIds,
  classScheduleTarget,
  diffFields,
  openAnnouncementComposer,
  useAnnouncementLimits,
  useAnnouncementTargetAccess,
  usePostUpdateSuggestion,
} from '@/features/announcement';
import { Permission, useCan } from '@/features/authorization';
import { getApiErrorMessage } from '@/infrastructure/http/httpError';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { CancellableLoadingOverlay } from '@/shared/ui/CancellableLoadingOverlay';
import { ConfirmationDialog } from '@/shared/ui/ConfirmationDialog';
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
import type {
  ClassScheduleCreateRequest,
  ClassScheduleResponse,
} from '../api/class-schedule.dto';
import { BranchClassScheduleCard } from '../components/BranchClassScheduleCard';
import { BranchClassScheduleFormSheet } from '../components/BranchClassScheduleFormSheet';
import { ScheduleLocationLabel, WeekdayLabel } from '../constants/class-schedule.constants';
import {
  filterBranchClassSchedules,
  formatScheduleTime,
} from '../domain/branchClassSchedule.domain';
import {
  useBranchClassSchedules,
  useCreateClassSchedule,
  useDeleteClassSchedule,
  useUpdateClassSchedule,
} from '../queries/classScheduleQueries';

export interface BranchClassScheduleListScreenProps {
  branchId: number;
  branchName?: string;
}

/**
 * Displays the searchable list of class schedules for a specific branch.
 */
export function BranchClassScheduleListScreen({
  branchId,
  branchName,
}: BranchClassScheduleListScreenProps) {
  const toast = useToast();
  const canCreate = useCan(Permission.CLASS_SCHEDULE_CREATE);
  const canUpdate = useCan(Permission.CLASS_SCHEDULE_UPDATE);
  const canDelete = useCan(Permission.CLASS_SCHEDULE_DELETE);

  const schedulesQuery = useBranchClassSchedules(branchId);
  const createSchedule = useCreateClassSchedule();
  const updateSchedule = useUpdateClassSchedule();
  const deleteSchedule = useDeleteClassSchedule();

  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ClassScheduleResponse>();
  const [scheduleToDelete, setScheduleToDelete] = useState<ClassScheduleResponse>();
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteAbortRef = useRef<AbortController | null>(null);

  const schedules = useMemo(
    () => schedulesQuery.data?.content ?? [],
    [schedulesQuery.data?.content],
  );
  const { suggestion, suggest, dismiss } = usePostUpdateSuggestion();
  const { maxTargets } = useAnnouncementLimits();

  // ONE batched validate for the branch's class schedules (bounded by maxTargets).
  const validateRefs = useMemo(
    () =>
      capIds(
        schedules.map((item) => item.scheduleId),
        maxTargets,
      ).map((id) => ({ type: 'CLASS_SCHEDULE' as const, id })),
    [schedules, maxTargets],
  );
  const announcementAccess = useAnnouncementTargetAccess(validateRefs);
  const allowedScheduleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const [, item] of announcementAccess.byTarget) {
      if (item.allowed && item.canSend && item.id) ids.add(item.id);
    }
    return ids;
  }, [announcementAccess.byTarget]);

  const targetOf = (schedule: ClassScheduleResponse) =>
    classScheduleTarget({
      classScheduleId: schedule.scheduleId,
      weekday: schedule.weekday,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      branchName: schedule.branch?.name ?? branchName,
    });

  const filteredSchedules = useMemo(
    () => filterBranchClassSchedules(schedules, search),
    [schedules, search],
  );

  const handleCreate = async (request: ClassScheduleCreateRequest) => {
    try {
      await createSchedule.mutateAsync(request);
      setIsCreateOpen(false);
      toast.show({ message: 'Tạo khung giờ học thành công', variant: 'success' });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, 'Không thể tạo khung giờ học.'),
        variant: 'error',
      });
    }
  };

  const handleUpdate = async (request: ClassScheduleCreateRequest) => {
    if (!editingSchedule) return;
    const before = editingSchedule;
    try {
      await updateSchedule.mutateAsync({
        scheduleId: editingSchedule.scheduleId,
        request,
      });
      setEditingSchedule(undefined);
      suggest(
        buildPostUpdateSuggestion({
          sourceScreen: 'branch-class-schedule-list',
          entityLabel: 'khung giờ học',
          entityName: `${WeekdayLabel[request.weekday] ?? request.weekday} ${formatScheduleTime(request.startTime)}-${formatScheduleTime(request.endTime)}`,
          target: targetOf({ ...before, weekday: request.weekday, startTime: request.startTime, endTime: request.endTime }),
          changes: diffFields([
            { label: 'Thứ', before: WeekdayLabel[before.weekday] ?? before.weekday, after: WeekdayLabel[request.weekday] ?? request.weekday },
            { label: 'Giờ bắt đầu', before: formatScheduleTime(before.startTime), after: formatScheduleTime(request.startTime) },
            { label: 'Giờ kết thúc', before: formatScheduleTime(before.endTime), after: formatScheduleTime(request.endTime) },
            { label: 'Địa điểm', before: before.location ? ScheduleLocationLabel[before.location] : null, after: request.location ? ScheduleLocationLabel[request.location] : null },
            { label: 'Trạng thái', before: before.status === 'ACTIVE' ? 'Đang mở' : 'Tạm dừng', after: request.status === 'ACTIVE' ? 'Đang mở' : 'Tạm dừng' },
          ]),
        }),
      );
      toast.show({ message: 'Cập nhật khung giờ học thành công', variant: 'success' });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, 'Không thể cập nhật khung giờ học.'),
        variant: 'error',
      });
    }
  };

  const handleCancelDelete = useCallback(() => {
    deleteAbortRef.current?.abort();
    deleteAbortRef.current = null;
    setIsDeleting(false);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!scheduleToDelete) return;
    const target = scheduleToDelete;
    setScheduleToDelete(undefined);
    setEditingSchedule(undefined);
    setIsDeleting(true);

    const controller = new AbortController();
    deleteAbortRef.current = controller;

    try {
      await deleteSchedule.mutateAsync({
        scheduleId: target.scheduleId,
        branchId,
        signal: controller.signal,
      });
      toast.show({ message: 'Đã xóa khung giờ học', variant: 'success' });
    } catch (error) {
      if ((error as { name?: string })?.name !== 'AbortError') {
        toast.show({
          message: getApiErrorMessage(error, 'Không thể xóa khung giờ học.'),
          variant: 'error',
        });
      }
    } finally {
      deleteAbortRef.current = null;
      setIsDeleting(false);
    }
  }, [branchId, deleteSchedule, scheduleToDelete, toast]);

  const renderItem = ({ item }: { item: ClassScheduleResponse }) => (
    <BranchClassScheduleCard
      schedule={item}
      onPress={canUpdate ? () => setEditingSchedule(item) : undefined}
      onAnnouncePress={
        allowedScheduleIds.has(item.scheduleId)
          ? () =>
              openAnnouncementComposer({
                sourceScreen: 'branch-class-schedule-list',
                mode: 'CONTEXTUAL',
                initialTargets: [targetOf(item)],
                lockTargets: true,
              })
          : undefined
      }
    />
  );

  return (
    <>
      <StackScreenLayout title="Khung giờ học" scrollEnabled={false}>
        <FlatList
          data={
            schedulesQuery.isError || schedulesQuery.isPending
              ? []
              : filteredSchedules
          }
          keyExtractor={(item) => item.scheduleId}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={schedulesQuery.isRefetching}
              onRefresh={() => void schedulesQuery.refetch()}
              tintColor={Colors.light.primary}
              colors={[Colors.light.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.toolbar}>
              <PostUpdateSuggestionCard suggestion={suggestion} onDismiss={dismiss} />
              {branchName ? (
                <ThemedText type="bodySmall" style={styles.branchSubtitle}>
                  Cơ sở: {branchName}
                </ThemedText>
              ) : null}
              <View style={styles.searchRow}>
                <View style={styles.searchFieldWrap}>
                  <AdminSearchField
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Tìm thứ, khung giờ, địa điểm..."
                  />
                </View>
                {canCreate ? (
                  <AdminAddIconButton
                    accessibilityLabel="Thêm khung giờ học"
                    onPress={() => setIsCreateOpen(true)}
                  />
                ) : null}
              </View>
            </View>
          }
          renderItem={renderItem}
          ListEmptyComponent={
            schedulesQuery.isPending ? (
              <SkeletonCardList variant="schedule" count={4} />
            ) : schedulesQuery.isError ? (
              <AdminCard style={styles.errorCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Không thể tải danh sách khung giờ học. Vui lòng thử lại.
                </ThemedText>
                <AdminButton
                  label="Thử lại"
                  variant="secondary"
                  onPress={() => void schedulesQuery.refetch()}
                />
              </AdminCard>
            ) : schedules.length === 0 ? (
              <AdminCard style={styles.emptyCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Cơ sở chưa có khung giờ học nào
                </ThemedText>
                {canCreate ? (
                  <AdminButton
                    label="Thêm khung giờ học"
                    variant="primary"
                    onPress={() => setIsCreateOpen(true)}
                  />
                ) : null}
              </AdminCard>
            ) : (
              <AdminCard style={styles.emptyCard}>
                <ThemedText type="bodySmall" style={styles.errorText}>
                  Không tìm thấy khung giờ học phù hợp
                </ThemedText>
                <AdminButton
                  label="Xóa từ khóa"
                  variant="secondary"
                  onPress={() => setSearch('')}
                />
              </AdminCard>
            )
          }
        />
      </StackScreenLayout>

      <BranchClassScheduleFormSheet
        visible={isCreateOpen}
        branchId={branchId}
        submitting={createSchedule.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <BranchClassScheduleFormSheet
        visible={Boolean(editingSchedule)}
        branchId={branchId}
        schedule={editingSchedule}
        submitting={updateSchedule.isPending}
        deleting={isDeleting}
        onClose={() => setEditingSchedule(undefined)}
        onSubmit={handleUpdate}
        onDelete={canDelete ? (target) => setScheduleToDelete(target) : undefined}
      />

      <ConfirmationDialog
        visible={Boolean(scheduleToDelete)}
        title="Xóa khung giờ học"
        description={`Bạn có chắc muốn xóa khung giờ ${
          scheduleToDelete
            ? `${WeekdayLabel[scheduleToDelete.weekday] ?? scheduleToDelete.weekday} (${formatScheduleTime(scheduleToDelete.startTime)} - ${formatScheduleTime(scheduleToDelete.endTime)})`
            : ''
        } không?`}
        confirmLabel="Xóa"
        confirmVariant="danger"
        onCancel={() => setScheduleToDelete(undefined)}
        onConfirm={handleConfirmDelete}
      />

      <CancellableLoadingOverlay
        visible={isDeleting}
        message="Đang xóa khung giờ học..."
        cancelLabel="Hủy"
        onCancel={handleCancelDelete}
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
    gap: 10,
  },
  branchSubtitle: {
    color: Colors.light.textSecondary,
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
