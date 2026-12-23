import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Calendar, ChevronRight, Link, Trash } from "reicon-react-native";

import type { SessionType } from "@/features/training-plan/constants/training-plan.constants";
import { AppIcon } from "@/shared/ui/AppIcon";
import { AdminSearchField } from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { activeEffect, Colors, hexToRgba, radii, Spacing } from "@/theme";

import type {
  CourseScheduleLinkCreateRequest,
  CourseScheduleLinkResponse,
  CourseScheduleLinkUpdateRequest,
  CourseScheduleSimpleResponse,
} from "../api/course.dto";
import {
  WeekdayCodeToLabel,
  WeekdayLabel,
  type ScheduleStatus,
  type Weekday,
} from "../constants/schedule.constants";
import { useCourseSchedulePickerPool } from "../queries/courseScheduleLinkQueries";

const SESSION_TYPE_OPTIONS: SegmentedControlOption<SessionType>[] = [
  { value: "STANDARD", label: "Tiêu chuẩn" },
  { value: "REQUIRED", label: "Bắt buộc" },
];

const STATUS_OPTIONS: SegmentedControlOption<ScheduleStatus>[] = [
  { value: "ACTIVE", label: "Đang áp dụng" },
  { value: "INACTIVE", label: "Tạm dừng" },
];

function formatWeekday(weekday?: string | number) {
  if (typeof weekday === "number") {
    return WeekdayCodeToLabel[weekday] ?? `Thứ ${weekday}`;
  }
  return weekday ? (WeekdayLabel[weekday as Weekday] ?? String(weekday)) : "Lịch học";
}

function formatTimeRange(startTime?: string, endTime?: string) {
  if (!startTime || !endTime) return "Chưa cập nhật";
  return `${startTime.slice(0, 5)} - ${endTime.slice(0, 5)}`;
}

export function LinkedScheduleRow({
  link,
  onPress,
}: {
  link: CourseScheduleLinkResponse;
  onPress: () => void;
}) {
  const schedule = link.courseSchedule;
  const weekday = formatWeekday(schedule.weekday);
  const timeRange = formatTimeRange(schedule.startTime, schedule.endTime);
  const sourceCourseName = schedule.course?.name ?? "Khóa học khác";
  const branchName = schedule.branch?.name ?? "";
  const isInactive = link.status === "INACTIVE" || schedule.status === "INACTIVE";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Lịch dùng chung ${weekday} từ ${sourceCourseName}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, activeEffect(pressed, "pressed")]}
    >
      <View style={[styles.rowIcon, isInactive ? styles.rowIconInactive : null]}>
        <AppIcon
          icon={<Link />}
          size={20}
          color={isInactive ? Colors.light.textSecondary : Colors.light.primary}
        />
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <ThemedText
            type="body"
            style={[styles.rowTitle, isInactive ? styles.textMuted : null]}
            numberOfLines={1}
          >
            {weekday} · {timeRange}
          </ThemedText>
          <StatusBadge
            label={link.sessionType === "REQUIRED" ? "Bắt buộc" : "Tiêu chuẩn"}
            tone={link.sessionType === "REQUIRED" ? "warning" : "primary"}
          />
        </View>
        <ThemedText type="bodySmall" style={styles.rowMeta} numberOfLines={1}>
          Từ khóa: {sourceCourseName}
          {branchName ? ` · ${branchName}` : ""}
        </ThemedText>
        {isInactive ? (
          <ThemedText type="bodySmall" style={styles.rowInactiveHint}>
            Đang tạm dừng
          </ThemedText>
        ) : null}
      </View>
      <AppIcon icon={<ChevronRight />} size={18} color={Colors.light.textSecondary} />
    </Pressable>
  );
}

export type CourseScheduleLinkSheetProps = {
  visible: boolean;
  mode: "create" | "edit";
  courseId: string;
  existingLinkedScheduleIds: ReadonlySet<string>;
  editingLink?: CourseScheduleLinkResponse;
  submitting?: boolean;
  deleting?: boolean;
  onClose: () => void;
  onCreate: (request: CourseScheduleLinkCreateRequest) => void;
  onUpdate: (linkId: string, request: CourseScheduleLinkUpdateRequest) => void;
  onDelete: (linkId: string) => void;
};

