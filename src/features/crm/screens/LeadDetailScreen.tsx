import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Call, Trash6, UserAdd } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { LeadDetailSkeleton } from "@/features/crm/components/CrmSkeletons";
import { Colors } from "@/theme";
import {
  getLeadAssigneeDisplay,
  getLeadSourceLabel,
  getLeadStatusBadge,
  getLeadTimestampDisplay,
} from "../domain/leadList.domain";
import {
  useDeleteLeadMutation,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from "../queries/crm.queries";
import { LeadEnrollmentProgressCard } from "../components/LeadEnrollmentProgressCard";

export interface LeadDetailScreenProps {
  leadId: string;
}

function formatBirthDate(date?: string | null): string {
  if (!date) return "Chưa cập nhật";
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : date;
}

/**
 * Displays full CRM lead details with edit, trial history, and delete actions.
 */
export function LeadDetailScreen({ leadId }: LeadDetailScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const { name: routeNameParam } = useLocalSearchParams<{ name?: string }>();
  const routeName = Array.isArray(routeNameParam)
    ? routeNameParam[0]
    : routeNameParam;

  const canUpdate = useCan(Permission.LEAD_UPDATE);
  const canDelete = useCan(Permission.LEAD_DELETE);
  const canCreateTrial = useCan(Permission.TRIAL_REGISTRATION_CREATE);

  const detailQuery = useLeadDetailQuery(leadId);
  const deleteMutation = useDeleteLeadMutation();
  const updateMutation = useUpdateLeadMutation();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmOfficialOpen, setConfirmOfficialOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteAbortRef = useRef<AbortController | null>(null);

  const lead = detailQuery.data;
  // const displayName = lead?.fullName?.trim() || routeName?.trim();
  // const headerTitle = displayName ? `Ghi danh: ${displayName}` : "Ghi danh";

  const handleCancelDelete = useCallback(() => {
    deleteAbortRef.current?.abort();
    deleteAbortRef.current = null;
    setIsDeleting(false);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!leadId) return;
    setConfirmDeleteOpen(false);
    setIsDeleting(true);

    const controller = new AbortController();
    deleteAbortRef.current = controller;

    try {
      await deleteMutation.mutateAsync({
        leadId,
        signal: controller.signal,
      });
      toast.show({ message: "Đã xóa hồ sơ ghi danh.", variant: "success" });
      router.replace("/marketing/leads" as Href);
    } catch (error) {
      if ((error as { name?: string })?.name !== "AbortError") {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể xóa ghi danh (có thể đã có lịch học thử).",
          ),
          variant: "error",
        });
      }
    } finally {
      deleteAbortRef.current = null;
      setIsDeleting(false);
    }
  }, [deleteMutation, leadId, router, toast]);

  const handleConfirmOfficialRegister = useCallback(async () => {
    if (!lead || !leadId) return;
    setConfirmOfficialOpen(false);
    try {
      await updateMutation.mutateAsync({
        leadId,
        payload: {
          fullName: lead.fullName,
          birthDate: lead.birthDate ?? "",
          phoneNumber: lead.phoneNumber,
          email: lead.email,
          status: "CONVERTED",
          assignedUserId: lead.assignedUserId,
          nextFollowUpAt: lead.nextFollowUpAt,
          lastContactedAt: lead.lastContactedAt,
          note: lead.note,
          convertedPersonId: lead.convertedPersonId,
          convertedAt: lead.convertedAt ?? new Date().toISOString(),
          acquisitionSource: lead.acquisitionSource,
          marketingContentId: lead.marketingContentId,
        },
      });
      toast.show({
        message: "Đã cập nhật trạng thái đăng ký chính thức.",
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể cập nhật trạng thái đăng ký chính thức.",
        ),
        variant: "error",
      });
    }
  }, [lead, leadId, toast, updateMutation]);

  const floatingActions: FloatingActionItem[] = [];
  if (lead) {
    if (canUpdate) {
      floatingActions.push({
        key: "edit",
        label: "Chỉnh sửa",
        accessibilityLabel: "Chỉnh sửa ghi danh",
        variant: "outline",
        flex: 1,
        onPress: () => router.push(`/marketing/leads/${leadId}/edit` as Href),
      });
    }
    floatingActions.push({
      key: "trial-history",
      label: "Lịch sử tập thử",
      accessibilityLabel: "Xem lịch sử tập thử",
      variant: "primary",
      flex: 1.3,
      onPress: () =>
        router.push(
          `/history/trial?leadId=${encodeURIComponent(leadId)}&leadName=${encodeURIComponent(lead.fullName)}` as Href,
        ),
    });
    if (canDelete) {
      floatingActions.push({
        key: "delete",
        label: "",
        accessibilityLabel: "Xóa ghi danh",
        requiresNetwork: true,
        variant: "ghost",
        flex: 0,
        disabled: isDeleting,
        onPress: () => setConfirmDeleteOpen(true),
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
        title={"Ghi danh"}
        refreshing={detailQuery.isRefetching}
        onRefresh={() => void detailQuery.refetch()}
        contentContainerStyle={[
          styles.content,
          hasFloating ? styles.contentWithFloating : styles.contentDefault,
        ]}
        floatingContent={
          <>
            {lead && canUpdate ? (
              <FloatingActionButton requiresNetwork
                icon={<UserAdd />}
                accessibilityLabel="Phân công người phụ trách tư vấn"
                bottomOffset={hasFloating ? 108 : 24}
                onPress={() =>
                  router.push(`/marketing/leads/${lead.leadId}/assign` as Href)
                }
              />
            ) : null}
            {hasFloating ? (
              <FloatingActionBar actions={floatingActions} />
            ) : null}
          </>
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
              canTrialRegister={canCreateTrial}
              onTrialRegister={() =>
                router.push({
                  pathname: "/class-sessions/supplement-attendance",
                  params: {
                    leadId,
                    leadName: lead.fullName,
                  },
                } as Href)
              }
              canOfficialRegister={canUpdate}
              officialRegisterLoading={updateMutation.isPending}
              onOfficialRegister={() => setConfirmOfficialOpen(true)}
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
          </>
        )}
      </StackScreenLayout>

      <ConfirmationDialog requiresNetwork
        visible={confirmDeleteOpen}
        title="Xóa ghi danh"
        description={`Bạn có chắc muốn xóa hồ sơ "${lead?.fullName ?? ""}" không? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa"
        confirmVariant="danger"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmationDialog requiresNetwork
        visible={confirmOfficialOpen}
        title="Đăng ký chính thức"
        description={`Xác nhận chuyển hồ sơ "${lead?.fullName ?? ""}" sang trạng thái đã ghi danh chính thức?`}
        confirmLabel="Xác nhận"
        onCancel={() => setConfirmOfficialOpen(false)}
        onConfirm={handleConfirmOfficialRegister}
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
  deleteActionButton: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
});
