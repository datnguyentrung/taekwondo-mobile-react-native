import { Pressable, StyleSheet, View } from "react-native";
import { Bullhorn, ChevronRight } from "reicon-react-native";

import {
  WeekdayCode,
  WeekdayCodeToLabel,
  WeekdayLabel,
  type Weekday,
} from "../constants/schedule.constants";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import { AppIcon } from "@/shared/ui/AppIcon";
import { CheckboxMark } from "@/shared/ui/Checkbox";
import { ThemedText } from "@/shared/ui/ThemedText";
import { activeEffect, Colors, hexToRgba, radii, Spacing } from "@/theme";

import { CourseDetailSectionLayout } from "./CourseDetailSectionLayout";

export function sortCourseSchedules(schedules: readonly CourseScheduleView[]) {
  return [...schedules].sort((a, b) => {
    if (Boolean(a.successorScheduleId) !== Boolean(b.successorScheduleId)) return a.successorScheduleId ? 1 : -1;
    if (a.status !== b.status) return a.status === "ACTIVE" ? -1 : 1;
    const weekdayA =
      typeof a.weekday === "number"
        ? a.weekday
        : (WeekdayCode[a.weekday as Weekday] ?? 0);
    const weekdayB =
      typeof b.weekday === "number"
        ? b.weekday
        : (WeekdayCode[b.weekday as Weekday] ?? 0);
    return weekdayA !== weekdayB
      ? weekdayA - weekdayB
      : (a.startTime ?? "").localeCompare(b.startTime ?? "");
  });
}

export function scheduleWeekdayLabel(schedule: CourseScheduleView) {
  if (typeof schedule.weekday === "number")
    return WeekdayCodeToLabel[schedule.weekday] ?? `Thứ ${schedule.weekday}`;
  return schedule.weekday
    ? (WeekdayLabel[schedule.weekday as Weekday] ?? String(schedule.weekday))
    : "Lịch học";
}

export function CourseScheduleSection({
  title = "Lịch học",
  schedules,
  onOpenSchedule,
  onSeeMore,
}: {
  title?: string;
  schedules: readonly CourseScheduleView[];
  onOpenSchedule: (schedule: CourseScheduleView) => void;
  onSeeMore?: () => void;
}) {
  const sorted = sortCourseSchedules(schedules);
  return (
    <CourseDetailSectionLayout
      title={title}
      subtitle={
        sorted.length
          ? `${sorted.length} ca học trong tuần`
          : "Lịch học linh hoạt"
      }
      rows={sorted.map((schedule) => (
        <ScheduleRow
          key={schedule.courseScheduleId}
          schedule={schedule}
          onPress={() => onOpenSchedule(schedule)}
        />
      ))}
      emptyState={
        <ThemedText type="bodySmall" style={styles.empty}>
          Lịch học linh hoạt
        </ThemedText>
      }
      onSeeMore={onSeeMore}
    />
  );
}

function formatDateDisplay(ymd?: string | null): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return y && m && d ? `${d}/${m}/${y}` : ymd;
}