export function CourseScheduleLinkSheet({
  visible,
  mode,
  courseId,
  existingLinkedScheduleIds,
  editingLink,
  submitting = false,
  deleting = false,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: CourseScheduleLinkSheetProps) {
  const isEdit = mode === "edit" && Boolean(editingLink);
  const [searchInput, setSearchInput] = useState("");
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [sessionType, setSessionType] = useState<SessionType>("STANDARD");
  const [status, setStatus] = useState<ScheduleStatus>("ACTIVE");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const poolQuery = useCourseSchedulePickerPool(visible && !isEdit);

  useEffect(() => {
    if (!visible) return;
    if (isEdit && editingLink) {
      setSessionType(editingLink.sessionType);
      setStatus(editingLink.status);
      setSelectedScheduleId(editingLink.courseSchedule.courseScheduleId);
    } else {
      setSearchInput("");
      setSelectedScheduleId(null);
      setSessionType("STANDARD");
      setStatus("ACTIVE");
    }
    setConfirmDeleteOpen(false);
  }, [editingLink, isEdit, visible]);

  const candidates = useMemo(() => {
    const raw = poolQuery.data?.content ?? [];
    const term = searchInput.trim().toLocaleLowerCase("vi-VN");
    return raw.filter((item) => {
      if (item.status !== "ACTIVE" || item.successorScheduleId) return false;
      if (item.course?.courseId === courseId) return false;
      if (existingLinkedScheduleIds.has(item.courseScheduleId)) return false;
      if (!term) return true;
      const haystack = [
        item.course?.name,
        formatWeekday(item.weekday),
        formatTimeRange(item.startTime, item.endTime),
        item.branch?.name,
        item.sessionType === "REQUIRED" ? "bắt buộc required" : "tiêu chuẩn standard",
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi-VN");
      return haystack.includes(term);
    });
  }, [courseId, existingLinkedScheduleIds, poolQuery.data?.content, searchInput]);

  const handleSubmit = () => {
    if (isEdit && editingLink) {
      onUpdate(editingLink.courseScheduleLinkId, {
        sessionType,
        status,
        startDate: editingLink.startDate,
        endDate: editingLink.endDate,
      });
      return;
    }
    if (!selectedScheduleId) return;
    onCreate({
      courseScheduleId: selectedScheduleId,
      sessionType,
      startDate: null,
      endDate: null,
    });
  };

  const footerActions: FloatingActionItem[] = [
    {
      key: "cancel",
      label: "Hủy",
      variant: "secondary",
      disabled: submitting || deleting,
      onPress: onClose,
    },
    {
      key: "save",
      label: isEdit ? "Lưu thay đổi" : "Gắn lịch",
      variant: "primary",
      loading: submitting,
      disabled: submitting || deleting || (!isEdit && !selectedScheduleId),
      onPress: handleSubmit,
    },
  ];

  return (
    <>
      <BottomSheetWindow
        visible={visible}
        title={isEdit ? "Cập nhật lịch dùng chung" : "Gắn lịch từ khóa khác"}
        onClose={onClose}
        scrollable
        footer={<FloatingActionBar placement="sheet" actions={footerActions} />}
      >
        <View style={styles.sheetBody}>
          <ThemedText type="bodySmall" style={styles.helperText}>
            {isEdit
              ? "Đổi vai trò hoặc trạng thái áp dụng cho khóa học này"
              : "Chọn 1 lịch đang hoạt động từ khóa khác để dùng chung (không tạo trùng buổi học)"}
          </ThemedText>
          <View style={styles.fieldGroup}>
            <ThemedText type="bodySmall" style={styles.label}>
              Vai trò tại khóa học này
            </ThemedText>
            <SegmentedControl
              options={SESSION_TYPE_OPTIONS}
              value={sessionType}
              onChange={setSessionType}
              variant="surface"
            />
            <ThemedText type="bodySmall" style={styles.helperText}>
              {sessionType === "REQUIRED"
                ? "Học viên sẽ dùng lịch này để hoàn thành số buổi bắt buộc/tuần."
                : "Học viên có thể chọn lịch này cho số buổi tiêu chuẩn/tuần (kể cả khi lịch gốc là bắt buộc)."}
            </ThemedText>
          </View>

          {isEdit && editingLink ? (
            <>
              <View style={styles.sourceCard}>
                <View style={styles.rowIcon}>
                  <AppIcon icon={<Calendar />} size={20} color={Colors.light.primary} />
                </View>
                <View style={styles.rowBody}>
                  <ThemedText type="body" style={styles.rowTitle}>
                    {formatWeekday(editingLink.courseSchedule.weekday)} ·{" "}
                    {formatTimeRange(
                      editingLink.courseSchedule.startTime,
                      editingLink.courseSchedule.endTime,
                    )}
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.rowMeta}>
                    Khóa gốc: {editingLink.courseSchedule.course?.name ?? "—"}
                    {editingLink.courseSchedule.branch?.name
                      ? ` · ${editingLink.courseSchedule.branch.name}`
                      : ""}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <ThemedText type="bodySmall" style={styles.label}>
                  Trạng thái liên kết
                </ThemedText>
                <SegmentedControl
                  options={STATUS_OPTIONS}
                  value={status}
                  onChange={setStatus}
                  variant="surface"
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gỡ liên kết lịch học"
                disabled={submitting || deleting}
                onPress={() => setConfirmDeleteOpen(true)}
                style={({ pressed }) => [
                  styles.unlinkButton,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <AppIcon icon={<Trash />} size={18} color={Colors.light.error} />
                <ThemedText type="action" style={styles.unlinkText}>
                  Gỡ khỏi khóa học này
                </ThemedText>
              </Pressable>
            </>
          ) : (
            <View style={styles.fieldGroup}>
              <ThemedText type="bodySmall" style={styles.label}>
                Chọn lịch học nguồn
              </ThemedText>
              <AdminSearchField
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Tìm tên khóa, thứ, giờ, cơ sở..."
              />

              {poolQuery.isLoading ? (
                <View style={styles.centerState}>
                  <ActivityIndicator color={Colors.light.primary} />
                </View>
              ) : poolQuery.isError ? (
                <View style={styles.centerState}>
                  <ThemedText type="bodySmall" style={styles.emptyText}>
                    Không thể tải danh sách lịch học.
                  </ThemedText>
                </View>
              ) : candidates.length === 0 ? (
                <View style={styles.centerState}>
                  <ThemedText type="bodySmall" style={styles.emptyText}>
                    Không còn lịch học phù hợp để liên kết.
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.candidateList}>
                  {candidates.map((item) => (
                    <CandidateScheduleRow
                      key={item.courseScheduleId}
                      item={item}
                      selected={selectedScheduleId === item.courseScheduleId}
                      onPress={() => setSelectedScheduleId(item.courseScheduleId)}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </BottomSheetWindow>

      <ConfirmationDialog
        visible={confirmDeleteOpen}
        title="Gỡ liên kết lịch học?"
        description="Lịch học gốc ở khóa nguồn vẫn giữ nguyên, nhưng sẽ không còn xuất hiện trong danh sách chọn của khóa học này."
        confirmLabel="Gỡ liên kết"
        confirmVariant="danger"
        pending={deleting}
        requiresNetwork
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          if (editingLink) {
            onDelete(editingLink.courseScheduleLinkId);
          }
        }}
      />
    </>
  );
}

function CandidateScheduleRow({
  item,
  selected,
  onPress,
}: {
  item: CourseScheduleSimpleResponse;
  selected: boolean;
  onPress: () => void;
}) {
  const weekday = formatWeekday(item.weekday);
  const timeRange = formatTimeRange(item.startTime, item.endTime);
  const courseName = item.course?.name ?? "Khóa học khác";
  const branchName = item.branch?.name ?? "";

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.candidateRow,
        selected ? styles.candidateRowSelected : null,
        activeEffect(pressed, "pressed"),
      ]}
    >
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <ThemedText type="body" style={styles.rowTitle} numberOfLines={1}>
            {weekday} · {timeRange}
          </ThemedText>
          <StatusBadge
            label={item.sessionType === "REQUIRED" ? "Gốc: Bắt buộc" : "Gốc: Tiêu chuẩn"}
            tone="neutral"
          />
        </View>
        <ThemedText type="bodySmall" style={styles.rowMeta} numberOfLines={1}>
          {courseName}
          {branchName ? ` · ${branchName}` : ""}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    gap: Spacing.four,
    paddingBottom: Spacing.three,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  label: {
    color: Colors.light.text,
    fontWeight: "600",
  },
  helperText: {
    color: Colors.light.textSecondary,
  },
  sourceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: radii.md,
    backgroundColor: Colors.light.background,
    borderCurve: "continuous",
  },
  candidateList: {
    gap: Spacing.two,
  },
  candidateRow: {
    padding: Spacing.three,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    borderCurve: "continuous",
  },
  candidateRowSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    minHeight: 56,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  rowIconInactive: {
    backgroundColor: Colors.light.background,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  rowTitle: {
    flex: 1,
    minWidth: 0,
    color: Colors.light.text,
    fontWeight: "600",
  },
  rowMeta: {
    color: Colors.light.textSecondary,
  },
  rowInactiveHint: {
    color: Colors.light.warning,
    fontWeight: "600",
  },
  textMuted: {
    color: Colors.light.textSecondary,
  },
  unlinkButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.error, 0.25),
    backgroundColor: hexToRgba(Colors.light.error, 0.06),
    borderCurve: "continuous",
  },
  unlinkText: {
    color: Colors.light.error,
  },
  centerState: {
    paddingVertical: Spacing.four,
    alignItems: "center",
  },
  emptyText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
});
