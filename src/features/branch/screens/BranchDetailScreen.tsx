import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Bullhorn, Calendar, SignalStream, Trash6 } from "reicon-react-native";

import {
  AnnouncementHistoryMenuItem,
  PostUpdateSuggestionCard,
  branchTarget,
  buildPostUpdateSuggestion,
  diffFields,
  usePostUpdateSuggestion,
  useAnnouncementAction,
} from "@/features/announcement";
import { Permission, useCan } from "@/features/authorization";
import { useBranchClassSchedules } from "@/features/class-schedule/queries/classScheduleQueries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { resolveDetailTitle } from "@/routes/navigation/utils/screenTitle";
import { AppIcon } from "@/shared/ui/AppIcon";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { showComingSoon } from "@/shared/utils/comingSoon";
import { Colors } from "@/theme";
import type { BranchCreateRequest } from "../api/branch.dto";
import { BranchFormSheet } from "../components/BranchFormSheet";
import {
  BranchLocationLabel,
  BranchStatusLabel,
} from "../constants/branch.constants";
import { formatBranchOpenedDate } from "../domain/branch.domain";
import {
  useBranch,
  useDeleteBranch,
  useUpdateBranch,
} from "../queries/branchQueries";

export interface BranchDetailScreenProps {
  branchId: number;
}

/**
 * Displays branch details with header title set to the branch name,
 * navigation rows for class schedules and devices, and edit/delete floating actions.
 */
