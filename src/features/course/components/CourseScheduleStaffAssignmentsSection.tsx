import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Calendar } from "reicon-react-native";

import type { CourseStaffAssignmentSimpleResponse } from "@/features/course-staff-assignment/api/course-staff-assignment.dto";
import {
  AssignmentTypeLabel,
  CourseStaffAssignmentStatusLabel,
  type CourseStaffAssignmentStatus,
} from "@/features/course-staff-assignment/constants/course-staff-assignment.constants";
import { useCourseScheduleStaffAssignments } from "@/features/course-staff-assignment/queries/courseStaffAssignmentQueries";
import {
  BeltLabel,
  type Belt,
  PersonStatusLabel,
  type PersonStatus,
} from "@/features/person/constants/person.constants";
import {
  AdminAddIconButton,
  AdminLoadingState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  activeEffect,
  colorPrimitives,
  Colors,
  hexToRgba,
  radii,
  Spacing,
} from "@/theme";

type Props = {
  visible: boolean;
  courseId: string;
  courseScheduleId: string;
  scheduleStartDate: string;
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canEnd: boolean;
  onFooterActionsChange?: (actions: FloatingActionItem[]) => void;
};

const assignmentOrder = [
  "PRIMARY_COACH",
  "ASSISTANT_COACH",
  "TEACHING_ASSISTANT",
  "MANAGER",
] as const;

const ASSIGNMENT_STATUS_META: Record<
  CourseStaffAssignmentStatus,
  { label: string; color: string; backgroundColor: string }
> = {
  PENDING: {
    label: "Chờ phân công",
    color: colorPrimitives.amber[700],
    backgroundColor: hexToRgba(colorPrimitives.amber[500], 0.16),
  },
  ACTIVE: {
    label: "Đang phân công",
    color: Colors.light.success,
    backgroundColor: hexToRgba(Colors.light.success, 0.12),
  },
  SUSPENDED: {
    label: "Tạm đình chỉ",
    color: "#C2410C",
    backgroundColor: hexToRgba("#F97316", 0.14),
  },
  ENDED: {
    label: "Đã kết thúc",
    color: Colors.light.textSecondary,
    backgroundColor: Colors.light.backgroundElement,
  },
  CANCELLED: {
    label: "Đã hủy",
    color: Colors.light.error,
    backgroundColor: hexToRgba(Colors.light.error, 0.1),
  },
};

function formatDateDisplay(ymd?: string | null): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return y && m && d ? `${d}/${m}/${y}` : ymd;
}

