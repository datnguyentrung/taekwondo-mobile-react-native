import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Calendar, ChevronRight, Link, Plus, Trash } from "reicon-react-native";

import type { SessionType } from "@/features/training-plan/constants/training-plan.constants";
import { Accordion } from "@/shared/ui/Accordion";
import { AdminSearchField } from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { CheckboxMark } from "@/shared/ui/Checkbox";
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
  WeekdayCode,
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
  return weekday
    ? (WeekdayLabel[weekday as Weekday] ?? String(weekday))
    : "Lịch học";
}

function getWeekdayOrder(weekday?: string | number): number {
  if (typeof weekday === "number") return weekday;
  return weekday ? (WeekdayCode[weekday as Weekday] ?? 99) : 99;
}

function formatTimeRange(startTime?: string, endTime?: string) {
  if (!startTime || !endTime) return "Chưa cập nhật";
  return `${startTime.slice(0, 5)} - ${endTime.slice(0, 5)}`;
}

export function LinkedScheduleRow({
  link,
  onPress,
  onLongPress,
  selection,
}: {
  link: CourseScheduleLinkResponse;
  onPress: () => void;
  onLongPress?: () => void;
  selection?: { selected: boolean };
}) {
  const schedule = link.courseSchedule;
  const weekday = formatWeekday(schedule.weekday);
  const timeRange = formatTimeRange(schedule.startTime, schedule.endTime);
  const sourceCourseName = schedule.course?.name ?? "Khóa học khác";
  const branchName = schedule.branch?.name ?? "";
  const isInactive =
    link.status === "INACTIVE" || schedule.status === "INACTIVE";

  return (
    <Pressable
      accessibilityRole={selection ? "checkbox" : "button"}
      accessibilityLabel={`Lịch dùng chung ${weekday} từ ${sourceCourseName}`}
      accessibilityState={
        selection ? { checked: selection.selected } : undefined
      }
      onPress={onPress}
      onLongPress={
        onLongPress
          ? () => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onLongPress();
            }
          : undefined
      }
      delayLongPress={300}
      style={({ pressed }) => [
        styles.row,
        selection?.selected ? styles.rowSelected : null,
        pressed ? styles.rowPressed : null,
      ]}
    >
      {selection ? <CheckboxMark checked={selection.selected} /> : null}
      <View style={styles.rowBody}>
        <ThemedText
          type="bodySmall"
          style={[styles.rowTitle, isInactive ? styles.textMuted : null]}
          numberOfLines={1}
        >
          {sourceCourseName}
        </ThemedText>
        <ThemedText type="caption" style={styles.rowMeta} numberOfLines={1}>
          {branchName || "Chưa cập nhật cơ sở"}
        </ThemedText>
        {isInactive ? (
          <ThemedText type="caption" style={styles.rowInactiveHint}>
            Đang tạm dừng
          </ThemedText>
        ) : null}
      </View>
      <View
        style={[
          styles.timeBadge,
          selection?.selected ? styles.timeBadgeSelected : null,
        ]}
      >
        <ThemedText
          type="caption"
          style={[
            styles.timeBadgeText,
            selection?.selected ? styles.timeBadgeTextSelected : null,
          ]}
        >
          {timeRange}
        </ThemedText>
      </View>
      {selection ? null : (
        <AppIcon
          icon={<ChevronRight />}
          size={18}
          color={Colors.light.textSecondary}
        />
      )}
    </Pressable>
  );
}

