import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import type { BranchCourseScheduleItem } from "@/features/branch";
import {
  WeekdayCode,
  WeekdayLabel,
} from "@/features/course/constants/schedule.constants";
import { SessionTypeLabel } from "@/features/training-plan/constants/training-plan.constants";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, Spacing, hexToRgba, radii } from "@/theme";

import {
  findOverlappingBranchSchedule,
  toHm,
} from "../domain/classSessionCreateValidation";

type BranchSchedulesPreviewSheetProps = {
  visible: boolean;
  branchName?: string | null;
  schedules: BranchCourseScheduleItem[];
  loading?: boolean;
  error?: boolean;
  sessionDate: string;
  startTime: string;
  endTime: string;
  onRetry?: () => void;
  onClose: () => void;
};

export function BranchSchedulesPreviewSheet({
  visible,
  branchName,
  schedules,
  loading = false,
  error = false,
  sessionDate,
  startTime,
  endTime,
  onRetry,
  onClose,
}: BranchSchedulesPreviewSheetProps) {
  const activeSchedules = useMemo(
    () =>
      schedules
        .filter((item) => item.status === "ACTIVE")
        .sort(
          (a, b) =>
            (WeekdayCode[a.weekday] ?? 99) - (WeekdayCode[b.weekday] ?? 99) ||
            a.startTime.localeCompare(b.startTime),
        ),
    [schedules],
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

  return (
    <BottomSheetWindow
      visible={visible}
      title={branchName ? `Lịch cơ sở · ${branchName}` : "Lịch học cơ sở"}
      heightRatio={0.72}
      accessibilityLabel="Danh sách lịch học của cơ sở"
      onClose={onClose}
    >
      <View style={styles.body}>
        {loading ? (
          <AdminLoadingState />
        ) : error ? (
          <View style={styles.stateBox}>
            <AdminEmptyState message="Không thể tải lịch học của cơ sở." />
            {onRetry ? (
              <AdminButton
                label="Thử lại"
                variant="secondary"
                onPress={onRetry}
              />
            ) : null}
          </View>
        ) : activeSchedules.length === 0 ? (
          <AdminEmptyState message="Cơ sở chưa có lịch học đang hoạt động." />
        ) : (
          <AdminCard style={styles.listCard}>
            {activeSchedules.map((item, index) => {
              const isOverlap = item.courseScheduleId === overlappingId;
              const isLast = index === activeSchedules.length - 1;
              return (
                <View
                  key={item.courseScheduleId}
                  style={[
                    styles.row,
                    !isLast && styles.rowBorder,
                    isOverlap && styles.rowConflict,
                  ]}
                >
                  <View style={styles.rowLeft}>
                    <ThemedText type="subtitle" style={styles.weekdayText}>
                      {WeekdayLabel[item.weekday] ?? item.weekday}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {SessionTypeLabel[item.sessionType] ?? item.sessionType}
                    </ThemedText>
                  </View>

                  <View style={styles.rowRight}>
                    <ThemedText
                      type="body"
                      style={[styles.timeText, isOverlap && styles.conflictText]}
                    >
                      {toHm(item.startTime)} – {toHm(item.endTime)}
                    </ThemedText>
                    {isOverlap ? (
                      <View style={styles.conflictBadge}>
                        <ThemedText type="caption" style={styles.conflictBadgeText}>
                          Trùng giờ
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </AdminCard>
        )}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
  },
  stateBox: {
    gap: Spacing.three,
    alignItems: "center",
  },
  listCard: {
    padding: 0,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  rowConflict: {
    backgroundColor: hexToRgba(Colors.light.error, 0.06),
  },
  rowLeft: {
    flex: 1,
    gap: 2,
  },
  weekdayText: {
    fontWeight: "700",
  },
  rowRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  timeText: {
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  conflictText: {
    color: Colors.light.error,
  },
  conflictBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.errorSoft,
  },
  conflictBadgeText: {
    color: Colors.light.error,
    fontWeight: "700",
  },
});