export function ScheduleRow({
  schedule,
  onPress,
  onAnnouncePress,
  selection,
  showBranch = true,
  showChevron = true,
}: {
  schedule: CourseScheduleView;
  onPress: () => void;
  /** Present only when the host confirmed announcement access for this row. */
  onAnnouncePress?: () => void;
  /** Multi-select mode: the whole row toggles instead of opening the detail. */
  selection?: { selected: boolean; disabled?: boolean };
  showBranch?: boolean;
  showChevron?: boolean;
}) {
  const weekday = scheduleWeekdayLabel(schedule);
  const time =
    schedule.startTime && schedule.endTime
      ? `${schedule.startTime.slice(0, 5)} – ${schedule.endTime.slice(0, 5)}`
      : "Chưa cập nhật";
  const inactive =
    schedule.status === "INACTIVE" || Boolean(schedule.successorScheduleId);

  const staffGroups: Array<{ roleLabel: string; names: string[] }> = [];
  for (const staff of schedule.staffAssignments) {
    const existing = staffGroups.find((g) => g.roleLabel === staff.roleLabel);
    if (existing) {
      existing.names.push(staff.fullName);
    } else {
      staffGroups.push({ roleLabel: staff.roleLabel, names: [staff.fullName] });
    }
  }

  return (
    <Pressable
      accessibilityRole={selection ? "checkbox" : "button"}
      accessibilityLabel={
        selection ? `Chọn lịch ${weekday}` : `Xem chi tiết lịch ${weekday}`
      }
      accessibilityState={
        selection
          ? { checked: selection.selected, disabled: selection.disabled }
          : undefined
      }
      disabled={selection?.disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        selection?.disabled && styles.rowDisabled,
        activeEffect(pressed, "pressed"),
      ]}
    >
      <View style={styles.topRow}>
        {selection ? <CheckboxMark checked={selection.selected} /> : null}
        <View style={styles.metaColumn}>
          <ThemedText type="bodySmall" style={styles.weekday}>
            {weekday}
          </ThemedText>
          <ThemedText
            type="title"
            style={[styles.timeHeading, inactive && styles.textInactive]}
          >
            {time}
          </ThemedText>
          {showBranch ? (
            <ThemedText type="caption" style={styles.muted}>
              {schedule.branchName || "Chưa cập nhật cơ sở"}
            </ThemedText>
          ) : null}
          <ThemedText type="caption" style={styles.muted}>
            Từ {formatDateDisplay(schedule.startDate)}
            {schedule.endDate ? ` → ${formatDateDisplay(schedule.endDate)}` : ""}
            {schedule.successorScheduleId ? " · Phiên bản cũ" : ""}
          </ThemedText>
        </View>
        {selection ? null : onAnnouncePress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Gửi thông báo cho lịch ${weekday}`}
            hitSlop={4}
            onPress={onAnnouncePress}
            style={({ pressed }) => [
              styles.announceButton,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <AppIcon icon={<Bullhorn />} size={20} color={Colors.light.primary} />
          </Pressable>
        ) : null}
        {selection || !showChevron ? null : (
          <AppIcon
            icon={<ChevronRight />}
            size={18}
            color={inactive ? Colors.light.textSecondary : Colors.light.primary}
          />
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.staffSection}>
        {staffGroups.length ? (
          staffGroups.map((group) => {
            const isPrimary = group.roleLabel === "HLV chính";
            return (
              <View key={group.roleLabel} style={styles.staffGroupRow}>
                <ThemedText type="caption" style={styles.staffRoleLabel}>
                  {group.roleLabel}
                </ThemedText>
                <View style={styles.staffNamesColumn}>
                  {group.names.map((name, idx) => (
                    <ThemedText
                      key={`${group.roleLabel}-${idx}-${name}`}
                      type="bodySmall"
                      style={[
                        styles.staffNameValue,
                        isPrimary && styles.staffNamePrimary,
                        inactive && styles.textInactive,
                      ]}
                    >
                      {name}
                    </ThemedText>
                  ))}
                </View>
              </View>
            );
          })
        ) : (
          <ThemedText type="caption" style={styles.muted}>
            Chưa phân công
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 14,
    gap: 12,
  },
  rowDisabled: { opacity: 0.5 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  metaColumn: { flex: 1, minWidth: 0, gap: 2 },
  weekday: { color: Colors.light.textSecondary, fontSize: 13 },
  timeHeading: {
    fontSize: 22,
    lineHeight: 28,
    color: Colors.light.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  textInactive: { color: Colors.light.textSecondary },
  muted: { color: Colors.light.textSecondary, fontVariant: ["tabular-nums"] },
  announceButton: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  staffSection: {
    gap: 8,
  },
  staffGroupRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  staffRoleLabel: {
    width: 80,
    color: Colors.light.textSecondary,
    lineHeight: 20,
  },
  staffNamesColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    alignItems: "flex-end",
  },
  staffNameValue: {
    color: Colors.light.text,
    lineHeight: 20,
    textAlign: "right",
  },
  staffNamePrimary: {
    fontWeight: "700",
  },
  empty: { color: Colors.light.textSecondary },
});
