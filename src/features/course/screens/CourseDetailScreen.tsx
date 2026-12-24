import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useNetworkState } from "expo-network";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";

import { useAuthSession } from "@/features/authentication";
import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";
import { Permission, useCan } from "@/features/authorization";
import type { CoursePurchaseHistoryGroupResponse } from "@/features/course-purchase/api/course-purchase.dto";
import { coursePurchaseKeys } from "@/features/course-purchase/queries/coursePurchaseQueries";
import { courseApi } from "@/features/course/api/courseApi";
import {
  WeekdayLabel,
  type Weekday,
} from "@/features/course/constants/schedule.constants";
import {
  InfoRow,
  StatusBadge,
  SurfaceCard,
} from "@/features/student-commerce/components/StudentCommercePrimitives";
import type { EnrollmentRouteProps } from "@/features/student-commerce/types";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import type {
  StudentEnrollmentResponse,
  StudentEnrollmentSimpleResponse,
} from "@/features/student-enrollment/api/student-enrollment.dto";
import {
  StudentEnrollmentStatusLabel,
  type StudentEnrollmentStatus,
} from "@/features/student-enrollment/constants/student-enrollment.constants";
import {
  useCancelStudentEnrollmentMutation,
  useStudentEnrollmentDetail,
} from "@/features/student-enrollment/queries/studentEnrollmentQueries";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { resolveDetailTitle } from "@/routes/navigation/utils/screenTitle";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii, Spacing } from "@/theme";

type CachedEnrollmentPages = {
  pages?: { content?: StudentEnrollmentSimpleResponse[] }[];
};

const REVOCABLE_STATUSES = new Set<StudentEnrollmentStatus>([
  "ACTIVE",
  "PENDING_START",
]);

function formatDate(date?: string | null): string | null {
  if (!date) return null;
  const datePart = date.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  return y && m && d ? `${d}/${m}/${y}` : datePart;
}

function formatTimeRange(startTime?: string | null, endTime?: string | null): string | null {
  if (!startTime || !endTime) return null;
  return `${startTime.slice(0, 5)}–${endTime.slice(0, 5)}`;
}

function formatScheduleLines(enrollment: StudentEnrollmentResponse): string[] {
  return (enrollment.courseSchedules ?? []).map((schedule) => {
    const dayLabel = WeekdayLabel[schedule.weekday as Weekday] ?? schedule.weekday;
    const timeLabel = formatTimeRange(schedule.startTime, schedule.endTime);
    const branchLabel = schedule.branch?.name;
    return [dayLabel, timeLabel, branchLabel].filter(Boolean).join(" · ");
  });
}

function getStatusTone(
  status?: StudentEnrollmentStatus | null,
): "success" | "warning" | "neutral" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "PENDING_START":
    case "RESERVED":
      return "warning";
    default:
      return "neutral";
  }
}

function isNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

function EnrollmentDetailSkeleton() {
  return (
    <View style={styles.content} accessibilityLabel="Đang tải chi tiết khóa học">
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <View style={styles.skeletonGroup}>
          <SkeletonBlock width="72%" height={22} borderRadius={radii.sm} />
          <SkeletonBlock width="48%" height={15} borderRadius={radii.sm} />
          <SkeletonBlock width={96} height={26} borderRadius={radii.pill} />
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={16} gap={12} lastLineWidth="60%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={2} lineHeight={16} gap={12} lastLineWidth="45%" />
      </SkeletonCard>
    </View>
  );
}

