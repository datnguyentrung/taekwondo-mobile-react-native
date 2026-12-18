import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronDown, ChevronRight } from "reicon-react-native";

import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminCard,
  AdminField,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

import type {
  SessionCoachOption,
  SessionScheduleOption,
  SessionStudentOption,
} from "../api/class-session.dto";
import { SessionCreationContextSkeleton } from "../components/ClassSessionSkeletons";
import { CoursePickerSheet } from "../components/CoursePickerSheet";
import { CreateSessionConfirmModal } from "../components/CreateSessionConfirmModal";
import {
  MemberPickerSheet,
  type MemberPickerItem,
} from "../components/MemberPickerSheet";
import { ScheduleModeSection } from "../components/ScheduleModeSection";
import {
  buildSessionCreatePayload,
  suggestDateForWeekday,
  toHm,
  validateSessionCreateForm,
  type ScheduleMode,
} from "../domain/classSessionCreateValidation";
import {
  useCreateClassSession,
  useSessionCreationContext,
} from "../queries/classSessionQueries";

function todayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ClassSessionCreateScreen({
  initialCourseId,
}: {
  initialCourseId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const createMutation = useCreateClassSession();

  const [selectedCourse, setSelectedCourse] = useState<{
    id: string;
    name: string;
    subtitle?: string;
  } | null>(
    initialCourseId ? { id: initialCourseId, name: "Đang tải..." } : null,
  );
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);

  const [mode, setMode] = useState<ScheduleMode>("preset");
  const [selectedSchedule, setSelectedSchedule] =
    useState<SessionScheduleOption | null>(null);
  const [sessionDate, setSessionDate] = useState<string>(todayYmd);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);

  const [coachIds, setCoachIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [memberPicker, setMemberPicker] = useState<"coach" | "student" | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);

  const contextQuery = useSessionCreationContext(selectedCourse?.id);
  const ctx = contextQuery.data;

  const displayCourse = useMemo(
    () =>
      selectedCourse && ctx && selectedCourse.id === ctx.courseId
        ? {
            id: ctx.courseId,
            name: ctx.courseName,
            subtitle: `${ctx.summary.activeStudentCount} học viên`,
          }
        : selectedCourse,
    [selectedCourse, ctx],
  );

  // Hydrate defaults whenever course context finishes loading.
  useEffect(() => {
    if (!ctx) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const firstSchedule = ctx.courseSchedules[0] ?? null;
      if (firstSchedule) {
        setMode("preset");
        setSelectedSchedule(firstSchedule);
        setStartTime(toHm(firstSchedule.startTime));
        setEndTime(toHm(firstSchedule.endTime));
        if (firstSchedule.weekday) {
          setSessionDate(
            suggestDateForWeekday(firstSchedule.weekday, todayYmd()),
          );
        }
      } else {
        setMode("custom");
        setSelectedSchedule(null);
        setStartTime("17:30");
        setEndTime("19:00");
      }
      setCoachIds(ctx.coaches.map((c: SessionCoachOption) => c.personId));
      setStudentIds(
        ctx.activeStudentEnrollments.map(
          (s: SessionStudentOption) => s.studentEnrollmentId,
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [ctx]);

  const courseCoaches: MemberPickerItem[] = useMemo(
    () =>
      (ctx?.coaches ?? []).map((c: SessionCoachOption) => ({
        id: c.personId,
        fullName: c.fullName,
        subtitle: c.personCode ?? "HLV của khóa",
      })),
    [ctx?.coaches],
  );

  const courseStudents: MemberPickerItem[] = useMemo(
    () =>
      (ctx?.activeStudentEnrollments ?? []).map((s: SessionStudentOption) => ({
        id: s.studentEnrollmentId,
        fullName: s.fullName,
        subtitle: s.personCode ?? "Đang theo học",
        imageUrl: s.faceImagePath ?? null,
      })),
    [ctx?.activeStudentEnrollments],
  );

  const validation = useMemo(
    () =>
      validateSessionCreateForm({
        courseId: selectedCourse?.id,
        mode,
        courseScheduleId: selectedSchedule?.courseScheduleId ?? null,
        scheduleWeekday: selectedSchedule?.weekday ?? null,
        sessionDate,
        startTime,
        endTime,
        note,
        coachPersonIds: coachIds,
        studentEnrollmentIds: studentIds,
      }),
    [
      coachIds,
      endTime,
      mode,
      note,
      selectedCourse?.id,
      selectedSchedule?.courseScheduleId,
      selectedSchedule?.weekday,
      sessionDate,
      startTime,
      studentIds,
    ],
  );

  const handleSelectCourse = (course: {
    courseId: string;
    name: string;
    subtitle?: string;
  }) => {
    setSelectedCourse({
      id: course.courseId,
      name: course.name,
      subtitle: course.subtitle,
    });
    setShowValidation(false);
  };

  const handleSelectSchedule = (schedule: SessionScheduleOption) => {
    setSelectedSchedule(schedule);
    setStartTime(toHm(schedule.startTime));
    setEndTime(toHm(schedule.endTime));
    if (schedule.weekday) {
      setSessionDate(suggestDateForWeekday(schedule.weekday, todayYmd()));
    }
  };

  const handleChangeMode = (next: ScheduleMode) => {
    setMode(next);
    if (next === "custom") {
      // Clear courseScheduleId but retain current start/end times for quick adjustment.
      setSelectedSchedule(null);
    } else if (ctx?.courseSchedules[0]) {
      handleSelectSchedule(ctx.courseSchedules[0]);
    }
  };

  const handleOpenConfirm = () => {
    setShowValidation(true);
    if (!validation.valid) {
      toast.show({
        message: "Vui lòng kiểm tra lại các trường thông tin còn thiếu.",
        variant: "warning",
      });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmCreate = () => {
    if (!selectedCourse) return;
    const payload = buildSessionCreatePayload({
      courseId: selectedCourse.id,
      mode,
      courseScheduleId: selectedSchedule?.courseScheduleId ?? null,
      scheduleWeekday: selectedSchedule?.weekday ?? null,
      sessionDate,
      startTime,
      endTime,
      note,
      coachPersonIds: coachIds,
      studentEnrollmentIds: studentIds,
    });
    createMutation.mutate(payload, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.show({ message: "Đã tạo buổi tập mới.", variant: "success" });
        router.back();
      },
      onError: (err) => {
        setConfirmOpen(false);
        toast.show({
          message: getApiErrorMessage(err, "Không thể tạo buổi tập."),
          variant: "error",
        });
      },
    });
  };

  const formDisabled = !selectedCourse || contextQuery.isLoading;

  return (
    <StackScreenLayout
      title="Tạo buổi tập"
      keyboardAware
      refreshEnabled={Boolean(selectedCourse?.id)}
      refreshing={contextQuery.isRefetching}
      onRefresh={() => void contextQuery.refetch()}
      contentContainerStyle={styles.content}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              key: "create",
              label: "Tạo buổi tập",
              variant: "primary",
              loading: createMutation.isPending,
              disabled:
                !selectedCourse ||
                contextQuery.isLoading ||
                createMutation.isPending,
              onPress: handleOpenConfirm,
              testID: "class-session-create-submit",
            },
          ]}
        />
      }
    >
      <View style={styles.section}>
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionLabel}
        >
          KHÓA HỌC
        </ThemedText>
        <Pressable
          onPress={() => setCoursePickerOpen(true)}
          style={styles.courseCard}
        >
          <View style={styles.courseCopy}>
            <ThemedText type="body" style={styles.boldText} numberOfLines={1}>
              {displayCourse?.name ?? "Chọn khóa học"}
            </ThemedText>
            {/* <ThemedText
              type="caption"
              themeColor="textSecondary"
              numberOfLines={1}
            >
              {displayCourse?.subtitle ?? "Nhấn để chọn khóa học"}
            </ThemedText> */}
          </View>
          <AppIcon icon={<ChevronDown />} size={20} color={Colors.light.icon} />
        </Pressable>
      </View>

      {selectedCourse && contextQuery.isLoading ? (
        <SessionCreationContextSkeleton />
      ) : selectedCourse && contextQuery.isError ? (
        <AdminInfoBanner tone="warning">
          {getApiErrorMessage(
            contextQuery.error,
            "Không thể tải dữ liệu khóa học.",
          )}
        </AdminInfoBanner>
      ) : (
        <>
          <ScheduleModeSection
            disabled={formDisabled}
            mode={mode}
            schedules={ctx?.courseSchedules ?? []}
            selectedScheduleId={selectedSchedule?.courseScheduleId ?? null}
            sessionDate={sessionDate}
            startTime={startTime}
            endTime={endTime}
            dateError={
              showValidation ? validation.errors.sessionDate : undefined
            }
            timeError={showValidation ? validation.errors.time : undefined}
            onChangeMode={handleChangeMode}
            onSelectSchedule={handleSelectSchedule}
            onChangeDate={setSessionDate}
            onChangeStartTime={setStartTime}
            onChangeEndTime={setEndTime}
          />

          <View style={[styles.section, formDisabled && styles.disabled]}>
            <ThemedText
              type="caption"
              themeColor="textSecondary"
              style={styles.sectionLabel}
            >
              THÀNH VIÊN
            </ThemedText>
            <AdminCard style={styles.membersCard}>
              <Pressable
                disabled={formDisabled}
                onPress={() => setMemberPicker("coach")}
                style={styles.memberRow}
              >
                <ThemedText type="body">Huấn luyện viên</ThemedText>
                <View style={styles.memberRight}>
                  <ThemedText type="body" style={styles.boldText}>
                    {coachIds.length} người
                  </ThemedText>
                  <AppIcon
                    icon={<ChevronRight />}
                    size={18}
                    color={Colors.light.icon}
                  />
                </View>
              </Pressable>
              <Pressable
                disabled={formDisabled}
                onPress={() => setMemberPicker("student")}
                style={[styles.memberRow, styles.memberRowLast]}
              >
                <ThemedText type="body">Học viên</ThemedText>
                <View style={styles.memberRight}>
                  <ThemedText type="body" style={styles.boldText}>
                    {studentIds.length} người
                  </ThemedText>
                  <AppIcon
                    icon={<ChevronRight />}
                    size={18}
                    color={Colors.light.icon}
                  />
                </View>
              </Pressable>
            </AdminCard>
            {showValidation &&
            (validation.errors.coaches || validation.errors.students) ? (
              <ThemedText type="caption" style={styles.errorText}>
                {validation.errors.coaches ?? validation.errors.students}
              </ThemedText>
            ) : null}
          </View>

          {showNote ? (
            <AdminField
              label="Ghi chú"
              value={note}
              onChangeText={setNote}
              placeholder="Nhập ghi chú buổi tập (không bắt buộc)"
              multiline
            />
          ) : (
            <Pressable
              disabled={formDisabled}
              onPress={() => setShowNote(true)}
            >
              <ThemedText type="bodySmall" themeColor="textSecondary">
                + Thêm ghi chú
              </ThemedText>
            </Pressable>
          )}
        </>
      )}

      <CoursePickerSheet
        visible={coursePickerOpen}
        selectedCourseId={selectedCourse?.id}
        onSelect={handleSelectCourse}
        onClose={() => setCoursePickerOpen(false)}
      />

      <MemberPickerSheet
        visible={memberPicker !== null}
        role={memberPicker ?? "coach"}
        courseId={selectedCourse?.id}
        courseMembers={
          memberPicker === "student" ? courseStudents : courseCoaches
        }
        selectedIds={memberPicker === "student" ? studentIds : coachIds}
        allowExtra={
          memberPicker === "coach"
            ? Boolean(ctx?.permissions.canCustomizeCoaches ?? true)
            : Boolean(ctx?.permissions.canCustomizeStudents)
        }
        onConfirm={(nextIds) => {
          if (memberPicker === "student") setStudentIds(nextIds);
          else setCoachIds(nextIds);
        }}
        onClose={() => setMemberPicker(null)}
      />

      <CreateSessionConfirmModal
        visible={confirmOpen}
        courseName={displayCourse?.name ?? ""}
        sessionDate={sessionDate}
        timeRange={`${toHm(startTime)} – ${toHm(endTime)}`}
        coachCount={coachIds.length}
        studentCount={studentIds.length}
        pending={createMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmCreate}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  section: { gap: 8 },
  disabled: { opacity: 0.45 },
  sectionLabel: { letterSpacing: 0.6, fontWeight: "700" },
  courseCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  courseIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundSelected,
    alignItems: "center",
    justifyContent: "center",
  },
  courseCopy: { flex: 1, gap: 2 },
  boldText: { fontWeight: "700" },
  membersCard: { paddingVertical: 4 },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  memberRowLast: { borderBottomWidth: 0 },
  memberRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  errorText: { color: Colors.light.error },
});