export function BranchDetailScreen({ branchId }: BranchDetailScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const { name: routeNameParam } = useLocalSearchParams<{ name?: string }>();
  const routeTitle = Array.isArray(routeNameParam)
    ? routeNameParam[0]
    : routeNameParam;

  const canUpdate = useCan(Permission.BRANCH_UPDATE);
  const canDelete = useCan(Permission.BRANCH_DELETE);

  const branchQuery = useBranch(branchId);
  const schedulesQuery = useBranchClassSchedules(branchId);
  const updateBranch = useUpdateBranch();
  const deleteBranch = useDeleteBranch();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteAbortControllerRef = useRef<AbortController | null>(null);

  const branch = branchQuery.data;
  const { suggestion, suggest, dismiss } = usePostUpdateSuggestion();
  const announcementTargets = useMemo(
    () =>
      branch
        ? [
            branchTarget({
              branchId: branch.branchId,
              name: branch.name,
              address: branch.address,
            }),
          ]
        : [],
    [branch],
  );
  const announce = useAnnouncementAction({
    sourceScreen: "branch-detail",
    targets: announcementTargets,
    enabled: announcementTargets.length > 0,
  });
  const headerTitle = resolveDetailTitle(branch?.name, {
    routeTitle,
    fallback: "Cơ sở",
  });

  const handleUpdate = async (request: BranchCreateRequest) => {
    try {
      const before = branch;
      await updateBranch.mutateAsync({ branchId, request });
      setIsEditOpen(false);
      toast.show({ message: "Cập nhật cơ sở thành công", variant: "success" });
      if (before) {
        suggest(
          buildPostUpdateSuggestion({
            sourceScreen: "branch-detail",
            entityLabel: "cơ sở",
            entityName: request.name,
            target: branchTarget({
              branchId,
              name: request.name,
              address: request.address,
            }),
            changes: diffFields([
              { label: "Tên cơ sở", before: before.name, after: request.name },
              { label: "Địa chỉ", before: before.address, after: request.address },
              { label: "Hotline", before: before.hotline, after: request.hotline },
              {
                label: "Trạng thái",
                before: BranchStatusLabel[before.status],
                after: BranchStatusLabel[request.status],
              },
            ]),
          }),
        );
      }
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể cập nhật cơ sở. Vui lòng thử lại.",
        ),
        variant: "error",
      });
    }
  };

  const handleCancelDelete = useCallback(() => {
    deleteAbortControllerRef.current?.abort();
    deleteAbortControllerRef.current = null;
    setIsDeleting(false);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    setIsDeleteDialogOpen(false);
    setIsDeleting(true);

    const controller = new AbortController();
    deleteAbortControllerRef.current = controller;

    try {
      await deleteBranch.mutateAsync({
        branchId,
        signal: controller.signal,
      });
      toast.show({ message: "Đã xóa cơ sở", variant: "success" });
      router.replace("/branches" as Href);
    } catch (error) {
      if ((error as { name?: string })?.name !== "AbortError") {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể xóa cơ sở. Vui lòng thử lại.",
          ),
          variant: "error",
        });
      }
    } finally {
      deleteAbortControllerRef.current = null;
      setIsDeleting(false);
    }
  }, [branchId, deleteBranch, router, toast]);

  const floatingActions: FloatingActionItem[] = [];
  if (branch && canUpdate) {
    floatingActions.push({
      key: "edit",
      label: "Chỉnh sửa",
      accessibilityLabel: "Chỉnh sửa cơ sở",
      variant: "outline",
      flex: 1,
      onPress: () => setIsEditOpen(true),
    });
  }
  if (branch && announce.canSend) {
    floatingActions.push({
      key: "notify",
      label: "",
      accessibilityLabel: "Gửi thông báo cho cơ sở",
      variant: "ghost",
      flex: 0,
      onPress: announce.open,
      style: styles.deleteActionButton,
      icon: <AppIcon icon={<Bullhorn />} size={26} color={Colors.light.primary} />,
    });
  }
  if (branch && canDelete) {
    floatingActions.push({
      key: "delete",
      label: "",
      accessibilityLabel: "Xóa cơ sở",
      variant: "ghost",
      flex: 0,
      disabled: isDeleting,
      onPress: () => setIsDeleteDialogOpen(true),
      style: styles.deleteActionButton,
      icon: (
        <AppIcon
          icon={<Trash6 />}
          size={30}
          color={isDeleting ? Colors.light.textSecondary : Colors.light.error}
        />
      ),
    });
  }

  const hasFloatingActions = floatingActions.length > 0;

  return (
    <>
      <StackScreenLayout
        title={headerTitle}
        refreshing={branchQuery.isRefetching}
        onRefresh={() => {
          void Promise.all([branchQuery.refetch(), schedulesQuery.refetch()]);
        }}
        contentContainerStyle={[
          styles.content,
          hasFloatingActions
            ? styles.contentWithFloating
            : styles.contentDefault,
        ]}
        floatingContent={
          hasFloatingActions ? (
            <FloatingActionBar actions={floatingActions} />
          ) : undefined
        }
      >
        {branchQuery.isPending ? (
          <AdminLoadingState />
        ) : branchQuery.isError ? (
          <AdminCard style={styles.errorCard}>
            <ThemedText type="bodySmall" style={styles.muted}>
              Không thể tải thông tin cơ sở. Vui lòng thử lại.
            </ThemedText>
            <AdminButton
              label="Thử lại"
              variant="secondary"
              onPress={() => void branchQuery.refetch()}
            />
          </AdminCard>
        ) : !branch ? (
          <AdminEmptyState message="Không tìm thấy thông tin cơ sở" />
        ) : (
          <>
            <PostUpdateSuggestionCard suggestion={suggestion} onDismiss={dismiss} />
            <AdminCard>
              <AdminSectionHeader title="Thông tin cơ sở" />
              <View style={styles.infoList}>
                <View style={styles.infoRow}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Trạng thái
                  </ThemedText>
                  <ThemedText
                    type="bodySmall"
                    selectable
                    style={styles.infoValue}
                  >
                    {BranchStatusLabel[branch.status]}
                  </ThemedText>
                </View>
                <View style={styles.infoRow}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Địa chỉ
                  </ThemedText>
                  <ThemedText
                    type="bodySmall"
                    selectable
                    style={styles.infoValue}
                  >
                    {branch.address}
                  </ThemedText>
                </View>
                <View style={styles.infoRow}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Hotline
                  </ThemedText>
                  <ThemedText
                    type="bodySmall"
                    selectable
                    style={styles.infoValue}
                  >
                    {branch.hotline}
                  </ThemedText>
                </View>
                <View style={styles.infoRow}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Hình thức địa điểm
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.infoValue}>
                    {branch.branchLocation
                      ? BranchLocationLabel[branch.branchLocation]
                      : "Chưa cập nhật"}
                  </ThemedText>
                </View>
                <View style={[styles.infoRow, styles.infoRowLast]}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Ngày khai trương
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.infoValue}>
                    {formatBranchOpenedDate(branch.openedDate)}
                  </ThemedText>
                </View>
              </View>
            </AdminCard>

            <NavigationMenu>
              <NavigationMenuItem
                icon={<Calendar />}
                iconBox
                title="Khung giờ học"
                count={schedulesQuery.data?.totalElements}
                onPress={() =>
                  router.push(
                    `/branches/${branch.branchId}/class-schedules?branchName=${encodeURIComponent(branch.name)}` as Href,
                  )
                }
              />
              <NavigationMenuItem
                icon={<SignalStream />}
                iconBox
                title="Thiết bị"
                onPress={() => showComingSoon(toast)}
              />
            </NavigationMenu>
            <AnnouncementHistoryMenuItem
              standalone
              targetType="BRANCH"
              targetId={branch.branchId}
              title="Thông báo của cơ sở"
            />
          </>
        )}
      </StackScreenLayout>

      <BranchFormSheet
        visible={isEditOpen}
        branch={branch}
        submitting={updateBranch.isPending}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <ConfirmationDialog
        visible={isDeleteDialogOpen}
        title="Xóa cơ sở"
        description={`Bạn có chắc muốn xóa cơ sở "${branch?.name ?? ""}" không? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa"
        confirmVariant="danger"
        onCancel={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <CancellableLoadingOverlay
        visible={isDeleting}
        message="Đang xóa cơ sở..."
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
    gap: 16,
  },
  contentDefault: {
    paddingBottom: 32,
  },
  contentWithFloating: {
    paddingBottom: 140,
  },
  summaryCard: {
    gap: 12,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  branchTitle: {
    flex: 1,
  },
  infoList: {
    marginTop: 4,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
    gap: 16,
  },
  infoRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  infoValue: {
    flex: 1,
    textAlign: "right",
  },
  muted: {
    color: Colors.light.textSecondary,
  },
  errorCard: {
    gap: 12,
  },
  deleteActionButton: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
});
