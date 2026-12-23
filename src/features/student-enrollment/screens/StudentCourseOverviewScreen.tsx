import { isAxiosError } from "axios";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Calendar, ChevronLeft, ChevronRight } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import {
  CourseLevelLabel,
  CourseStatusLabel,
  type CourseLevel,
  type CourseStatus,
} from "@/features/course/constants/course.constants";
import {
  WeekdayLabel,
  type Weekday,
} from "@/features/course/constants/schedule.constants";
import {
  BeltLabel,
  PersonStatusLabel,
  type Belt,
  type PersonStatus,
} from "@/features/person/constants/person.constants";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { PrimaryActionButton } from "@/shared/ui/commerce/CommercePrimitives";
import { formatTimeStringHM } from "@/shared/utils/dateTime";
import {
  Colors,
  Spacing,
  activeEffect,
  colorPrimitives,
  radii,
  typography,
} from "@/theme";

import type { StudentCourseOverviewPackage } from "../api/student-enrollment.dto";
import { StudentEnrollmentStatusLabel } from "../constants/student-enrollment.constants";
import {
  formatAttendanceRate,
  formatGenderLabel,
  formatIsoDateToDMY,
  formatPackageMeta,
  formatScheduleSessionType,
  formatYearMonthLabel,
  getEarliestJoinDate,
  getPackageProgress,
  getPrimaryBranchName,
  getRemainingDaysLabel,
  getYearMonthRange,
  shiftYearMonth,
} from "../domain/studentCourseOverview";
import {
  useCancelStudentEnrollmentMutation,
  useStudentCourseOverview,
} from "../queries/studentEnrollmentQueries";

export type StudentCourseOverviewScreenProps = {
  courseId: string;
  personId: string;
};

