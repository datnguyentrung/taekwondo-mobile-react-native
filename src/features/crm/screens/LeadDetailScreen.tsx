import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Call, Clock } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { LeadDetailSkeleton } from "@/features/crm/components/CrmSkeletons";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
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
  AdminListRow,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import { LeadEnrollmentProgressCard } from "../components/LeadEnrollmentProgressCard";
import {
  getLeadAssigneeDisplay,
  getLeadSourceLabel,
  getLeadStatusBadge,
  getLeadTimestampDisplay,
} from "../domain/leadList.domain";
import type { LeadProgressActionId } from "../domain/leadStage.config";
import {
  type LeadTransitionAction,
  useDeleteLeadMutation,
  useLeadDetailQuery,
  useLeadTransitionMutation,
} from "../queries/crm.queries";

export interface LeadDetailScreenProps {
  leadId: string;
}

function formatBirthDate(date?: string | null): string {
  if (!date) return "Chưa cập nhật";
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : date;
}

export function LeadDetailScreen({ leadId }: LeadDetailScreenProps) {
  const router = useRouter();
  const toast = useToast();
  useLocalSearchParams<{ name?: string }>();

  const canUpdate = useCan(Permission.LEAD_UPDATE);
  const canDelete = useCan(Permission.LEAD_DELETE);
  const canCreateTrial = useCan(Permission.TRIAL_REGISTRATION_CREATE);

  const detailQuery = useLeadDetailQuery(leadId);
  const deleteMutation = useDeleteLeadMutation();
  const transitionMutation = useLeadTransitionMutation();

  const [footerMenuOpen, setFooterMenuOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmOfficialOpen, setConfirmOfficialOpen] = useState(false);
  const [confirmLostOpen, setConfirmLostOpen] = useState(false);
  const [confirmReopenOpen, setConfirmReopenOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    LeadProgressActionId | "lost" | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteAbortRef = useRef<AbortController | null>(null);

  const lead = detailQuery.data;

  const runTransition = useCallback(
    async (
      action: LeadTransitionAction,
      successMessage: string,
      fallbackError: string,
    ) => {
      if (!lead) return;
      setPendingAction(action);
      try {
        await transitionMutation.mutateAsync({
          leadId,
          action,
          ...(action === "convert"
            ? { convertedPersonId: lead.convertedPersonId }
            : {}),
        });
        toast.show({ message: successMessage, variant: "success" });
      } catch (error) {
        toast.show({
          message: getApiErrorMessage(error, fallbackError),
          variant: "error",
        });
      } finally {
        setPendingAction(null);
      }
    },
    [lead, leadId, toast, transitionMutation],
  );

  const handleProgressAction = useCallback(
    (action: LeadProgressActionId) => {
      if (!lead) return;
      if (action === "contact") {
        void runTransition(
          "contact",
          "Đã xác nhận liên hệ khách hàng.",
          "Không thể xác nhận đã liên hệ.",
        );
        return;
      }
      if (action === "bookTrial") {
        router.push({
          pathname: "/class-sessions/supplement-attendance",
          params: { leadId, leadName: lead.fullName },
        } as Href);
        return;
      }
      if (action === "viewTrials") {
        router.push(
          `/history/trial?leadId=${encodeURIComponent(leadId)}&leadName=${encodeURIComponent(lead.fullName)}` as Href,
        );
        return;
      }
      if (action === "convert") {
        setConfirmOfficialOpen(true);
        return;
      }
      if (action === "reopen") {
        setConfirmReopenOpen(true);
      }
    },
    [lead, leadId, router, runTransition],
  );

  const handleConfirmDelete = useCallback(async () => {
    setConfirmDeleteOpen(false);
    setIsDeleting(true);
    const controller = new AbortController();
    deleteAbortRef.current = controller;
    try {
      await deleteMutation.mutateAsync({ leadId, signal: controller.signal });
      toast.show({ message: "Đã xóa hồ sơ ghi danh.", variant: "success" });
      router.back();
    } catch (error) {
      if (controller.signal.aborted) return;
      toast.show({
        message: getApiErrorMessage(error, "Không thể xóa hồ sơ ghi danh."),
        variant: "error",
      });
    } finally {
      if (deleteAbortRef.current === controller) {
        deleteAbortRef.current = null;
      }
      setIsDeleting(false);
    }
  }, [deleteMutation, leadId, router, toast]);

  const handleCancelDelete = useCallback(() => {
    deleteAbortRef.current?.abort();
    deleteAbortRef.current = null;
    setIsDeleting(false);
  }, []);

  const floatingActions: FloatingActionItem[] = [];
  if (lead && canUpdate) {
    floatingActions.push({
      key: "edit",
      label: "Chỉnh sửa thông tin",
      accessibilityLabel: "Chỉnh sửa thông tin ghi danh",
      variant: "outline",
      flex: 1,
      onPress: () => router.push(`/marketing/leads/${leadId}/edit` as Href),
    });
  }
  if (lead && (canUpdate || canDelete)) {
    floatingActions.push({
      key: "more",
      label: "",
      accessibilityLabel: "Thao tác khác",
      variant: "ghost",
      flex: 0,
      style: styles.moreActionButton,
      icon: (
        <View style={styles.dotsRow} accessibilityElementsHidden>
          <View style={styles.dotItem} />
          <View style={styles.dotItem} />
          <View style={styles.dotItem} />
        </View>
      ),
      onPress: () => setFooterMenuOpen(true),
      testID: "lead-footer-more-button",
    });
  }

  const hasFloating = floatingActions.length > 0;
  const statusBadge = lead ? getLeadStatusBadge(lead.status) : null;
  const sourceLabel = lead ? getLeadSourceLabel(lead.acquisitionSource) : null;
  const assignee = lead
    ? getLeadAssigneeDisplay(
        lead.assignedUserId,
        lead.assignedPersonName ?? null,
      )
    : null;
  const followUpDisplay = lead
    ? getLeadTimestampDisplay(lead.nextFollowUpAt, lead.createdAt)
    : null;

  return (
    <>
      <StackScreenLayout
        title="Chi tiết ghi danh"
        refreshing={detailQuery.isRefetching}
        onRefresh={() => void detailQuery.refetch()}
        contentContainerStyle={[
          styles.content,
          hasFloating ? styles.contentWithFloating : styles.contentDefault,
        ]}
        floatingContent={
          hasFloating ? (
            <FloatingActionBar actions={floatingActions} />
          ) : undefined
        }
      >
        {detailQuery.isPending ? (
          <LeadDetailSkeleton />
        ) : detailQuery.isError ? (
          <AdminCard style={styles.errorCard}>
            <ThemedText type="bodySmall" style={styles.muted}>
              Không thể tải thông tin ghi danh. Vui lòng thử lại.
            </ThemedText>
            <AdminButton
              label="Thử lại"
              variant="secondary"
              onPress={() => void detailQuery.refetch()}
            />
          </AdminCard>
        ) : !lead ? (
          <AdminEmptyState message="Không tìm thấy hồ sơ ghi danh" />
        ) : (
          <>
            <AdminCard style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <ThemedText type="heading" style={styles.leadName}>
                  {lead.fullName}
                </ThemedText>
                {statusBadge ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: statusBadge.backgroundColor },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: statusBadge.dotColor },
                      ]}
                    />
                    <ThemedText
                      type="caption"
                      style={[
                        styles.statusText,
                        { color: statusBadge.textColor },
                      ]}
                    >
                      {statusBadge.label}
                    </ThemedText>
                  </View>
                ) : null}
              </View>

              {lead.phoneNumber ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Gọi ${lead.phoneNumber}`}
                  onPress={() => {
                    const cleaned = lead.phoneNumber.replace(/\s+/g, "");
                    if (cleaned) void Linking.openURL(`tel:${cleaned}`);
                  }}
                  style={styles.phoneRow}
                >
                  <AppIcon
                    icon={<Call />}
                    size={16}
                    color={Colors.light.primary}
                  />
                  <ThemedText type="bodySmall" style={styles.phoneText}>
                    {lead.phoneNumber}
                  </ThemedText>
                </Pressable>
              ) : null}
            </AdminCard>

            <LeadEnrollmentProgressCard
              status={lead.status}
              createdAt={lead.createdAt}
              lastContactedAt={lead.lastContactedAt}
              convertedAt={lead.convertedAt}
              canUpdateLead={canUpdate}
              canCreateTrial={canCreateTrial}
              pendingAction={pendingAction}
              onAction={handleProgressAction}
              onMarkLost={() => setConfirmLostOpen(true)}
            />

            <AdminCard>
              <AdminSectionHeader title="Thông tin ghi danh" />
              <View style={styles.infoList}>
                <InfoRowItem
                  label="Ngày sinh"
                  value={formatBirthDate(lead.birthDate)}
                />
                <InfoRowItem
                  label="Người giới thiệu"
                  value={lead.referredByPersonName?.trim() || "—"}
                />
                <InfoRowItem
                  label="Nguồn tiếp cận"
                  value={sourceLabel ?? "Chưa rõ"}
                />
                {lead.email ? (
                  <InfoRowItem label="Email" value={lead.email} selectable />
                ) : null}
                <InfoRowItem
                  label="Người phụ trách"
                  value={assignee?.text ?? "Chưa phân công"}
                />
                <InfoRowItem
                  label={
                    lead.nextFollowUpAt ? "Lịch chăm sóc tiếp theo" : "Ngày tạo"
                  }
                  value={followUpDisplay?.text ?? "--"}
                  isLast={!lead.note}
                />
                {lead.note ? (
                  <InfoRowItem
                    label="Mong muốn / Ghi chú"
                    value={lead.note}
                    isLast
                  />
                ) : null}
              </View>
            </AdminCard>

            <NavigationMenu>
              <NavigationMenuItem
                icon={<Clock />}
                title="Lịch sử tập thử"
                onPress={() =>
                  router.push(
                    `/history/trial?leadId=${encodeURIComponent(leadId)}&leadName=${encodeURIComponent(lead.fullName)}` as Href,
                  )
                }
              />
            </NavigationMenu>
          </>
        )}
      </StackScreenLayout>

      <BottomSheetWindow
        visible={footerMenuOpen}
        title="Quản lý hồ sơ"
        heightRatio={0.35}
        onClose={() => setFooterMenuOpen(false)}
      >
        <View style={styles.menuList}>
          {canUpdate && lead ? (
            <AdminListRow
              title="Phân công người phụ trách"
              subtitle="Chọn nhân sự phụ trách tư vấn hồ sơ này"
              onPress={() => {
                setFooterMenuOpen(false);
                router.push(`/marketing/leads/${lead.leadId}/assign` as Href);
              }}
            />
          ) : null}
          {canDelete ? (
            <AdminListRow
              title="Xóa ghi danh"
              subtitle="Xóa vĩnh viễn hồ sơ chưa có lịch tập thử"
              onPress={() => {
                setFooterMenuOpen(false);
                setConfirmDeleteOpen(true);
              }}
            />
          ) : null}
        </View>
      </BottomSheetWindow>

      <ConfirmationDialog
        requiresNetwork
        visible={confirmDeleteOpen}
        title="Xóa ghi danh"
        description={`Bạn có chắc muốn xóa hồ sơ "${lead?.fullName ?? ""}" không? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa"
        confirmVariant="danger"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmationDialog
        requiresNetwork
        visible={confirmOfficialOpen}
        title="Đăng ký chính thức"
        description={`Xác nhận chuyển hồ sơ "${lead?.fullName ?? ""}" sang trạng thái đã ghi danh chính thức?`}
        confirmLabel="Xác nhận"
        onCancel={() => setConfirmOfficialOpen(false)}
        onConfirm={() => {
          setConfirmOfficialOpen(false);
          void runTransition(
            "convert",
            "Đã chuyển hồ sơ sang chính thức.",
            "Không thể cập nhật trạng thái đăng ký chính thức.",
          );
        }}
      />

      <ConfirmationDialog
        requiresNetwork
        visible={confirmLostOpen}
        title="Ngừng chăm sóc"
        description={`Xác nhận đóng quy trình chăm sóc hồ sơ "${lead?.fullName ?? ""}"?`}
        confirmLabel="Ngừng chăm sóc"
        confirmVariant="danger"
        onCancel={() => setConfirmLostOpen(false)}
        onConfirm={() => {
          setConfirmLostOpen(false);
          void runTransition(
            "lost",
            "Đã chuyển hồ sơ sang ngừng chăm sóc.",
            "Không thể ngừng chăm sóc hồ sơ.",
          );
        }}
      />

      <ConfirmationDialog
        requiresNetwork
        visible={confirmReopenOpen}
        title="Mở lại chăm sóc"
        description={`Khôi phục chăm sóc hồ sơ "${lead?.fullName ?? ""}" dựa trên dữ liệu hiện có?`}
        confirmLabel="Mở lại"
        onCancel={() => setConfirmReopenOpen(false)}
        onConfirm={() => {
          setConfirmReopenOpen(false);
          void runTransition(
            "reopen",
            "Đã mở lại chăm sóc hồ sơ.",
            "Không thể mở lại chăm sóc hồ sơ.",
          );
        }}
      />

      <CancellableLoadingOverlay
        visible={isDeleting}
        message="Đang xóa hồ sơ ghi danh..."
        cancelLabel="Hủy"
        onCancel={handleCancelDelete}
      />
    </>
  );
}

function InfoRowItem({
  label,
  value,
  selectable = false,
  isLast = false,
}: {
  label: string;
  value: string;
  selectable?: boolean;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.infoRow, isLast && styles.infoRowLast]}>
      <ThemedText type="bodySmall" style={styles.muted}>
        {label}
      </ThemedText>
      <ThemedText
        type="bodySmall"
        selectable={selectable}
        style={styles.infoValue}
      >
        {value}
      </ThemedText>
    </View>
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
    gap: 10,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  leadName: {
    flex: 1,
  },
  statusPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
  },
  phoneText: {
    color: Colors.light.primary,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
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
  moreActionButton: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  dotItem: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.text,
  },
  menuList: {
    gap: 8,
    paddingBottom: 12,
  },
});
