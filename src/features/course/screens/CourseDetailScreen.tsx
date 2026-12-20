import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { Permission, useCan } from "@/features/authorization";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { resolveDetailTitle } from "@/routes/navigation/utils/screenTitle";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii, Spacing } from "@/theme";

import {
  InfoRow,
  StatusBadge,
  SurfaceCard,
} from "@/features/student-commerce/components/StudentCommercePrimitives";
import type { EnrollmentRouteProps } from "@/features/student-commerce/types";
import {
  asHref,
  formatVnd,
  getEnrollment,
} from "@/features/student-commerce/utils/studentCommerceUtils";
import { useCancelStudentEnrollmentMutation } from "@/features/student-enrollment/queries/studentEnrollmentQueries";

export function CourseDetailScreen({
  enrollmentId,
  studentCode,
  context = "admin-student",
}: EnrollmentRouteProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const enrollment = getEnrollment(enrollmentId);
  const canDeleteEnrollment = useCan(Permission.STUDENT_ENROLLMENT_DELETE);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [revoked, setRevoked] = useState(false);
  const cancelMutation = useCancelStudentEnrollmentMutation();
  const remainingSessions = Math.max(
    enrollment.totalSessions - enrollment.usedSessions,
    0,
  );
  const isRevocableStatus =
    !revoked &&
    (enrollment.statusLabel === "ACTIVE" ||
      enrollment.statusLabel === "PENDING_START" ||
      enrollment.statusLabel === "Đang học" ||
      enrollment.statusLabel === "Chờ bắt đầu");
  const canRevoke =
    context === "admin-student" && canDeleteEnrollment && isRevocableStatus;
  const cachedEnrollment = queryClient
    .getQueriesData<{ pages?: { content?: Array<{ studentEnrollmentId?: string; studentPerson?: { fullName?: string } }> }[] }>({
      queryKey: ["student-enrollments"],
    })
    .flatMap(([, data]) => data?.pages?.flatMap((page) => page.content ?? []) ?? [])
    .find((item) => item.studentEnrollmentId === enrollmentId);
  const studentDisplayName =
    cachedEnrollment?.studentPerson?.fullName ?? studentCode ?? "Học viên";
  const displayStatusLabel = revoked ? "Đã thu hồi" : enrollment.statusLabel;
  const displayStatusCode = revoked ? "CANCELLED" : "ACTIVE";
  const historyPath =
    context === "account"
      ? "/account/wallet/transactions"
      : "/students/VQ_00123/wallet/transactions";

  const handleOpenConfirm = () => {
    setReason("");
    setReasonError(null);
    setConfirmOpen(true);
  };


  const handleConfirmRevoke = () => {
    if (cancelMutation.isPending) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError("Vui lòng nhập lý do thu hồi.");
      return;
    }
    if (!enrollmentId) return;
    cancelMutation.mutate(enrollmentId, {
      onSuccess: () => {
        setRevoked(true);
        setConfirmOpen(false);
        Alert.alert("Thành công", "Đã thu hồi lượt đăng ký (CANCELLED).");
      },
      onError: () => {
        Alert.alert(
          "Thất bại",
          "Không thể thu hồi lượt đăng ký. Vui lòng thử lại.",
        );
      },
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({
        queryKey: ["student-enrollments"],
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <StackScreenLayout
      title={resolveDetailTitle(enrollment, { fallback: "Khóa học" })}
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      floatingContent={
        canRevoke ? (
          <FloatingActionBar
            actions={[
              {
                label: "Thu hồi đăng ký",
                requiresNetwork: true,
                variant: "danger",
                disabled: cancelMutation.isPending,
                onPress: handleOpenConfirm,
              },
            ]}
          />
        ) : undefined
      }
    >
      <View style={styles.content}>
        <SurfaceCard>
          <ThemedText type="title" style={styles.blackText}>
            {enrollment.courseName}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.blackText}>
            {enrollment.branchName}
          </ThemedText>
          <StatusBadge label={displayStatusLabel} />
        </SurfaceCard>
        <SurfaceCard>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Số buổi còn lại
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.blackText}>
            {Math.max(enrollment.totalSessions - enrollment.usedSessions, 0)} /{" "}
            {enrollment.totalSessions}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Đã sử dụng {enrollment.usedSessions} buổi
          </ThemedText>
        </SurfaceCard>
        <SurfaceCard>
          <InfoRow label="Gói học" value={enrollment.packageLabel} />
          <InfoRow label="Thời hạn" value={enrollment.dateRangeLabel} />
          <InfoRow label="Lịch học" value={enrollment.scheduleLabel} />
          <InfoRow label="HLV chính" value={enrollment.coachName} />
          <InfoRow label="Trạng thái" value={displayStatusCode} />
        </SurfaceCard>
        <SurfaceCard>
          <ThemedText type="action" style={styles.blackText}>
            Thanh toán
          </ThemedText>
          <InfoRow label="Học phí" value={formatVnd(enrollment.tuitionFee)} />
          <Pressable onPress={() => router.push(asHref(historyPath))}>
            <ThemedText type="action" style={styles.primaryText}>
              Xem giao dịch mua khóa học ›
            </ThemedText>
          </Pressable>
        </SurfaceCard>
      </View>
      <BottomSheetWindow
        visible={confirmOpen}
        onClose={() => {
          if (!cancelMutation.isPending) setConfirmOpen(false);
        }}
        title="Xác nhận thu hồi đăng ký"
        keyboardAware
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Quay lại",
                variant: "outline",
                disabled: cancelMutation.isPending,
                onPress: () => setConfirmOpen(false),
              },
              {
                label: "Xác nhận thu hồi",
                requiresNetwork: true,
                variant: "danger",
                loading: cancelMutation.isPending,
                disabled: cancelMutation.isPending || !reason.trim(),
                onPress: handleConfirmRevoke,
              },
            ]}
          />
        }
      >
        <View style={styles.confirmBody}>
          <InfoRow label="Học viên" value={studentDisplayName} />
          <InfoRow label="Khóa học" value={enrollment.courseName} />
          <InfoRow label="Gói học" value={enrollment.packageLabel} />
          <InfoRow
            label="Đã sử dụng"
            value={`${enrollment.usedSessions} buổi`}
          />
          <InfoRow label="Còn lại" value={`${remainingSessions} buổi`} />
          <View style={styles.reasonGroup}>
            <ThemedText type="bodySmall" style={styles.blackText}>
              Lý do thu hồi *
            </ThemedText>
            <TextInput
              value={reason}
              onChangeText={(text) => {
                setReason(text);
                if (reasonError && text.trim()) setReasonError(null);
              }}
              placeholder="Nhập lý do thu hồi đăng ký..."
              placeholderTextColor={Colors.light.textSecondary}
              multiline
              numberOfLines={3}
              editable={!cancelMutation.isPending}
              style={styles.reasonInput}
            />
            {reasonError ? (
              <ThemedText type="bodySmall" style={styles.destructiveText}>
                {reasonError}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  blackText: {
    color: Colors.light.text,
  },
  primaryText: {
    color: Colors.light.primary,
  },
  sheetAction: {
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  destructiveText: {
    color: Colors.light.primary,
  },
  confirmBody: {
    gap: Spacing.twoAndHalf,
  },
  reasonGroup: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    padding: Spacing.twoAndHalf,
    minHeight: 84,
    textAlignVertical: "top",
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
});
