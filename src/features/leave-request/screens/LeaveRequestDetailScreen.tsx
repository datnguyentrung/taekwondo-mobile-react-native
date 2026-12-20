import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { LeaveRequestDetailSkeleton } from "../components/LeaveRequestSkeletons";
import { Check, Clock, X } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  colorPrimitives,
  Colors,
  fontFamilies,
  radii,
} from "@/theme";
import {
  useCancelLeaveRequest,
  useLeaveRequestDetail,
} from "../queries/leaveRequestQueries";

function formatSessionLine(
  startTime?: string | null,
  endTime?: string | null,
  sessionDate?: string | null,
): string {
  const fmt = (t?: string | null) => (t ? t.split(":").slice(0, 2).join(":") : "");
  const parts = sessionDate ? sessionDate.slice(0, 10).split("-") : [];
  const dateDisplay = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : sessionDate ?? "";
  return `${fmt(startTime)} – ${fmt(endTime)} · ${dateDisplay}`;
}

export function LeaveRequestDetailScreen({ leaveRequestId }: { leaveRequestId: string }) {
  const router = useRouter();
  const toast = useToast();
  const canRead = useCan(Permission.LEAVE_REQUEST_READ);
  const canUpdate = useCan(Permission.LEAVE_REQUEST_UPDATE);
  const isReadOnly = useIsReadOnly();
  const query = useLeaveRequestDetail(canRead ? leaveRequestId : undefined);
  const cancelMutation = useCancelLeaveRequest();
  const { refreshing, onRefresh } = useScreenRefresh(query);
  const [confirmCancelVisible, setConfirmCancelVisible] = useState(false);

  const request = query.data;
  const canCancelRequest = Boolean(
    request &&
      request.status === "PENDING" &&
      (request.capabilities?.canCancel ?? canUpdate),
  );

  const handleCancelConfirm = async () => {
    try {
      await cancelMutation.mutateAsync(leaveRequestId);
      setConfirmCancelVisible(false);
      toast.show({ message: "Đã hủy đơn xin nghỉ phép.", variant: "success" });
    } catch (error) {
      setConfirmCancelVisible(false);
      toast.show({
        message: getApiErrorMessage(error, "Không thể hủy đơn xin nghỉ phép."),
        variant: "error",
      });
    }
  };

  if (query.isLoading) {
    return (
      <StackScreenLayout title="Chi tiết đơn xin nghỉ" contentContainerStyle={styles.content}>
        <LeaveRequestDetailSkeleton />
      </StackScreenLayout>
    );
  }

  if (query.isError || !request) {
    return (
      <StackScreenLayout title="Chi tiết đơn xin nghỉ" contentContainerStyle={styles.center}>
        <ThemedText type="bodySmall" style={styles.secondaryText}>
          Không thể tải chi tiết đơn xin nghỉ.
        </ThemedText>
        <Pressable onPress={() => void query.refetch()}>
          <ThemedText type="action" style={styles.primaryText}>
            Thử lại
          </ThemedText>
        </Pressable>
      </StackScreenLayout>
    );
  }

  const isPending = request.status === "PENDING";
  const isApproved = request.status === "APPROVED";
  const isRejected = request.status === "REJECTED";

  const statusConfig = isApproved
    ? {
        bg: Colors.light.successSoft,
        icon: <Check />,
        iconColor: colorPrimitives.green[700],
        title: "Đã được phê duyệt",
        titleColor: colorPrimitives.green[700],
        subtitle: "Lịch tập đã được cập nhật",
      }
    : isRejected
      ? {
          bg: Colors.light.errorSoft,
          icon: <X />,
          iconColor: Colors.light.error,
          title: "Không được phê duyệt",
          titleColor: Colors.light.error,
          subtitle: "Lịch tập ban đầu vẫn giữ nguyên",
        }
      : isPending
        ? {
            bg: Colors.light.warningSoft,
            icon: <Clock />,
            iconColor: Colors.light.warning,
            title: "Đang chờ duyệt",
            titleColor: Colors.light.warning,
            subtitle: "Quản lý sẽ tiếp nhận và xử lý",
          }
        : {
            bg: Colors.light.backgroundElement,
            icon: <X />,
            iconColor: Colors.light.textSecondary,
            title: "Đã hủy",
            titleColor: Colors.light.textSecondary,
            subtitle: "Đơn xin nghỉ đã được hủy",
          };

  return (
    <>
      <StackScreenLayout
        title="Chi tiết đơn xin nghỉ"
        refreshing={refreshing}
        onRefresh={onRefresh}
        floatingContent={
          <FloatingActionBar
            placement="screen"
            actions={[
              canCancelRequest
                ? {
                    key: "cancel-leave",
                    label: "Hủy đơn xin nghỉ",
                    variant: "outline",
                    requiresNetwork: true,
                    disabled: isReadOnly,
                    loading: cancelMutation.isPending,
                    onPress: () => setConfirmCancelVisible(true),
                  }
                : {
                    key: "back-schedule",
                    label: "Quay lại thời khóa biểu",
                    variant: "primary",
                    onPress: () => (router.canGoBack() ? router.back() : router.push("/")),
                  },
            ]}
          />
        }
      >
        <View style={styles.content}>
          <View style={[styles.cleanCard, styles.statusCard]}>
            <View style={[styles.statusBadgeCircle, { backgroundColor: statusConfig.bg }]}>
              <AppIcon icon={statusConfig.icon} size={22} color={statusConfig.iconColor} />
            </View>
            <ThemedText type="title" style={{ color: statusConfig.titleColor }}>
              {statusConfig.title}
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              {statusConfig.subtitle}
            </ThemedText>
          </View>

          <View style={styles.cleanCard}>
            <View style={styles.headerBlock}>
              <ThemedText type="title" style={styles.blackText}>
                {request.person.fullName}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.secondaryText}>
                {request.trainingPlanLabel || request.classSession.course?.name || ""}
              </ThemedText>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.sessionBlock}>
              <ThemedText type="bodySmall" style={styles.leaveLabel}>
                Buổi xin nghỉ
              </ThemedText>
              <ThemedText type="title" style={styles.blackText}>
                {formatSessionLine(
                  request.classSession.startTime,
                  request.classSession.endTime,
                  request.classSession.sessionDate,
                )}
              </ThemedText>
            </View>

            {request.makeupClassSession ? (
              <View style={styles.sessionBlock}>
                <ThemedText type="bodySmall" style={styles.makeupLabel}>
                  {isApproved ? "Buổi tập bù đã duyệt" : "Buổi tập bù đề xuất"}
                </ThemedText>
                <ThemedText type="title" style={styles.blackText}>
                  {formatSessionLine(
                    request.makeupClassSession.startTime,
                    request.makeupClassSession.endTime,
                    request.makeupClassSession.sessionDate,
                  )}
                </ThemedText>
              </View>
            ) : (
              <View style={styles.sessionBlock}>
                <ThemedText type="bodySmall" style={styles.secondaryText}>
                  Buổi tập bù
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.blackText}>
                  Không đăng ký tập bù (chấp nhận không hoàn buổi)
                </ThemedText>
              </View>
            )}
          </View>

          <View style={styles.cleanCard}>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Lý do xin nghỉ
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.blackText}>
              {request.reason}
            </ThemedText>
          </View>

          {request.reviewNote ? (
            <View style={styles.cleanCard}>
              <ThemedText type="bodySmall" style={styles.secondaryText}>
                Phản hồi của quản lý
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.blackText}>
                {request.reviewNote}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </StackScreenLayout>

      <ConfirmationDialog requiresNetwork
        visible={confirmCancelVisible}
        title="Hủy đơn xin nghỉ?"
        description="Đơn xin nghỉ sẽ chuyển sang trạng thái đã hủy và không thay đổi lịch tập."
        confirmLabel="Hủy đơn"
        confirmVariant="danger"
        pending={cancelMutation.isPending}
        onCancel={() => setConfirmCancelVisible(false)}
        onConfirm={() => void handleCancelConfirm()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 14,
  },
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },
  cleanCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    padding: 16,
    gap: 10,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  statusCard: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 6,
  },
  statusBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  headerBlock: {
    gap: 2,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  sessionBlock: {
    gap: 2,
  },
  leaveLabel: {
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.primaryPressed,
  },
  makeupLabel: {
    fontFamily: fontFamilies.robotoMedium,
    color: colorPrimitives.green[700],
  },
  primaryText: {
    color: Colors.light.primary,
  },
  blackText: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
});
