import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronDown, ChevronRight, Clock } from "reicon-react-native";

import type {
  BranchCourseScheduleItem,
  BranchSimpleResponse,
} from "@/features/branch";
import {
  WeekdayCode,
  WeekdayLabel,
} from "@/features/course/constants/schedule.constants";
import { SessionTypeLabel } from "@/features/training-plan/constants/training-plan.constants";
import { AppIcon } from "@/shared/ui/AppIcon";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { ThemedText } from "@/shared/ui/ThemedText";
import { TimePickerSheet } from "@/shared/ui/TimePickerSheet";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminField,
  AdminInfoBanner,
  AdminLoadingState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, colorPrimitives, hexToRgba, radii } from "@/theme";

import {
  computeDurationMinutes,
  findOverlappingBranchSchedule,
  formatWeekdayLabel,
  getIsoWeekday,
  toHm,
} from "../domain/classSessionCreateValidation";
import { BranchPickerSheet } from "./BranchPickerSheet";
import { SessionCreationContextSkeleton } from "./ClassSessionSkeletons";

function formatDisplayDate(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return "Chọn ngày tập";
  const [, y, m, d] = match;
  const iso = getIsoWeekday(ymd);
  const weekday = formatWeekdayLabel(iso);
  return `${weekday}, ${d}/${m}/${y}`;
}

// ---------------------------------------------------------------------------
// Bước 1: Chọn khóa học
// ---------------------------------------------------------------------------