export function CourseDetailScreen({
  enrollmentId,
  studentCode,
  context = "admin-student",
}: EnrollmentRouteProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const network = useNetworkState();
  const isOnline =
    network.isConnected !== false && network.isInternetReachable !== false;
  const { activeContext } = useAuthSession();
  const { scopeKey } = useQueryCacheScope();
  const canReadEnrollment = useCan(Permission.STUDENT_ENROLLMENT_READ);
  const canReadCourse = useCan(Permission.COURSE_READ);
  const canDeleteEnrollment = useCan(Permission.STUDENT_ENROLLMENT_DELETE);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [revoked, setRevoked] = useState(false);

  const trimmedEnrollmentId = enrollmentId?.trim() || undefined;
  const enrollmentQuery = useStudentEnrollmentDetail(trimmedEnrollmentId);
  const cancelMutation = useCancelStudentEnrollmentMutation();

  const enrollment = enrollmentQuery.data;

  // Look up real metadata already cached for the active person/scope (never mock data).
  const cachedListEnrollment = useMemo(() => {
    if (!trimmedEnrollmentId) return undefined;
    return queryClient
      .getQueriesData<CachedEnrollmentPages>({
        queryKey: ["student-enrollments", "by-person"],
      })
      .flatMap(([, data]) => data?.pages?.flatMap((page) => page.content ?? []) ?? [])
      .find((item) => item.studentEnrollmentId === trimmedEnrollmentId);
  }, [queryClient, trimmedEnrollmentId]);

  const activePersonId = activeContext?.personId;

  const matchedPurchase = (() => {
    if (!trimmedEnrollmentId || !activePersonId) return undefined;
    const groups = queryClient.getQueryData<CoursePurchaseHistoryGroupResponse[]>(
      coursePurchaseKeys.historyByPerson(activePersonId, scopeKey),
    );
    if (!groups) return undefined;
    for (const group of groups) {
      const purchase = group.purchases.find(
        (item) => item.studentEnrollmentId === trimmedEnrollmentId,
      );
      if (purchase) {
        return { course: group.course, purchase };
      }
    }
    return undefined;
  })();

  const courseId =
    enrollment?.courseSchedules?.[0]?.courseId ??
    cachedListEnrollment?.courseSchedules?.[0]?.course?.courseId ??
    matchedPurchase?.course.courseId;

  const knownCourseName =
    matchedPurchase?.course.name ??
    cachedListEnrollment?.courseSchedules?.[0]?.course?.name;

  const courseQuery = useQuery({
    queryKey: ["courses", "detail", courseId ?? "", scopeKey ?? "anon"],
    enabled: Boolean(courseId) && !knownCourseName && canReadCourse && Boolean(enrollment),
    staleTime: 60_000,
    queryFn: () => courseApi.get(courseId!),
  });

  const courseName =
    knownCourseName ?? courseQuery.data?.name ?? "Thông tin ghi danh";

  const branchNames = useMemo(() => {
    const names = (enrollment?.courseSchedules ?? [])
      .map((s) => s.branch?.name?.trim())
      .filter((name): name is string => Boolean(name));
    return Array.from(new Set(names));
  }, [enrollment?.courseSchedules]);

  const scheduleLines = useMemo(
    () => (enrollment ? formatScheduleLines(enrollment) : []),
    [enrollment],
  );

  const learningProgress = useMemo(() => {
    const schedules = cachedListEnrollment?.courseSchedules ?? [];
    let scheduled = 0;
    let total = 0;
    let hasProgress = false;
    for (const schedule of schedules) {
      if (schedule.learningProgress) {
        hasProgress = true;
        scheduled += schedule.learningProgress.scheduled;
        total += schedule.learningProgress.total;
      }
    }
    if (!hasProgress) return null;
    const used = Math.max(total - scheduled, 0);
    return { total, scheduled, used };
  }, [cachedListEnrollment?.courseSchedules]);

  const effectiveStatus: StudentEnrollmentStatus | undefined = revoked
    ? "CANCELLED"
    : enrollment?.status;
  const statusLabel = effectiveStatus
    ? StudentEnrollmentStatusLabel[effectiveStatus] ?? effectiveStatus
    : undefined;
  const isRevocableStatus =
    !revoked && Boolean(enrollment && REVOCABLE_STATUSES.has(enrollment.status));
  const canRevoke =
    context === "admin-student" && canDeleteEnrollment && isRevocableStatus;

  const studentDisplayName =
    enrollment?.studentPerson?.fullName ??
    cachedListEnrollment?.studentPerson?.fullName ??
    studentCode ??
    "Học viên";

  const dateRangeLabel = useMemo(() => {
    const start = formatDate(enrollment?.startDate);
    const end = formatDate(enrollment?.endDate);
    if (start && end) return `${start} → ${end}`;
    return start ?? end ?? null;
  }, [enrollment?.endDate, enrollment?.startDate]);

  const historyPath =
    context === "account"
      ? "/account/wallet/transactions"
      : studentCode
        ? `/students/${encodeURIComponent(studentCode)}/wallet/transactions`
        : null;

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
    if (!trimmedEnrollmentId) return;
    cancelMutation.mutate(trimmedEnrollmentId, {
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
      await enrollmentQuery.refetch();
      if (courseId && !knownCourseName && canReadCourse) {
        await courseQuery.refetch();
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const renderBody = () => {
    if (!trimmedEnrollmentId) {
      return (
        <View style={styles.stateContainer}>
          <ThemedText type="body" style={styles.stateTitle}>
            Không tìm thấy mã ghi danh
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.stateDescription}>
            Liên kết khóa học không hợp lệ hoặc thiếu thông tin ghi danh.
          </ThemedText>
        </View>
      );
    }

    if (!canReadEnrollment) {
      return (
        <View style={styles.stateContainer}>
          <ThemedText type="body" style={styles.stateTitle}>
            Không có quyền xem ghi danh
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.stateDescription}>
            Tài khoản hiện tại chưa được cấp quyền truy cập chi tiết ghi danh này.
          </ThemedText>
        </View>
      );
    }

    if (enrollmentQuery.isInitialLoading) {
      return <EnrollmentDetailSkeleton />;
    }

    if (enrollmentQuery.isOfflineWithoutData) {
      return (
        <View style={styles.stateContainer}>
          <ThemedText type="body" style={styles.stateTitle}>
            Không có kết nối mạng
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.stateDescription}>
            Chưa có dữ liệu đã lưu cho ghi danh này. Vui lòng kết nối mạng và thử lại.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => void enrollmentQuery.refetch()}
            style={styles.retryButton}
          >
            <ThemedText type="action" style={styles.retryText}>
              Thử lại
            </ThemedText>
          </Pressable>
        </View>
      );
    }

    if (enrollmentQuery.isError && !enrollment) {
      const notFound = isNotFoundError(enrollmentQuery.error);
      return (
        <View style={styles.stateContainer}>
          <ThemedText type="body" style={styles.stateTitle}>
            {notFound
              ? "Không tìm thấy thông tin ghi danh"
              : "Không thể tải chi tiết khóa học"}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.stateDescription}>
            {notFound
              ? "Ghi danh này không tồn tại hoặc bạn không có quyền truy cập."
              : "Đã xảy ra lỗi trong quá trình tải dữ liệu. Vui lòng thử lại."}
          </ThemedText>
          {!notFound ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void enrollmentQuery.refetch()}
              style={styles.retryButton}
            >
              <ThemedText type="action" style={styles.retryText}>
                Thử lại
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (!enrollment) {
      return (
        <View style={styles.stateContainer}>
          <ThemedText type="body" style={styles.stateTitle}>
            Chưa có dữ liệu ghi danh
          </ThemedText>
        </View>
      );
    }

    return (
      <View style={styles.content}>
        {!isOnline ? (
          <View style={styles.statusBanner}>
            <ThemedText type="bodySmall" style={styles.statusBannerText}>
              Đang ngoại tuyến — hiển thị dữ liệu đã lưu
            </ThemedText>
          </View>
        ) : enrollmentQuery.isError ? (
          <View style={[styles.statusBanner, styles.errorBanner]}>
            <ThemedText type="bodySmall" style={styles.errorBannerText}>
              Không thể cập nhật dữ liệu mới.
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => void enrollmentQuery.refetch()}
              style={styles.bannerRetryButton}
            >
              <ThemedText type="featureLabel" style={styles.primaryText}>
                Thử lại
              </ThemedText>
            </Pressable>
          </View>
        ) : null}

        <SurfaceCard>
          <ThemedText type="title" style={styles.blackText}>
            {courseName}
          </ThemedText>
          {branchNames.length > 0 ? (
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              {branchNames.join(" · ")}
            </ThemedText>
          ) : null}
          {statusLabel ? (
            <StatusBadge
              label={statusLabel}
              tone={getStatusTone(effectiveStatus)}
            />
          ) : null}
        </SurfaceCard>

        {learningProgress ? (
          <SurfaceCard>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Tiến độ buổi học
            </ThemedText>
            <ThemedText type="title" style={styles.blackText}>
              {learningProgress.scheduled} / {learningProgress.total} buổi còn lại
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Đã diễn ra {learningProgress.used} buổi
            </ThemedText>
          </SurfaceCard>
        ) : null}

        <SurfaceCard>
          {matchedPurchase?.purchase.trainingPlanName ? (
            <InfoRow
              label="Gói học"
              value={matchedPurchase.purchase.trainingPlanName}
            />
          ) : null}
          {dateRangeLabel ? (
            <InfoRow label="Thời hạn" value={dateRangeLabel} />
          ) : null}
          {scheduleLines.length > 0 ? (
            <InfoRow label="Lịch học" value={scheduleLines.join("\n")} />
          ) : (
            <InfoRow label="Lịch học" value="Chưa có lịch học" />
          )}
          {enrollment.studentPerson?.fullName ? (
            <InfoRow label="Học viên" value={enrollment.studentPerson.fullName} />
          ) : null}
          {effectiveStatus ? (
            <InfoRow label="Trạng thái" value={effectiveStatus} />
          ) : null}
        </SurfaceCard>

        {historyPath ? (
          <SurfaceCard>
            <ThemedText type="action" style={styles.blackText}>
              Thanh toán
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(asHref(historyPath))}
            >
              <ThemedText type="action" style={styles.primaryText}>
                Xem giao dịch mua khóa học ›
              </ThemedText>
            </Pressable>
          </SurfaceCard>
        ) : null}
      </View>
    );
  };

  return (
    <StackScreenLayout
      title={resolveDetailTitle(
        enrollment ? { courseName } : undefined,
        { fallback: "Chi tiết khóa học" },
      )}
      refreshing={isRefreshing}
      onRefresh={trimmedEnrollmentId && canReadEnrollment ? handleRefresh : undefined}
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
      {renderBody()}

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
          <InfoRow label="Khóa học" value={courseName} />
          {matchedPurchase?.purchase.trainingPlanName ? (
            <InfoRow
              label="Gói học"
              value={matchedPurchase.purchase.trainingPlanName}
            />
          ) : null}
          {dateRangeLabel ? (
            <InfoRow label="Thời hạn" value={dateRangeLabel} />
          ) : null}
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
  skeletonGroup: {
    gap: 10,
  },
  blackText: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  primaryText: {
    color: Colors.light.primary,
  },
  destructiveText: {
    color: Colors.light.primary,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundSelected,
  },
  statusBannerText: {
    flex: 1,
    color: Colors.light.textSecondary,
  },
  errorBanner: {
    backgroundColor: Colors.light.errorSoft,
  },
  errorBannerText: {
    flex: 1,
    color: Colors.light.error,
  },
  bannerRetryButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 64,
  },
  stateTitle: {
    color: Colors.light.text,
    textAlign: "center",
  },
  stateDescription: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  retryText: {
    color: Colors.light.surface,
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