export function CourseScheduleStaffAssignmentsSection({
  visible,
  courseId,
  courseScheduleId,
  canRead,
  canCreate,
  onFooterActionsChange,
}: Props) {
  const router = useRouter();
  const assignmentsQuery = useCourseScheduleStaffAssignments(
    courseScheduleId,
    visible && canRead,
  );
  const [listSearch, setListSearch] = useState("");
  const [selectedAssignment, setSelectedAssignment] =
    useState<CourseStaffAssignmentSimpleResponse | null>(null);
  const closeSheetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onFooterActionsChange?.([]);
    return () => {
      onFooterActionsChange?.([]);
    };
  }, [onFooterActionsChange]);

  useEffect(() => {
    return () => {
      if (closeSheetTimerRef.current) {
        clearTimeout(closeSheetTimerRef.current);
        closeSheetTimerRef.current = null;
      }
    };
  }, []);

  const closeSheetSilently = useCallback(() => {
    if (closeSheetTimerRef.current) {
      clearTimeout(closeSheetTimerRef.current);
    }
    closeSheetTimerRef.current = setTimeout(() => {
      closeSheetTimerRef.current = null;
      setSelectedAssignment(null);
    }, 350);
  }, []);

  const closeSheetNow = useCallback(() => {
    if (closeSheetTimerRef.current) {
      clearTimeout(closeSheetTimerRef.current);
      closeSheetTimerRef.current = null;
    }
    setSelectedAssignment(null);
  }, []);

  const assignments = useMemo(
    () =>
      [...(assignmentsQuery.data?.content ?? [])].sort(
        (left, right) =>
          assignmentOrder.indexOf(left.assignmentType) -
            assignmentOrder.indexOf(right.assignmentType) ||
          right.startDate.localeCompare(left.startDate),
      ),
    [assignmentsQuery.data?.content],
  );

  const filteredAssignments = useMemo(() => {
    const keyword = listSearch.trim().toLocaleLowerCase("vi-VN");
    if (!keyword) return assignments;
    return assignments.filter((assignment) =>
      [
        assignment.staffPerson.fullName,
        assignment.staffPerson.personCode,
        AssignmentTypeLabel[assignment.assignmentType],
        CourseStaffAssignmentStatusLabel[assignment.assignmentStatus],
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi-VN")
        .includes(keyword),
    );
  }, [assignments, listSearch]);

  const openCreate = useCallback(() => {
    router.push(`/courses/${courseId}/members/coaches/assign` as never);
  }, [courseId, router]);

  const handleOpenPersonDetail = useCallback(() => {
    if (!selectedAssignment) return;
    const person = selectedAssignment.staffPerson;
    const code = encodeURIComponent(person.personCode ?? person.personId);
    router.push(`/students/${code}?personType=coach` as never);
    closeSheetSilently();
  }, [closeSheetSilently, router, selectedAssignment]);

  const handleEditAssignment = useCallback(() => {
    if (!selectedAssignment) return;
    const person = selectedAssignment.staffPerson;
    const memberKind =
      selectedAssignment.assignmentType === "TEACHING_ASSISTANT"
        ? "teaching-assistants"
        : "coaches";
    const query = new URLSearchParams({
      step: "2",
      staffPersonId: person.personId,
      staffFullName: person.fullName,
      ...(person.personCode ? { staffPersonCode: person.personCode } : {}),
      ...(typeof person.gender === "boolean"
        ? { staffGender: String(person.gender) }
        : {}),
    });
    router.push(
      `/courses/${courseId}/members/${memberKind}/assign?${query.toString()}` as never,
    );
    closeSheetSilently();
  }, [closeSheetSilently, courseId, router, selectedAssignment]);

  const selectedPerson = selectedAssignment?.staffPerson;
  const sheetActions = useMemo<FloatingActionItem[]>(
    () => [
      {
        key: "person-detail",
        label: "Chi tiết",
        variant: "outline",
        onPress: handleOpenPersonDetail,
      },
      ...(canCreate
        ? [
            {
              key: "edit-assignment",
              label: "Sửa phân công",
              variant: "primary" as const,
              onPress: handleEditAssignment,
            },
          ]
        : []),
    ],
    [canCreate, handleEditAssignment, handleOpenPersonDetail],
  );

  const beltLabel = selectedPerson?.currentBelt
    ? (BeltLabel[selectedPerson.currentBelt as Belt] ??
      selectedPerson.currentBelt)
    : null;
  const statusLabel = selectedPerson?.status
    ? (PersonStatusLabel[selectedPerson.status as PersonStatus] ??
      selectedPerson.status)
    : null;
  const genderLabel =
    selectedPerson?.gender === true
      ? "Nam"
      : selectedPerson?.gender === false
        ? "Nữ"
        : "Chưa cập nhật";

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchFieldWrap}>
          <AdminSearchField
            value={listSearch}
            onChangeText={setListSearch}
            placeholder="Tìm nhân sự phụ trách"
            accessibilityLabel="Tìm nhân sự phụ trách"
          />
        </View>
        {canCreate ? (
          <AdminAddIconButton
            accessibilityLabel="Thêm phân công"
            onPress={openCreate}
          />
        ) : null}
      </View>
      {canRead && assignmentsQuery.isLoading ? <AdminLoadingState /> : null}
      {canRead && assignmentsQuery.isError ? (
        <ThemedText type="bodySmall" style={styles.message}>
          Không thể tải phân công nhân sự.
        </ThemedText>
      ) : null}
      {canRead &&
      !assignmentsQuery.isLoading &&
      !assignmentsQuery.isError &&
      filteredAssignments.length === 0 ? (
        <ThemedText type="bodySmall" style={styles.message}>
          {assignments.length > 0
            ? "Không tìm thấy nhân sự phù hợp."
            : "Chưa có nhân sự được phân công."}
        </ThemedText>
      ) : null}
      {filteredAssignments.map((assignment) => {
        const statusMeta =
          ASSIGNMENT_STATUS_META[assignment.assignmentStatus] ?? {
            label: CourseStaffAssignmentStatusLabel[assignment.assignmentStatus],
            color: Colors.light.textSecondary,
            backgroundColor: Colors.light.backgroundElement,
          };
        const isPrimaryCoach = assignment.assignmentType === "PRIMARY_COACH";

        return (
          <Pressable
            key={assignment.courseStaffAssignmentId}
            accessibilityRole="button"
            accessibilityLabel={`Phân công ${assignment.staffPerson.fullName}`}
            onPress={() => setSelectedAssignment(assignment)}
            style={({ pressed }) => [
              styles.assignmentRow,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <View style={styles.assignmentTop}>
              <UserAvatar
                name={assignment.staffPerson.fullName}
                gender={assignment.staffPerson.gender}
                mode="gender"
                size={42}
              />
              <View style={styles.assignmentMain}>
                <ThemedText
                  type="body"
                  style={styles.assignmentName}
                  numberOfLines={1}
                >
                  {assignment.staffPerson.fullName}
                </ThemedText>
                <ThemedText
                  type="caption"
                  style={[
                    styles.roleText,
                    isPrimaryCoach ? styles.primaryRoleText : null,
                  ]}
                  numberOfLines={1}
                >
                  {AssignmentTypeLabel[assignment.assignmentType]}
                </ThemedText>
              </View>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: statusMeta.backgroundColor },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: statusMeta.color },
                  ]}
                />
                <ThemedText
                  type="caption"
                  style={[styles.statusText, { color: statusMeta.color }]}
                  numberOfLines={1}
                >
                  {statusMeta.label}
                </ThemedText>
              </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.assignmentBottom}>
              <View style={styles.dateStartRow}>
                <AppIcon
                  icon={<Calendar />}
                  size={15}
                  color={Colors.light.textSecondary}
                />
                <ThemedText type="caption" style={styles.dateText}>
                  Từ {formatDateDisplay(assignment.startDate)}
                </ThemedText>
              </View>
              <ThemedText type="caption" style={styles.dateText}>
                {assignment.endDate
                  ? formatDateDisplay(assignment.endDate)
                  : "Không giới hạn"}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}

      <BottomSheetWindow
        visible={Boolean(selectedAssignment)}
        title="Thông tin nhân sự"
        onClose={closeSheetNow}
        footer={<FloatingActionBar placement="sheet" actions={sheetActions} />}
      >
        {selectedAssignment && selectedPerson ? (
          <View style={styles.sheetBody}>
            <View style={styles.sheetHero}>
              <UserAvatar
                name={selectedPerson.fullName}
                gender={selectedPerson.gender}
                imageUrl={selectedPerson.faceImagePath}
                mode="gender"
                size={52}
              />
              <View style={styles.sheetHeroCopy}>
                <ThemedText type="subtitle" style={styles.sheetName}>
                  {selectedPerson.fullName}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.secondary}>
                  {selectedPerson.personCode ?? "Chưa có mã"}
                </ThemedText>
              </View>
              {statusLabel ? (
                <StatusBadge
                  label={statusLabel}
                  tone={
                    selectedPerson.status === "ACTIVE" ? "success" : "neutral"
                  }
                />
              ) : null}
            </View>

            <View style={styles.sheetDivider} />

            <View style={styles.infoList}>
              <InfoRow
                label="Vai trò phân công"
                value={AssignmentTypeLabel[selectedAssignment.assignmentType]}
              />
              <InfoRow label="Giới tính" value={genderLabel} />
              {beltLabel ? <InfoRow label="Đai hiện tại" value={beltLabel} /> : null}
              <InfoRow
                label="Thời gian"
                value={`${selectedAssignment.startDate} – ${selectedAssignment.endDate ?? "Không giới hạn"}`}
              />
            </View>
          </View>
        ) : null}
      </BottomSheetWindow>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <ThemedText type="bodySmall" style={styles.secondary}>
        {label}
      </ThemedText>
      <ThemedText type="bodySmall" style={styles.infoValue}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  searchFieldWrap: { flex: 1, minWidth: 0 },
  message: {
    color: Colors.light.textSecondary,
    textAlign: "center",
    paddingVertical: 16,
  },
  assignmentRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    borderCurve: "continuous",
  },
  assignmentTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  assignmentMain: { flex: 1, minWidth: 0, gap: 2 },
  assignmentName: {
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
    fontWeight: "700",
  },
  roleText: {
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  primaryRoleText: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  assignmentBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dateStartRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateText: {
    color: Colors.light.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  secondary: { color: Colors.light.textSecondary },
  sheetBody: {
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
  sheetHero: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  sheetHeroCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  sheetName: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  infoList: {
    gap: Spacing.two,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
    paddingVertical: 4,
  },
  infoValue: {
    color: Colors.light.text,
    fontWeight: "600",
    textAlign: "right",
    flexShrink: 1,
  },
});
