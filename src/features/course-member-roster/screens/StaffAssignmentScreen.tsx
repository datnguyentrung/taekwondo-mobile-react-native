import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { Check, Calendar, X } from "reicon-react-native";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useCourseDetail } from "@/features/course/queries/courseCatalogQueries";
import {
  WeekdayCode,
  WeekdayLabel,
} from "@/features/course/constants/schedule.constants";
import {
  AssignmentTypeLabel,
  type AssignmentType,
} from "@/features/course-staff-assignment/constants/course-staff-assignment.constants";
import type { PersonSimpleResponse } from "@/features/person";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import {
  AdminCard,
  AdminListRow,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import {
  FormField,
  PrimaryActionButton,
} from "@/shared/ui/commerce/CommercePrimitives";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { UnderlineTabs } from "@/shared/ui/UnderlineTabs";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, effects, radii, Spacing } from "@/theme";

import type { CourseMemberKind } from "../domain/courseMemberRoster";
import {
  getLocalDate,
  useCreateCourseStaffAssignmentsBatch,
  useStaffCandidates,
} from "../queries/courseMemberRosterQueries";

type StaffAssignmentScreenProps = {
  courseId: string;
  memberKind: Exclude<CourseMemberKind, "students">;
  initialStep?: 1 | 2;
  initialStaffPerson?: {
    personId: string;
    fullName: string;
    personCode?: string | null;
    gender?: boolean | null;
  };
};

type TabKey = "staff" | "assignment";
type DateTarget = "start" | "end" | null;

const assignmentTabs = [
  { value: "staff", label: "1. Nhân sự" },
  { value: "assignment", label: "2. Phân công" },
] as const;

function formatDateDisplay(ymd: string): string {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return y && m && d ? `${d}/${m}/${y}` : ymd;
}