export type CourseScheduleLinkSheetProps = {
  visible: boolean;
  mode: "create" | "edit";
  courseId: string;
  existingLinkedScheduleIds: ReadonlySet<string>;
  editingLink?: CourseScheduleLinkResponse;
  fixedSessionType?: SessionType;
  onCreateNew?: () => void;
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
  fixedSessionType,
  onCreateNew,
  submitting = false,
  deleting = false,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: CourseScheduleLinkSheetProps) {
  const isEdit = mode === "edit" && Boolean(editingLink);
  const [searchInput, setSearchInput] = useState("");
  const [selectedScheduleIds, setSelectedScheduleIds] = useState<string[]>([]);
  const [sessionType, setSessionType] = useState<SessionType>(
    fixedSessionType ?? "STANDARD",
  );
  const [status, setStatus] = useState<ScheduleStatus>("ACTIVE");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [expandedWeekdays, setExpandedWeekdays] = useState<
    Record<string, boolean>
  >({});

  const poolQuery = useCourseSchedulePickerPool(visible && !isEdit);
  const effectiveSessionType = isEdit
    ? sessionType
    : (fixedSessionType ?? sessionType);

  const resetKey = visible
    ? isEdit && editingLink
      ? `edit:${editingLink.courseScheduleLinkId}:${editingLink.sessionType}:${editingLink.status}`
      : `create:${fixedSessionType ?? "STANDARD"}`
    : "closed";
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    if (visible) {
      if (isEdit && editingLink) {
        setSessionType(editingLink.sessionType);
        setStatus(editingLink.status);
        setSelectedScheduleIds([editingLink.courseSchedule.courseScheduleId]);
      } else {
        setSearchInput("");
        setSelectedScheduleIds([]);
        setSessionType(fixedSessionType ?? "STANDARD");
        setStatus("ACTIVE");
        setExpandedWeekdays({});
      }
      setConfirmDeleteOpen(false);
    }
  }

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
        item.sessionType === "REQUIRED"
          ? "bắt buộc required"
          : "tiêu chuẩn standard",
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi-VN");
      return haystack.includes(term);
    });
  }, [
    courseId,
    existingLinkedScheduleIds,
    poolQuery.data?.content,
    searchInput,
  ]);

  const weekdayGroups = useMemo(() => {
    const map = new Map<
      number,
      {
        key: string;
        order: number;
        label: string;
        items: CourseScheduleSimpleResponse[];
      }
    >();
    for (const item of candidates) {
      const order = getWeekdayOrder(item.weekday);
      const key = String(order);
      let group = map.get(order);
      if (!group) {
        group = {
          key,
          order,
          label: formatWeekday(item.weekday),
          items: [],
        };
        map.set(order, group);
      }
      group.items.push(item);
    }
    const groups = Array.from(map.values()).sort((a, b) => a.order - b.order);
    for (const group of groups) {
      group.items.sort((a, b) => {
        const timeCmp = (a.startTime ?? "").localeCompare(b.startTime ?? "");
        if (timeCmp !== 0) return timeCmp;
        return (a.branch?.name ?? "").localeCompare(b.branch?.name ?? "", "vi");
      });
    }
    return groups;
  }, [candidates]);

  const isSearching = searchInput.trim().length > 0;
  const toggleWeekday = (key: string) => {
    setExpandedWeekdays((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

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
    if (selectedScheduleIds.length === 0) return;
    onCreate({
      courseScheduleIds: selectedScheduleIds,
      sessionType: effectiveSessionType,
      startDate: null,
      endDate: null,
    });
  };

  const toggleScheduleId = (scheduleId: string) => {
    setSelectedScheduleIds((prev) =>
      prev.includes(scheduleId)
        ? prev.filter((id) => id !== scheduleId)
        : [...prev, scheduleId],
    );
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
      label: isEdit
        ? "Lưu thay đổi"
        : selectedScheduleIds.length > 0
          ? `Gắn lịch (${selectedScheduleIds.length})`
          : "Gắn lịch",
      variant: "primary",
      loading: submitting,
      disabled: submitting || deleting || (!isEdit && selectedScheduleIds.length === 0),
      onPress: handleSubmit,
    },
  ];

  return (
    <>
      <BottomSheetWindow
        visible={visible}
        title={
          isEdit
            ? "Cập nhật lịch dùng chung"
            : onCreateNew
              ? "Chọn lịch học"
              : "Gắn lịch từ khóa khác"
        }
        onClose={onClose}
        scrollable
        keyboardAware={false}
        refreshing={!isEdit && poolQuery.isRefetching && !poolQuery.isLoading}
        onRefresh={!isEdit ? () => void poolQuery.refetch() : undefined}
        footer={<FloatingActionBar placement="sheet" actions={footerActions} />}
      >
        <View style={styles.sheetBody}>
          {isEdit || !fixedSessionType ? (
            <View style={styles.fieldGroup}>
              <ThemedText type="bodySmall" style={styles.label}>
                Vai trò tại khóa học này
              </ThemedText>
              <SegmentedControl
                options={SESSION_TYPE_OPTIONS}
                value={effectiveSessionType}
                onChange={setSessionType}
                variant="surface"
              />
              <ThemedText type="bodySmall" style={styles.helperText}>
                {effectiveSessionType === "REQUIRED"
                  ? "Học viên sẽ dùng lịch này để hoàn thành số buổi bắt buộc/tuần."
                  : "Học viên có thể chọn lịch này cho số buổi tiêu chuẩn/tuần (kể cả khi lịch gốc là bắt buộc)."}
              </ThemedText>
            </View>
          ) : null}

          {isEdit && editingLink ? (
            <>
              <View style={styles.sourceCard}>
                <View style={styles.rowIcon}>
                  <AppIcon
                    icon={<Calendar />}
                    size={20}
                    color={Colors.light.primary}
                  />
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
                <AppIcon
                  icon={<Trash />}
                  size={18}
                  color={Colors.light.error}
                />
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
                <View style={styles.candidateList}>
                  {onCreateNew ? (
                    <CreateNewScheduleRow
                      sessionType={effectiveSessionType}
                      disabled={submitting || deleting}
                      onPress={onCreateNew}
                    />
                  ) : null}
                  <View style={styles.centerState}>
                    <ActivityIndicator color={Colors.light.primary} />
                  </View>
                </View>
              ) : poolQuery.isError ? (
                <View style={styles.candidateList}>
                  {onCreateNew ? (
                    <CreateNewScheduleRow
                      sessionType={effectiveSessionType}
                      disabled={submitting || deleting}
                      onPress={onCreateNew}
                    />
                  ) : null}
                  <View style={styles.centerState}>
                    <ThemedText type="bodySmall" style={styles.emptyText}>
                      Không thể tải danh sách lịch học.
                    </ThemedText>
                  </View>
                </View>
              ) : (
                <View style={styles.candidateList}>
                  {onCreateNew ? (
                    <CreateNewScheduleRow
                      sessionType={effectiveSessionType}
                      disabled={submitting || deleting}
                      onPress={onCreateNew}
                    />
                  ) : null}
                  {weekdayGroups.length === 0 ? (
                    <View style={styles.centerState}>
                      <ThemedText type="bodySmall" style={styles.emptyText}>
                        Không còn lịch học phù hợp để liên kết.
                      </ThemedText>
                    </View>
                  ) : (
                    weekdayGroups.map((group) => (
                      <Accordion
                        key={group.key}
                        title={group.label}
                        bodyStyle={styles.accordionBodyFlush}
                        expanded={
                          isSearching || Boolean(expandedWeekdays[group.key])
                        }
                        onToggle={() => toggleWeekday(group.key)}
                        rightAccessory={
                          <View style={styles.groupCountBadge}>
                            <ThemedText
                              type="caption"
                              style={styles.groupCountText}
                            >
                              {group.items.length}
                            </ThemedText>
                          </View>
                        }
                      >
                        <View style={styles.accordionList}>
                          {group.items.map((item, index) => (
                            <View key={item.courseScheduleId}>
                              <CandidateScheduleRow
                                item={item}
                                selected={selectedScheduleIds.includes(
                                  item.courseScheduleId,
                                )}
                                onPress={() =>
                                  toggleScheduleId(item.courseScheduleId)
                                }
                              />
                              {index < group.items.length - 1 ? (
                                <View style={styles.candidateDivider} />
                              ) : null}
                            </View>
                          ))}
                        </View>
                      </Accordion>
                    ))
                  )}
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

function CreateNewScheduleRow({
  sessionType,
  disabled,
  onPress,
}: {
  sessionType: SessionType;
  disabled?: boolean;
  onPress: () => void;
}) {
  const typeLabel = sessionType === "REQUIRED" ? "bắt buộc" : "tiêu chuẩn";

  return (
    <View style={styles.createNewContainer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tạo lịch học ${typeLabel} mới`}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.createNewRow,
          activeEffect(pressed, "pressed"),
        ]}
      >
        <View style={styles.createNewIconBox}>
          <AppIcon icon={<Plus />} size={20} color={Colors.light.text} />
        </View>
        <View style={styles.rowBody}>
          <ThemedText type="body" style={styles.createNewTitle} numberOfLines={1}>
            Tạo lịch học mới
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.rowMeta} numberOfLines={1}>
            Thêm lịch {typeLabel} mới cho khóa học này
          </ThemedText>
        </View>
        <AppIcon
          icon={<ChevronRight />}
          size={18}
          color={Colors.light.textSecondary}
        />
      </Pressable>
      <View style={styles.createNewDivider} />
    </View>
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
  const timeRange = formatTimeRange(item.startTime, item.endTime);
  const courseName = item.course?.name ?? "Khóa học khác";
  const branchName = item.branch?.name ?? "Chưa cập nhật cơ sở";

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.candidateRow,
        selected ? styles.candidateRowSelected : null,
        activeEffect(pressed, "pressed"),
      ]}
    >
      <CheckboxMark checked={selected} />
      <View style={styles.rowBody}>
        <ThemedText type="bodySmall" style={styles.rowTitle} numberOfLines={1}>
          {courseName}
        </ThemedText>
        <ThemedText type="caption" style={styles.rowMeta} numberOfLines={1}>
          {branchName}
        </ThemedText>
      </View>
      <View
        style={[
          styles.timeBadge,
          selected ? styles.timeBadgeSelected : null,
        ]}
      >
        <ThemedText
          type="caption"
          style={[
            styles.timeBadgeText,
            selected ? styles.timeBadgeTextSelected : null,
          ]}
        >
          {timeRange}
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
  createNewContainer: {
    gap: Spacing.two,
  },
  createNewDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  createNewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    borderCurve: "continuous",
  },
  createNewIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  createNewTitle: {
    color: Colors.light.text,
    fontWeight: "600",
  },
  groupCountBadge: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  groupCountText: {
    color: Colors.light.primary,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  accordionBodyFlush: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    gap: 0,
  },
  accordionList: {},
  candidateDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.light.surface,
  },
  candidateRowSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  timeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
  },
  timeBadgeSelected: {
    backgroundColor: Colors.light.primarySoft,
  },
  timeBadgeText: {
    color: Colors.light.textSecondary,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  timeBadgeTextSelected: {
    color: Colors.light.primary,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 56,
    backgroundColor: Colors.light.surface,
  },
  rowSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  rowPressed: {
    backgroundColor: Colors.light.backgroundElement,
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