export function StudentCourseOverviewScreen({
  courseId,
  personId,
}: StudentCourseOverviewScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const canDelete = useCan(Permission.STUDENT_ENROLLMENT_DELETE);

  const [selectedMonth, setSelectedMonth] = useState<string | undefined>(
    undefined,
  );
  const [schedulesSheetVisible, setSchedulesSheetVisible] = useState(false);
  const [terminateSheetVisible, setTerminateSheetVisible] = useState(false);
  const [pendingTerminatePkg, setPendingTerminatePkg] =
    useState<StudentCourseOverviewPackage | null>(null);

  const overviewQuery = useStudentCourseOverview(
    courseId,
    personId,
    selectedMonth,
  );
  const cancelMutation = useCancelStudentEnrollmentMutation();

  const data = overviewQuery.data;
  const activePackages = data?.activePackages ?? [];
  const attendanceStats = data?.attendanceStats;
  const effectiveMonth = selectedMonth ?? attendanceStats?.month;

  const totalScheduleCount = useMemo(
    () => activePackages.reduce((sum, pkg) => sum + pkg.schedules.length, 0),
    [activePackages],
  );

  const errorMessage = useMemo(() => {
    const error = overviewQuery.error;
    if (!error) return null;
    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 404) {
        return "Không tìm thấy thông tin đăng ký khóa học của học viên hoặc bạn không có quyền xem.";
      }
      if (status === 403) {
        return "Bạn không có quyền xem thông tin đăng ký học này.";
      }
      if (status === 400) {
        return "Tham số tháng thống kê không hợp lệ.";
      }
    }
    return "Không thể tải chi tiết đăng ký học. Vui lòng thử lại.";
  }, [overviewQuery.error]);

  const handleOpenProfile = () => {
    if (!data) return;
    router.push(
      `/students/${data.student.personId}?title=${encodeURIComponent(data.student.fullName)}` as never,
    );
  };

  const handleOpenAttendanceHistory = () => {
    if (!data) return;
    const range = getYearMonthRange(attendanceStats?.month ?? effectiveMonth);
    const params = new URLSearchParams();
    params.set("courseId", data.course.courseId);
    params.set("courseName", data.course.name);
    params.set("studentPersonId", data.student.personId);
    params.set("studentName", data.student.fullName);
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    router.push(`/history/student?${params.toString()}` as never);
  };

  const handlePressTerminate = () => {
    if (activePackages.length === 0) return;
    if (activePackages.length === 1) {
      setPendingTerminatePkg(activePackages[0]);
      return;
    }
    setTerminateSheetVisible(true);
  };

  const handleConfirmTerminate = async () => {
    if (!pendingTerminatePkg) return;
    const target = pendingTerminatePkg;
    try {
      await cancelMutation.mutateAsync(target.studentEnrollmentId);
      setPendingTerminatePkg(null);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(`/courses/${courseId}/members/students` as never);
      }
      toast.show({
        message: "Đã chấm dứt tham gia gói tập.",
        variant: "success",
      });
    } catch (error) {
      setPendingTerminatePkg(null);
      const apiMessage = isAxiosError(error)
        ? ((
            error.response?.data as
              | { message?: string; detail?: string }
              | undefined
          )?.message ??
          (
            error.response?.data as
              | { message?: string; detail?: string }
              | undefined
          )?.detail)
        : undefined;
      toast.show({
        message: apiMessage?.trim() || "Không thể chấm dứt tham gia khóa học.",
        variant: "error",
      });
    }
  };

  const studentMeta = useMemo(() => {
    if (!data) return "";
    const parts: string[] = [];
    if (data.student.personCode) parts.push(data.student.personCode);
    const genderLabel = formatGenderLabel(data.student.gender);
    if (genderLabel) parts.push(genderLabel);
    if (data.student.status && data.student.status !== "ACTIVE") {
      parts.push(
        PersonStatusLabel[data.student.status as PersonStatus] ??
          data.student.status,
      );
    }
    return parts.join(" · ");
  }, [data]);

  const beltLabel = data?.student.currentBelt
    ? (BeltLabel[data.student.currentBelt as Belt] ?? data.student.currentBelt)
    : null;

  const courseLevelLabel = data?.course.level
    ? (CourseLevelLabel[data.course.level as CourseLevel] ?? data.course.level)
    : null;

  const primaryBranchName = useMemo(
    () => getPrimaryBranchName(activePackages),
    [activePackages],
  );

  const courseSubtitle = primaryBranchName ?? courseLevelLabel;

  const joinDate = useMemo(
    () => getEarliestJoinDate(activePackages),
    [activePackages],
  );

  const isEnrolledActive = activePackages.length > 0;
  const canTerminate = Boolean(data && canDelete && isEnrolledActive);
  const registrationBadgeLabel = isEnrolledActive
    ? "Đang tập luyện"
    : data?.course.status
      ? (CourseStatusLabel[data.course.status as CourseStatus] ??
        data.course.status)
      : "Chưa có gói hiệu lực";

  return (
    <StackScreenLayout
      title="Chi tiết đăng ký học"
      refreshing={overviewQuery.isRefetching}
      onRefresh={() => {
        void overviewQuery.refetch();
      }}
      contentContainerStyle={[
        styles.content,
        canTerminate ? styles.contentWithFloatingBar : null,
      ]}
      floatingContent={
        canTerminate ? (
          <FloatingActionBar
            compact
            actions={[
              {
                key: "terminate-enrollment",
                label: "Chấm dứt tham gia khóa học",
                variant: "outline",
                requiresNetwork: true,
                disabled: cancelMutation.isPending,
                loading: cancelMutation.isPending,
                onPress: handlePressTerminate,
              },
            ]}
          />
        ) : undefined
      }
    >
      {overviewQuery.isPending ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <ThemedText type="bodySmall" style={styles.secondaryText}>
            Đang tải chi tiết đăng ký học...
          </ThemedText>
        </View>
      ) : overviewQuery.isError || !data ? (
        <View style={styles.stateContainer}>
          <ThemedText type="bodySmall" style={styles.errorStateText}>
            {errorMessage ?? "Không tìm thấy dữ liệu."}
          </ThemedText>
          <PrimaryActionButton
            title="Thử lại"
            variant="outline"
            onPress={() => void overviewQuery.refetch()}
          />
        </View>
      ) : (
        <>
          {/* Student Profile Card */}
          <View style={styles.card}>
            <View style={styles.profileRow}>
              <UserAvatar
                name={data.student.fullName}
                imageUrl={data.student.avatarUrl}
                gender={data.student.gender}
                size={68}
                style={styles.avatarFallback}
              />
              <View style={styles.profileInfo}>
                <ThemedText
                  type="heading"
                  style={styles.studentName}
                  numberOfLines={2}
                >
                  {data.student.fullName}
                </ThemedText>
                {studentMeta ? (
                  <ThemedText
                    type="bodySmall"
                    style={styles.studentMeta}
                    numberOfLines={1}
                  >
                    {studentMeta}
                  </ThemedText>
                ) : null}
                {beltLabel ? (
                  <View style={styles.beltBadge}>
                    <ThemedText
                      type="featureLabel"
                      style={styles.beltBadgeText}
                    >
                      {beltLabel}
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
            <View style={styles.profileFooter}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xem hồ sơ học viên"
                hitSlop={8}
                onPress={handleOpenProfile}
                style={({ pressed }) => [
                  styles.profileLink,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <ThemedText type="featureLabel" style={styles.profileLinkText}>
                  Xem hồ sơ học viên
                </ThemedText>
                <AppIcon
                  icon={<ChevronRight />}
                  size={16}
                  color={Colors.light.primary}
                />
              </Pressable>
            </View>
          </View>

          {/* Section: Thông tin đăng ký */}
          <View style={styles.section}>
            <ThemedText type="title" style={styles.sectionTitle}>
              Thông tin đăng ký
            </ThemedText>
            <View style={styles.card}>
              <View style={styles.courseHeaderRow}>
                <View style={styles.flex}>
                  <ThemedText
                    type="title"
                    style={styles.courseName}
                    numberOfLines={2}
                  >
                    {data.course.name}
                  </ThemedText>
                  {courseSubtitle ? (
                    <ThemedText
                      type="bodySmall"
                      style={styles.courseSubtitle}
                      numberOfLines={1}
                    >
                      {courseSubtitle}
                    </ThemedText>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    isEnrolledActive
                      ? styles.statusBadgeSuccess
                      : styles.statusBadgeNeutral,
                  ]}
                >
                  <ThemedText
                    type="featureLabel"
                    style={[
                      styles.statusBadgeText,
                      isEnrolledActive
                        ? styles.statusBadgeTextSuccess
                        : styles.statusBadgeTextNeutral,
                    ]}
                  >
                    {registrationBadgeLabel}
                  </ThemedText>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <ThemedText type="bodySmall" style={styles.secondaryText}>
                  Ngày tham gia khóa học
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.infoValue}>
                  {formatIsoDateToDMY(joinDate)}
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Section: Gói tập hiện tại */}
          <View style={styles.section}>
            <ThemedText type="title" style={styles.sectionTitle}>
              {activePackages.length > 1
                ? `Gói tập hiện tại (${activePackages.length})`
                : "Gói tập hiện tại"}
            </ThemedText>
            {activePackages.length === 0 ? (
              <View style={styles.card}>
                <ThemedText type="bodySmall" style={styles.secondaryText}>
                  Hiện chưa có gói tập nào đang hiệu lực trong khóa học này.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.packageList}>
                {activePackages.map((pkg) => {
                  const remainingLabel = getRemainingDaysLabel(
                    data.asOfDate,
                    pkg.endDate,
                  );
                  const progress = getPackageProgress(
                    pkg.startDate,
                    pkg.endDate,
                    data.asOfDate,
                  );
                  const packageMeta = formatPackageMeta(pkg);

                  return (
                    <View key={pkg.studentEnrollmentId} style={styles.card}>
                      <View style={styles.packageHeaderRow}>
                        <ThemedText
                          type="heading"
                          style={styles.packageTitle}
                          numberOfLines={2}
                        >
                          {pkg.packageLabel}
                        </ThemedText>
                        {remainingLabel ? (
                          <ThemedText
                            type="featureLabel"
                            style={styles.remainingText}
                          >
                            {remainingLabel}
                          </ThemedText>
                        ) : null}
                      </View>

                      {packageMeta ? (
                        <ThemedText
                          type="bodySmall"
                          style={styles.packageMetaText}
                        >
                          {packageMeta}
                        </ThemedText>
                      ) : null}

                      <View style={styles.datesRow}>
                        <View style={styles.dateCol}>
                          <ThemedText type="bodySmall" style={styles.dateLabel}>
                            Ngày bắt đầu
                          </ThemedText>
                          <ThemedText type="bodySmall" style={styles.dateValue}>
                            {formatIsoDateToDMY(pkg.startDate)}
                          </ThemedText>
                        </View>
                        <View style={styles.dateCol}>
                          <ThemedText type="bodySmall" style={styles.dateLabel}>
                            Ngày hết hạn
                          </ThemedText>
                          <ThemedText type="bodySmall" style={styles.dateValue}>
                            {formatIsoDateToDMY(pkg.endDate)}
                          </ThemedText>
                        </View>
                      </View>

                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${Math.round(progress * 100)}%` },
                          ]}
                        />
                      </View>

                      <View style={styles.divider} />

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Quản lý gói tập ${pkg.packageLabel}`}
                        onPress={() =>
                          router.push(
                            `/admin/student-enrollment-schedules/${pkg.studentEnrollmentId}` as never,
                          )
                        }
                        style={({ pressed }) => [
                          styles.cardFooterAction,
                          activeEffect(pressed, "pressed"),
                        ]}
                      >
                        <ThemedText
                          type="bodySmall"
                          style={styles.cardFooterActionText}
                        >
                          Quản lý gói tập
                        </ThemedText>
                        <AppIcon
                          icon={<ChevronRight />}
                          size={18}
                          color={Colors.light.textSecondary}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Section: Tập luyện tháng này */}
          <View style={styles.section}>
            <View style={styles.statsHeaderRow}>
              <ThemedText type="title" style={styles.sectionTitle}>
                Tập luyện tháng này
              </ThemedText>
              {effectiveMonth ? (
                <View style={styles.monthSwitcher}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tháng trước"
                    hitSlop={8}
                    onPress={() =>
                      setSelectedMonth(shiftYearMonth(effectiveMonth, -1))
                    }
                    style={({ pressed }) => [
                      styles.monthButton,
                      activeEffect(pressed, "pressed"),
                    ]}
                  >
                    <AppIcon
                      icon={<ChevronLeft />}
                      size={16}
                      color={Colors.light.textSecondary}
                    />
                  </Pressable>
                  <ThemedText type="featureLabel" style={styles.monthLabel}>
                    {formatYearMonthLabel(effectiveMonth)}
                  </ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tháng sau"
                    hitSlop={8}
                    onPress={() =>
                      setSelectedMonth(shiftYearMonth(effectiveMonth, 1))
                    }
                    style={({ pressed }) => [
                      styles.monthButton,
                      activeEffect(pressed, "pressed"),
                    ]}
                  >
                    <AppIcon
                      icon={<ChevronRight />}
                      size={16}
                      color={Colors.light.textSecondary}
                    />
                  </Pressable>
                </View>
              ) : null}
            </View>

            <View style={styles.statsCard}>
              <View style={styles.statsGrid}>
                <View style={styles.statColumn}>
                  <ThemedText style={[styles.statNumber, styles.statPresent]}>
                    {attendanceStats?.presentCount ?? 0}
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.statLabel}>
                    Có mặt
                  </ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statColumn}>
                  <ThemedText style={[styles.statNumber, styles.statAbsent]}>
                    {attendanceStats?.absentCount ?? 0}
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.statLabel}>
                    Vắng mặt
                  </ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statColumn}>
                  <ThemedText style={[styles.statNumber, styles.statRate]}>
                    {formatAttendanceRate(attendanceStats?.attendanceRate ?? 0)}
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.statLabel}>
                    Tỷ lệ tham gia
                  </ThemedText>
                </View>
              </View>

              {attendanceStats && attendanceStats.totalRecords > 0 ? (
                <>
                  <View style={styles.divider} />
                  <ThemedText type="caption" style={styles.statsBreakdown}>
                    {`Tổng ${attendanceStats.totalRecords} buổi · Học bù: ${attendanceStats.makeupCount} · Đi muộn: ${attendanceStats.lateCount} · Có phép: ${attendanceStats.excusedCount}`}
                  </ThemedText>
                </>
              ) : null}
            </View>
          </View>

          {/* Navigation Menu Card */}
          <View style={styles.menuCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lịch tập đã đăng ký"
              onPress={() => setSchedulesSheetVisible(true)}
              style={({ pressed }) => [
                styles.menuRow,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <AppIcon
                icon={<Calendar />}
                size={24}
                color={Colors.light.primary}
              />
              <ThemedText type="action" style={styles.menuLabel}>
                Lịch tập đã đăng ký
              </ThemedText>
              {totalScheduleCount > 0 ? (
                <View style={styles.countPill}>
                  <ThemedText type="caption" style={styles.countPillText}>
                    {totalScheduleCount}
                  </ThemedText>
                </View>
              ) : null}
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lịch sử điểm danh"
              onPress={handleOpenAttendanceHistory}
              style={({ pressed }) => [
                styles.menuRow,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <AppIcon
                icon={<Calendar />}
                size={24}
                color={Colors.light.primary}
              />
              <ThemedText type="action" style={styles.menuLabel}>
                Lịch sử điểm danh
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          </View>
        </>
      )}

      {/* Registered Schedules Bottom Sheet */}
      <BottomSheetWindow
        visible={schedulesSheetVisible}
        onClose={() => setSchedulesSheetVisible(false)}
        title="Lịch tập đã đăng ký"
        keyboardAware={false}
      >
        <View style={styles.sheetContent}>
          {activePackages.length === 0 || totalScheduleCount === 0 ? (
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Chưa có lịch tập đang hiệu lực.
            </ThemedText>
          ) : (
            activePackages.map((pkg) => (
              <View key={pkg.studentEnrollmentId} style={styles.sheetGroup}>
                <ThemedText type="featureLabel" style={styles.sheetGroupTitle}>
                  {pkg.packageLabel}
                </ThemedText>
                {pkg.schedules.length === 0 ? (
                  <ThemedText type="bodySmall" style={styles.secondaryText}>
                    Gói này chưa có lịch tập đang hoạt động.
                  </ThemedText>
                ) : (
                  pkg.schedules.map((schedule) => {
                    const weekday =
                      WeekdayLabel[schedule.weekday as Weekday] ??
                      schedule.weekday;
                    const sessionType = formatScheduleSessionType(
                      schedule.sessionType,
                    );
                    return (
                      <View
                        key={schedule.courseScheduleId}
                        style={styles.scheduleItem}
                      >
                        <View style={styles.scheduleItemTop}>
                          <ThemedText
                            type="bodySmall"
                            style={styles.scheduleItemTitle}
                          >
                            {`${weekday} · ${formatTimeStringHM(schedule.startTime)} - ${formatTimeStringHM(schedule.endTime)}`}
                          </ThemedText>
                          {sessionType ? (
                            <View style={styles.sessionTypeBadge}>
                              <ThemedText
                                type="caption"
                                style={styles.sessionTypeText}
                              >
                                {sessionType}
                              </ThemedText>
                            </View>
                          ) : null}
                        </View>
                        {schedule.branchName ? (
                          <ThemedText
                            type="bodySmall"
                            style={styles.secondaryText}
                          >
                            {schedule.branchName}
                          </ThemedText>
                        ) : null}
                        {schedule.branchAddress ? (
                          <ThemedText
                            type="caption"
                            style={styles.scheduleAddress}
                          >
                            {schedule.branchAddress}
                          </ThemedText>
                        ) : null}
                        <ThemedText
                          type="caption"
                          style={styles.scheduleAddress}
                        >
                          {`Hiệu lực: ${formatIsoDateToDMY(schedule.effectiveFrom)} → ${formatIsoDateToDMY(schedule.effectiveTo)}`}
                        </ThemedText>
                      </View>
                    );
                  })
                )}
              </View>
            ))
          )}
        </View>
      </BottomSheetWindow>

      {/* Pick Package to Terminate (when multiple activePackages exist) */}
      <BottomSheetWindow
        visible={terminateSheetVisible}
        onClose={() => setTerminateSheetVisible(false)}
        title="Chọn gói tập cần chấm dứt"
        keyboardAware={false}
      >
        <View style={styles.sheetContent}>
          {activePackages.map((pkg) => (
            <Pressable
              key={pkg.studentEnrollmentId}
              accessibilityRole="button"
              onPress={() => {
                setTerminateSheetVisible(false);
                setPendingTerminatePkg(pkg);
              }}
              style={({ pressed }) => [
                styles.terminateOption,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <View style={styles.flex}>
                <ThemedText type="bodySmall" style={styles.scheduleItemTitle}>
                  {pkg.packageLabel}
                </ThemedText>
                <ThemedText type="caption" style={styles.scheduleAddress}>
                  {`${formatIsoDateToDMY(pkg.startDate)} → ${formatIsoDateToDMY(pkg.endDate)} · ${StudentEnrollmentStatusLabel[pkg.status] ?? pkg.status}`}
                </ThemedText>
              </View>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          ))}
        </View>
      </BottomSheetWindow>

      {/* Terminate Confirmation Dialog */}
      <ConfirmationDialog
        requiresNetwork
        visible={Boolean(pendingTerminatePkg)}
        title="Chấm dứt tham gia khóa học"
        description={
          pendingTerminatePkg
            ? `Bạn có chắc chắn muốn chấm dứt "${pendingTerminatePkg.packageLabel}" của học viên ${data?.student.fullName ?? ""}?`
            : ""
        }
        confirmLabel="Chấm dứt"
        cancelLabel="Hủy"
        confirmVariant="danger"
        pending={cancelMutation.isPending}
        onCancel={() => setPendingTerminatePkg(null)}
        onConfirm={() => {
          void handleConfirmTerminate();
        }}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.threeAndHalf,
  },
  contentWithFloatingBar: {
    paddingBottom: 104,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  errorStateText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    color: Colors.light.text,
    ...typography.title,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    padding: Spacing.threeAndHalf,
    gap: Spacing.twoAndHalf,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.threeAndHalf,
  },
  avatarFallback: {
    backgroundColor: colorPrimitives.blue[100],
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  studentName: {
    color: Colors.light.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
  },
  studentMeta: {
    color: Colors.light.textSecondary,
  },
  beltBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#202020",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.sm + 4,
    marginTop: 2,
  },
  beltBadgeText: {
    color: Colors.light.surface,
    fontWeight: "600",
  },
  profileFooter: {
    alignItems: "flex-end",
  },
  profileLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 2,
  },
  profileLinkText: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  courseHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing.twoAndHalf,
  },
  courseName: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  courseSubtitle: {
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusBadgeSuccess: {
    backgroundColor: Colors.light.successSoft,
  },
  statusBadgeNeutral: {
    backgroundColor: Colors.light.backgroundElement,
  },
  statusBadgeText: {
    fontWeight: "600",
  },
  statusBadgeTextSuccess: {
    color: colorPrimitives.green[700],
  },
  statusBadgeTextNeutral: {
    color: Colors.light.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  infoValue: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  packageList: {
    gap: Spacing.twoAndHalf,
  },
  packageHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  packageTitle: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
  },
  remainingText: {
    color: Colors.light.primary,
    fontWeight: "700",
    marginTop: 2,
  },
  packageMetaText: {
    color: Colors.light.textSecondary,
    marginTop: -4,
  },
  datesRow: {
    flexDirection: "row",
    gap: Spacing.four,
    marginTop: 2,
  },
  dateCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  dateLabel: {
    color: Colors.light.textSecondary,
  },
  dateValue: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: "#E8EAED",
    overflow: "hidden",
    marginTop: 2,
  },
  progressFill: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  cardFooterAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 32,
  },
  cardFooterActionText: {
    color: Colors.light.textSecondary,
  },
  statsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  monthSwitcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  monthButton: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: {
    color: Colors.light.text,
  },
  statsCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    paddingVertical: Spacing.threeAndHalf,
    paddingHorizontal: Spacing.three,
    gap: Spacing.twoAndHalf,
  },
  statsGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  statColumn: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 44,
    backgroundColor: Colors.light.divider,
  },
  statNumber: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "700",
  },
  statPresent: {
    color: colorPrimitives.green[700],
  },
  statAbsent: {
    color: Colors.light.primary,
  },
  statRate: {
    color: Colors.light.text,
  },
  statLabel: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  statsBreakdown: {
    color: Colors.light.textSecondary,
    fontWeight: "500",
    textAlign: "center",
  },
  menuCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.threeAndHalf,
    minHeight: 58,
  },
  menuLabel: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
    marginHorizontal: Spacing.threeAndHalf,
  },
  countPill: {
    backgroundColor: Colors.light.backgroundElement,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  countPillText: {
    color: Colors.light.textSecondary,
  },
  sheetContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  sheetGroup: {
    gap: Spacing.two,
  },
  sheetGroupTitle: {
    color: Colors.light.text,
  },
  scheduleItem: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    padding: Spacing.three,
    gap: 4,
  },
  scheduleItemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  scheduleItemTitle: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
    fontWeight: "600",
  },
  sessionTypeBadge: {
    backgroundColor: Colors.light.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  sessionTypeText: {
    color: Colors.light.primary,
  },
  scheduleAddress: {
    color: Colors.light.textSecondary,
    fontWeight: "400",
  },
  terminateOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
});