export function StaffAssignmentScreen({
  courseId,
  memberKind,
  initialStep = 1,
  initialStaffPerson,
}: StaffAssignmentScreenProps) {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<1 | 2>(
    initialStaffPerson ? initialStep : 1,
  );
  const [search, setSearch] = useState("");
  const [selectedPerson, setSelectedPerson] =
    useState<PersonSimpleResponse | null>(
      initialStaffPerson
        ? ({
            personId: initialStaffPerson.personId,
            fullName: initialStaffPerson.fullName,
            personCode: initialStaffPerson.personCode ?? undefined,
            gender: initialStaffPerson.gender ?? undefined,
          } as PersonSimpleResponse)
        : null,
    );
  const [selectedScheduleIds, setSelectedScheduleIds] = useState<string[]>([]);
  const [assignmentType, setAssignmentType] = useState<AssignmentType>(
    memberKind === "coaches" ? "PRIMARY_COACH" : "TEACHING_ASSISTANT",
  );
  const [startDate, setStartDate] = useState(getLocalDate());
  const [endDate, setEndDate] = useState("");
  const [dateTarget, setDateTarget] = useState<DateTarget>(null);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitAbortControllerRef = useRef<AbortController | null>(null);

  const courseQuery = useCourseDetail(courseId);
  const candidates = useStaffCandidates(search, step === 1);
  const mutation = useCreateCourseStaffAssignmentsBatch(courseId);

  const sortedSchedules = useMemo(
    () =>
      [...(courseQuery.data?.courseSchedules ?? [])].sort((a, b) => {
        const weekdayDiff = WeekdayCode[a.weekday] - WeekdayCode[b.weekday];
        if (weekdayDiff !== 0) return weekdayDiff;
        return a.startTime.localeCompare(b.startTime);
      }),
    [courseQuery.data?.courseSchedules],
  );

  const groupedSchedules = useMemo(() => {
    const groups = new Map<
      number,
      { branchId: number; branchName: string; schedules: typeof sortedSchedules }
    >();
    for (const schedule of sortedSchedules) {
      const branchId = schedule.branch.branchId;
      const existing = groups.get(branchId);
      if (existing) {
        existing.schedules.push(schedule);
      } else {
        groups.set(branchId, {
          branchId,
          branchName: schedule.branch.name,
          schedules: [schedule],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.branchName.localeCompare(b.branchName, "vi"),
    );
  }, [sortedSchedules]);

  const currentYear = new Date().getFullYear();

  const handleCancelSubmit = useCallback(() => {
    if (submitAbortControllerRef.current) {
      submitAbortControllerRef.current.abort();
      submitAbortControllerRef.current = null;
    }
    setIsSubmitting(false);
  }, []);

  const toggleSchedule = useCallback(
    (scheduleId: string) => {
      const targetSchedule = sortedSchedules.find(
        (item) => item.courseScheduleId === scheduleId,
      );
      setSelectedScheduleIds((prev) => {
        if (prev.includes(scheduleId)) {
          return prev.filter((id) => id !== scheduleId);
        }
        if (targetSchedule) {
          setStartDate((current) =>
            current < targetSchedule.startDate
              ? targetSchedule.startDate
              : current,
          );
          if (targetSchedule.endDate) {
            setEndDate((current) => current || targetSchedule.endDate || "");
          }
        }
        return [...prev, scheduleId];
      });
    },
    [sortedSchedules],
  );

  const handleTabChange = (tab: TabKey) => {
    if (tab === "staff") {
      setStep(1);
      return;
    }
    if (!selectedPerson) {
      toast.show({ message: "Hãy chọn nhân sự trước.", variant: "error" });
      return;
    }
    setStep(2);
  };

  const submit = async () => {
    if (!selectedPerson || selectedScheduleIds.length === 0) return;
    if (endDate && endDate < startDate) {
      toast.show({
        message: "Ngày kết thúc phải từ ngày bắt đầu trở đi.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);
    const abortController = new AbortController();
    submitAbortControllerRef.current = abortController;

    try {
      await mutation.mutateAsync({
        request: {
          staffPersonId: selectedPerson.personId,
          courseScheduleIds: selectedScheduleIds,
          assignmentType,
          startDate,
          endDate: endDate || null,
          assignmentStatus: "ACTIVE",
          note: note || null,
        },
        signal: abortController.signal,
      });
      toast.show({
        message:
          selectedScheduleIds.length > 1
            ? `Đã thêm ${selectedScheduleIds.length} phân công.`
            : "Đã thêm phân công.",
        variant: "success",
      });
      router.back();
    } catch (error) {
      if (
        (error as { name?: string })?.name === "AbortError" ||
        (error as { code?: string })?.code === "ERR_CANCELED"
      ) {
        return;
      }
      toast.show({
        message:
          "Không thể thêm phân công. Vui lòng kiểm tra thời gian và thử lại.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
      submitAbortControllerRef.current = null;
    }
  };

  const candidatePeople = candidates.data?.content ?? [];
  const hasCandidates = candidatePeople.length > 0;
  const activeTab: TabKey = step === 1 ? "staff" : "assignment";

  return (
    <>
      <StackScreenLayout
        title={step === 1 ? "Chọn nhân sự" : "Thông tin phân công"}
        refreshEnabled={false}
        scrollEnabled={false}
        contentContainerStyle={styles.layoutContent}
        floatingContent={
          step === 2 ? (
            <FloatingActionBar
              actions={[
                {
                  label: "Quay lại",
                  variant: "secondary",
                  onPress: () => setStep(1),
                  accessibilityLabel: "Quay lại chọn nhân sự",
                },
                {
                  label:
                    selectedScheduleIds.length > 1
                      ? `Thêm (${selectedScheduleIds.length})`
                      : "Thêm",
                  requiresNetwork: true,
                  variant: "primary",
                  loading: isSubmitting,
                  disabled:
                    selectedScheduleIds.length === 0 ||
                    !selectedPerson ||
                    isSubmitting,
                  onPress: () => void submit(),
                  accessibilityLabel: "Lưu phân công nhân sự",
                },
              ]}
            />
          ) : undefined
        }
      >
        <View style={styles.stickyTabs}>
          <UnderlineTabs
            items={assignmentTabs}
            value={activeTab}
            onChange={handleTabChange}
          />
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {step === 1 ? (
            <>
              <AdminSearchField
                value={search}
                onChangeText={setSearch}
                placeholder="Tìm tên hoặc mã nhân sự..."
                accessibilityLabel="Tìm nhân sự"
              />
              {candidates.isLoading ? (
                <View accessibilityLabel="Đang tải nhân sự" style={styles.state}>
                  <ActivityIndicator color={Colors.light.primary} />
                </View>
              ) : null}
              {candidates.isError ? (
                <View style={styles.state}>
                  <ThemedText type="bodySmall" style={styles.emptyText}>
                    Không thể tải danh sách nhân sự.
                  </ThemedText>
                  <PrimaryActionButton
                    title="Thử lại"
                    variant="outline"
                    onPress={() => void candidates.refetch()}
                  />
                </View>
              ) : null}
              {hasCandidates ? (
                <AdminCard style={styles.candidateCard}>
                  {candidatePeople.map((person, index) => (
                    <View
                      key={person.personId}
                      style={
                        index < candidatePeople.length - 1
                          ? styles.choiceDivider
                          : undefined
                      }
                    >
                      <AdminListRow
                        title={person.fullName}
                        subtitle={person.personCode ?? "Chưa có mã"}
                        leading={
                          <UserAvatar
                            name={person.fullName}
                            imageUrl={person.faceImagePath}
                            gender={person.gender}
                            size={40}
                          />
                        }
                        onPress={() => {
                          setSelectedPerson(person);
                          setStep(2);
                        }}
                      />
                    </View>
                  ))}
                </AdminCard>
              ) : null}
              {!candidates.isLoading && !candidates.isError && !hasCandidates ? (
                <View style={styles.state}>
                  <ThemedText type="bodySmall" style={styles.emptyText}>
                    Không tìm thấy nhân sự ACTIVE.
                  </ThemedText>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <View style={styles.selectedPersonSummary}>
                <UserAvatar
                  name={selectedPerson?.fullName}
                  imageUrl={selectedPerson?.faceImagePath}
                  gender={selectedPerson?.gender}
                  size={40}
                />
                <View style={styles.flex}>
                  <ThemedText type="caption" style={styles.secondaryText}>
                    Nhân sự đã chọn
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.strongText}>
                    {selectedPerson?.fullName}
                  </ThemedText>
                </View>
              </View>

              <ThemedText type="bodySmall" style={styles.fieldLabel}>
                Lịch học (có thể chọn nhiều)
              </ThemedText>
              {courseQuery.isLoading ? (
                <View style={styles.state}>
                  <ActivityIndicator color={Colors.light.primary} />
                </View>
              ) : sortedSchedules.length === 0 ? (
                <ThemedText type="caption" style={styles.secondaryText}>
                  Chưa có lịch học nào trong lớp này.
                </ThemedText>
              ) : (
                <View style={styles.branchGroupList}>
                  {groupedSchedules.map((group) => (
                    <View key={group.branchId} style={styles.branchGroup}>
                      <ThemedText type="caption" style={styles.branchHeader}>
                        {group.branchName}
                      </ThemedText>
                      <View style={styles.optionList}>
                        {group.schedules.map((schedule) => {
                          const selected = selectedScheduleIds.includes(
                            schedule.courseScheduleId,
                          );
                          const weekday =
                            WeekdayLabel[schedule.weekday] ?? schedule.weekday;
                          const label = `${weekday}, ${schedule.startTime.slice(0, 5)}–${schedule.endTime.slice(0, 5)}`;
                          return (
                            <Pressable
                              key={schedule.courseScheduleId}
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked: selected }}
                              onPress={() =>
                                toggleSchedule(schedule.courseScheduleId)
                              }
                              style={({ pressed }) => [
                                styles.option,
                                styles.optionRow,
                                selected ? styles.optionSelected : null,
                                pressed ? styles.pressed : null,
                              ]}
                            >
                              <View style={styles.flex}>
                                <ThemedText
                                  type="caption"
                                  style={styles.strongText}
                                >
                                  {label}
                                </ThemedText>
                              </View>
                              <View
                                style={[
                                  styles.checkbox,
                                  selected ? styles.checkboxSelected : null,
                                ]}
                              >
                                {selected ? (
                                  <AppIcon
                                    icon={<Check />}
                                    size={14}
                                    color={Colors.light.surface}
                                  />
                                ) : null}
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {memberKind === "coaches" ? (
                <>
                  <ThemedText type="bodySmall" style={styles.fieldLabel}>
                    Vai trò
                  </ThemedText>
                  <View style={styles.roleOptions}>
                    {(
                      ["PRIMARY_COACH", "ASSISTANT_COACH"] as AssignmentType[]
                    ).map((role) => (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{
                          selected: assignmentType === role,
                        }}
                        key={role}
                        onPress={() => setAssignmentType(role)}
                        style={[
                          styles.option,
                          styles.flex,
                          assignmentType === role
                            ? styles.optionSelected
                            : null,
                        ]}
                      >
                        <ThemedText type="caption" style={styles.strongText}>
                          {AssignmentTypeLabel[role]}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}

              <View style={styles.fieldGroup}>
                <ThemedText type="bodySmall" style={styles.fieldLabel}>
                  Ngày bắt đầu
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chọn ngày bắt đầu"
                  onPress={() => setDateTarget("start")}
                  style={({ pressed }) => [
                    styles.dateField,
                    pressed ? styles.pressed : null,
                  ]}
                >
                  <ThemedText
                    type="bodySmall"
                    style={startDate ? styles.strongText : styles.secondaryText}
                  >
                    {startDate ? formatDateDisplay(startDate) : "Chọn ngày"}
                  </ThemedText>
                  <AppIcon
                    icon={<Calendar />}
                    size={18}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>
              </View>

              <View style={styles.fieldGroup}>
                <ThemedText type="bodySmall" style={styles.fieldLabel}>
                  Ngày kết thúc (không bắt buộc)
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chọn ngày kết thúc"
                  onPress={() => setDateTarget("end")}
                  style={({ pressed }) => [
                    styles.dateField,
                    pressed ? styles.pressed : null,
                  ]}
                >
                  <ThemedText
                    type="bodySmall"
                    style={endDate ? styles.strongText : styles.secondaryText}
                  >
                    {endDate ? formatDateDisplay(endDate) : "Không thời hạn"}
                  </ThemedText>
                  <View style={styles.dateActions}>
                    {endDate ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Xóa ngày kết thúc"
                        hitSlop={8}
                        onPress={(e) => {
                          e.stopPropagation();
                          setEndDate("");
                        }}
                        style={styles.clearDateButton}
                      >
                        <AppIcon
                          icon={<X />}
                          size={16}
                          color={Colors.light.textSecondary}
                        />
                      </Pressable>
                    ) : null}
                    <AppIcon
                      icon={<Calendar />}
                      size={18}
                      color={Colors.light.textSecondary}
                    />
                  </View>
                </Pressable>
              </View>

              <FormField
                label="Ghi chú (không bắt buộc)"
                value={note}
                onChangeText={setNote}
                multiline
              />
            </>
          )}
        </ScrollView>
      </StackScreenLayout>

      <DatePickerSheet
        visible={dateTarget !== null}
        title={
          dateTarget === "start" ? "Chọn ngày bắt đầu" : "Chọn ngày kết thúc"
        }
        value={dateTarget === "start" ? startDate : endDate || startDate}
        minYear={currentYear - 5}
        maxYear={currentYear + 5}
        onClose={() => setDateTarget(null)}
        onConfirm={(selectedYmd) => {
          if (dateTarget === "start") {
            setStartDate(selectedYmd);
          } else if (dateTarget === "end") {
            setEndDate(selectedYmd);
          }
          setDateTarget(null);
        }}
      />

      <CancellableLoadingOverlay
        visible={isSubmitting}
        message="Đang thêm phân công..."
        cancelLabel="Hủy"
        onCancel={handleCancelSubmit}
      />
    </>
  );
}

const styles = StyleSheet.create({
  layoutContent: {
    gap: 0,
  },
  stickyTabs: {
    backgroundColor: Colors.light.surface,
  },
  content: {
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 120,
  },
  state: {
    minHeight: 112,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  emptyText: { color: Colors.light.textSecondary, textAlign: "center" },
  candidateCard: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    overflow: "hidden",
  },
  choiceDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  flex: { flex: 1, minWidth: 0 },
  strongText: { color: Colors.light.text, fontWeight: "600" },
  secondaryText: { color: Colors.light.textSecondary },
  pressed: effects.pressed,
  selectedPersonSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundElement,
    borderCurve: "continuous",
  },
  fieldGroup: { gap: 6 },
  fieldLabel: { color: Colors.light.text, fontWeight: "600", marginTop: 4 },
  branchGroupList: { gap: 12 },
  branchGroup: { gap: 6 },
  branchHeader: {
    color: Colors.light.textSecondary,
    fontWeight: "600",
    paddingHorizontal: 2,
  },
  optionList: { gap: 8 },
  option: {
    minHeight: 48,
    justifyContent: "center",
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    borderCurve: "continuous",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  optionSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primarySoft,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
  checkboxSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
  roleOptions: { flexDirection: "row", gap: 8 },
  dateField: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    borderCurve: "continuous",
  },
  dateActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  clearDateButton: {
    padding: 2,
  },
});