export function CourseStepContent({
  courseName,
  loading,
  errorMessage,
  onOpenCoursePicker,
}: {
  courseName?: string;
  loading: boolean;
  errorMessage?: string | null;
  onOpenCoursePicker: () => void;
}) {
  return (
    <View style={styles.stepBody}>
      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          KHÓA HỌC
        </ThemedText>
        <Pressable
          testID="step-course-picker-trigger"
          accessibilityRole="button"
          accessibilityLabel="Chọn khóa học"
          onPress={onOpenCoursePicker}
          style={({ pressed }) => [
            styles.selectCard,
            activeEffect(pressed, "pressedHighlight"),
          ]}
        >
          <View style={styles.selectCopy}>
            <ThemedText type="body" style={styles.boldText} numberOfLines={1}>
              {courseName ?? "Chọn khóa học"}
            </ThemedText>
            <ThemedText
              type="caption"
              themeColor="textSecondary"
              numberOfLines={1}
            >
              {courseName ? "Nhấn để đổi khóa học" : "Nhấn để chọn khóa học"}
            </ThemedText>
          </View>
          <AppIcon icon={<ChevronDown />} size={20} color={Colors.light.icon} />
        </Pressable>
      </View>

      {loading ? (
        <SessionCreationContextSkeleton />
      ) : errorMessage ? (
        <AdminInfoBanner tone="warning">{errorMessage}</AdminInfoBanner>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bước 2: Chọn cơ sở & ngày tập
// ---------------------------------------------------------------------------

export function BranchDateStepContent({
  selectedBranch,
  sessionDate,
  onSelectBranch,
  onChangeDate,
}: {
  selectedBranch: BranchSimpleResponse | null;
  sessionDate: string;
  onSelectBranch: (branch: BranchSimpleResponse) => void;
  onChangeDate: (ymd: string) => void;
}) {
  const [branchSheetOpen, setBranchSheetOpen] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);

  return (
    <View style={styles.stepBody}>
      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          CƠ SỞ & NGÀY TẬP
        </ThemedText>
        <AdminCard style={styles.card}>
          <Pressable
            testID="step-branch-picker-trigger"
            accessibilityRole="button"
            accessibilityLabel="Chọn cơ sở"
            onPress={() => setBranchSheetOpen(true)}
            style={({ pressed }) => [
              styles.rowItem,
              activeEffect(pressed, "pressedHighlight"),
            ]}
          >
            <ThemedText type="body" themeColor="textSecondary">
              Cơ sở
            </ThemedText>
            <View style={styles.rowRight}>
              <ThemedText type="body" style={styles.boldText} numberOfLines={1}>
                {selectedBranch?.name ?? "Chọn cơ sở"}
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.icon}
              />
            </View>
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            testID="step-date-picker-trigger"
            accessibilityRole="button"
            accessibilityLabel="Chọn ngày tập"
            onPress={() => setDateSheetOpen(true)}
            style={({ pressed }) => [
              styles.rowItem,
              activeEffect(pressed, "pressedHighlight"),
            ]}
          >
            <ThemedText type="body" themeColor="textSecondary">
              Ngày tập
            </ThemedText>
            <View style={styles.rowRight}>
              <ThemedText type="body" style={styles.boldText}>
                {formatDisplayDate(sessionDate)}
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.icon}
              />
            </View>
          </Pressable>
        </AdminCard>
      </View>

      <BranchPickerSheet
        visible={branchSheetOpen}
        selectedBranchId={selectedBranch?.branchId}
        onSelect={onSelectBranch}
        onClose={() => setBranchSheetOpen(false)}
      />

      <DatePickerSheet
        visible={dateSheetOpen}
        title="Chọn ngày tập"
        value={sessionDate}
        onConfirm={(ymd) => {
          onChangeDate(ymd);
          setDateSheetOpen(false);
        }}
        onClose={() => setDateSheetOpen(false)}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bước 3: Lịch cố định của cơ sở & Giờ tập
// ---------------------------------------------------------------------------

export function ScheduleTimeStepContent({
  branchName,
  branchSchedules,
  branchSchedulesLoading,
  branchSchedulesError,
  onRetryBranchSchedules,
  sessionDate,
  startTime,
  endTime,
  timeError,
  onChangeStartTime,
  onChangeEndTime,
}: {
  branchName?: string | null;
  branchSchedules: BranchCourseScheduleItem[];
  branchSchedulesLoading: boolean;
  branchSchedulesError: boolean;
  onRetryBranchSchedules: () => void;
  sessionDate: string;
  startTime: string;
  endTime: string;
  timeError?: string;
  onChangeStartTime: (hm: string) => void;
  onChangeEndTime: (hm: string) => void;
}) {
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);

  const sessionIsoWeekday = getIsoWeekday(sessionDate);
  const ISO_TO_WEEKDAY_KEY: Record<number, string> = {
    1: "MONDAY",
    2: "TUESDAY",
    3: "WEDNESDAY",
    4: "THURSDAY",
    5: "FRIDAY",
    6: "SATURDAY",
    7: "SUNDAY",
  };
  const sessionWeekdayKey = sessionIsoWeekday
    ? ISO_TO_WEEKDAY_KEY[sessionIsoWeekday]
    : undefined;

  const activeSchedules = useMemo(
    () =>
      branchSchedules
        .filter((item) => {
          if (item.status !== "ACTIVE") return false;
          if (sessionWeekdayKey && item.weekday !== sessionWeekdayKey) return false;
          if (sessionDate && item.startDate && sessionDate < item.startDate) return false;
          if (sessionDate && item.endDate && sessionDate > item.endDate) return false;
          return true;
        })
        .sort(
          (a, b) =>
            (WeekdayCode[a.weekday] ?? 99) - (WeekdayCode[b.weekday] ?? 99) ||
            a.startTime.localeCompare(b.startTime),
        ),
    [branchSchedules, sessionDate, sessionWeekdayKey],
  );

  const overlappingId = useMemo(
    () =>
      findOverlappingBranchSchedule({
        sessionDate,
        startTime,
        endTime,
        branchSchedules: activeSchedules,
      })?.courseScheduleId,
    [activeSchedules, endTime, sessionDate, startTime],
  );

  const duration = computeDurationMinutes(startTime, endTime);

  return (
    <View style={styles.stepBody}>
      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          {branchName ? `LỊCH CỐ ĐỊNH TẠI ${branchName.toUpperCase()}` : "LỊCH CỐ ĐỊNH CỦA CƠ SỞ"}
        </ThemedText>

        {branchSchedulesLoading ? (
          <AdminLoadingState />
        ) : branchSchedulesError ? (
          <AdminCard style={styles.stateCard}>
            <AdminEmptyState message="Không thể tải lịch học của cơ sở." />
            <AdminButton
              label="Thử lại"
              variant="secondary"
              onPress={onRetryBranchSchedules}
            />
          </AdminCard>
        ) : activeSchedules.length === 0 ? (
          <AdminCard style={styles.stateCard}>
            <ThemedText type="bodySmall" themeColor="textSecondary">
              {sessionIsoWeekday
                ? `Không có lịch cố định vào ${formatWeekdayLabel(sessionIsoWeekday)} tại cơ sở này.`
                : "Cơ sở chưa có lịch học cố định đang hoạt động."}
            </ThemedText>
          </AdminCard>
        ) : (
          <View style={styles.scheduleGrid}>
            {activeSchedules.map((item) => {
              const isOverlap = item.courseScheduleId === overlappingId;
              const weekdayText = WeekdayLabel[item.weekday] ?? item.weekday;
              const sessionTypeText =
                SessionTypeLabel[item.sessionType] ?? item.sessionType;

              return (
                <View
                  key={item.courseScheduleId}
                  style={[
                    styles.scheduleChip,
                    isOverlap ? styles.scheduleChipOverlap : null,
                  ]}
                >
                  <View style={styles.scheduleChipHeader}>
                    <ThemedText
                      type="bodySmall"
                      style={[
                        styles.boldText,
                        isOverlap ? styles.overlapText : null,
                      ]}
                    >
                      {weekdayText}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {sessionTypeText}
                    </ThemedText>
                  </View>
                  <ThemedText
                    type="body"
                    style={[
                      styles.boldText,
                      isOverlap ? styles.overlapText : null,
                    ]}
                  >
                    {toHm(item.startTime)} – {toHm(item.endTime)}
                  </ThemedText>
                  {isOverlap ? (
                    <ThemedText type="caption" style={styles.overlapText}>
                      Trùng khung giờ
                    </ThemedText>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          GIỜ TẬP BUỔI HỌC
        </ThemedText>
        <AdminCard style={styles.card}>
          <View style={styles.timeRow}>
            <Pressable
              testID="step-start-time-trigger"
              accessibilityRole="button"
              accessibilityLabel="Chọn giờ bắt đầu"
              onPress={() => setTimePicker("start")}
              style={({ pressed }) => [
                styles.timeBox,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <ThemedText type="caption" themeColor="textSecondary">
                Bắt đầu
              </ThemedText>
              <View style={styles.timeValueRow}>
                <AppIcon icon={<Clock />} size={16} color={Colors.light.primary} />
                <ThemedText type="subtitle" style={styles.boldText}>
                  {toHm(startTime)}
                </ThemedText>
              </View>
            </Pressable>

            <ThemedText type="body" themeColor="textSecondary">
              –
            </ThemedText>

            <Pressable
              testID="step-end-time-trigger"
              accessibilityRole="button"
              accessibilityLabel="Chọn giờ kết thúc"
              onPress={() => setTimePicker("end")}
              style={({ pressed }) => [
                styles.timeBox,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <ThemedText type="caption" themeColor="textSecondary">
                Kết thúc
              </ThemedText>
              <View style={styles.timeValueRow}>
                <AppIcon icon={<Clock />} size={16} color={Colors.light.primary} />
                <ThemedText type="subtitle" style={styles.boldText}>
                  {toHm(endTime)}
                </ThemedText>
              </View>
            </Pressable>
          </View>

          <View style={styles.durationRow}>
            <ThemedText type="caption" themeColor="textSecondary">
              {duration !== null
                ? `Thời lượng: ${duration} phút`
                : "Giờ kết thúc phải lớn hơn giờ bắt đầu"}
            </ThemedText>
          </View>
        </AdminCard>

        {timeError ? (
          <AdminInfoBanner tone="warning">{timeError}</AdminInfoBanner>
        ) : null}
      </View>

      <TimePickerSheet
        visible={timePicker !== null}
        title={timePicker === "end" ? "Giờ kết thúc" : "Giờ bắt đầu"}
        value={timePicker === "end" ? endTime : startTime}
        onConfirm={(hm) => {
          if (timePicker === "end") onChangeEndTime(hm);
          else onChangeStartTime(hm);
          setTimePicker(null);
        }}
        onClose={() => setTimePicker(null)}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bước 4: Tổng kết (chỉ đọc) + Thành viên (không edit) + Ghi chú
// ---------------------------------------------------------------------------

export function SummaryStepContent({
  courseName,
  branchName,
  sessionDate,
  startTime,
  endTime,
  coachCount,
  studentCount,
  note,
  onPressCoach,
  onPressStudent,
  onChangeNote,
}: {
  courseName: string;
  branchName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  coachCount: number;
  studentCount: number;
  note: string;
  onPressCoach: () => void;
  onPressStudent: () => void;
  onChangeNote: (text: string) => void;
}) {
  const [showNote, setShowNote] = useState(note.trim().length > 0);
  const duration = computeDurationMinutes(startTime, endTime);

  return (
    <View style={styles.stepBody}>
      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          TỔNG QUAN BUỔI TẬP
        </ThemedText>
        <AdminCard style={styles.card}>
          <View style={styles.rowItem}>
            <ThemedText type="body" themeColor="textSecondary">
              Khóa học
            </ThemedText>
            <ThemedText type="body" style={styles.boldText} numberOfLines={1}>
              {courseName}
            </ThemedText>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowItem}>
            <ThemedText type="body" themeColor="textSecondary">
              Cơ sở
            </ThemedText>
            <ThemedText type="body" style={styles.boldText} numberOfLines={1}>
              {branchName}
            </ThemedText>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowItem}>
            <ThemedText type="body" themeColor="textSecondary">
              Ngày tập
            </ThemedText>
            <ThemedText type="body" style={styles.boldText}>
              {formatDisplayDate(sessionDate)}
            </ThemedText>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowItem}>
            <ThemedText type="body" themeColor="textSecondary">
              Giờ tập
            </ThemedText>
            <ThemedText type="body" style={styles.boldText}>
              {toHm(startTime)} – {toHm(endTime)}
              {duration !== null ? ` (${duration} phút)` : ""}
            </ThemedText>
          </View>
        </AdminCard>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          THÀNH VIÊN
        </ThemedText>
        <AdminCard style={styles.card}>
          <Pressable
            testID="step-summary-coach-trigger"
            accessibilityRole="button"
            accessibilityLabel="Chọn huấn luyện viên"
            onPress={onPressCoach}
            style={({ pressed }) => [
              styles.rowItem,
              activeEffect(pressed, "pressedHighlight"),
            ]}
          >
            <ThemedText type="body">Huấn luyện viên</ThemedText>
            <View style={styles.rowRight}>
              <ThemedText type="body" style={styles.boldText}>
                {coachCount} người
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.icon}
              />
            </View>
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            testID="step-summary-student-trigger"
            accessibilityRole="button"
            accessibilityLabel="Chọn học viên"
            onPress={onPressStudent}
            style={({ pressed }) => [
              styles.rowItem,
              activeEffect(pressed, "pressedHighlight"),
            ]}
          >
            <ThemedText type="body">Học viên</ThemedText>
            <View style={styles.rowRight}>
              <ThemedText type="body" style={styles.boldText}>
                {studentCount} người
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.icon}
              />
            </View>
          </Pressable>
        </AdminCard>
      </View>

      {showNote ? (
        <AdminField
          label="Ghi chú"
          value={note}
          onChangeText={onChangeNote}
          placeholder="Nhập ghi chú buổi tập (không bắt buộc)"
          multiline
        />
      ) : (
        <Pressable
          testID="step-summary-add-note"
          accessibilityRole="button"
          onPress={() => setShowNote(true)}
          style={styles.addNoteBtn}
        >
          <ThemedText type="bodySmall" themeColor="textSecondary">
            + Thêm ghi chú
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stepBody: {
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    letterSpacing: 0.6,
    fontWeight: "700",
  },
  selectCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  selectCopy: {
    flex: 1,
    gap: 2,
  },
  card: {
    paddingVertical: 4,
  },
  stateCard: {
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  rowItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  boldText: {
    fontWeight: "700",
  },
  scheduleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  scheduleChip: {
    flexGrow: 1,
    minWidth: "46%",
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    gap: 4,
  },
  scheduleChipOverlap: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(colorPrimitives.red[100], 0.45),
  },
  scheduleChipHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  overlapText: {
    color: Colors.light.primary,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  timeBox: {
    flex: 1,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.background,
    gap: 4,
  },
  timeValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  durationRow: {
    paddingBottom: 8,
  },
  addNoteBtn: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
});
