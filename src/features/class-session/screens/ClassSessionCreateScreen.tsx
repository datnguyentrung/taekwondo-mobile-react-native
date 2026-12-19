import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBranch, type BranchSimpleResponse } from "@/features/branch";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { StepFlow, type StepFlowStep } from "@/shared/ui/StepFlow";
import { useToast } from "@/shared/ui/Toast";

import type {
  SessionCoachOption,
  SessionStudentOption,
} from "../api/class-session.dto";
import { CoursePickerSheet } from "../components/CoursePickerSheet";
import {
  MemberPickerSheet,
  type MemberPickerItem,
} from "../components/MemberPickerSheet";
import {
  BranchDateStepContent,
  CourseStepContent,
  ScheduleTimeStepContent,
  SummaryStepContent,
} from "../components/CreateSessionStepViews";
import {
  buildSessionCreatePayload,
  toHm,
  validateSessionCreateForm,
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
  const insets = useSafeAreaInsets();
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

  const [selectedBranch, setSelectedBranch] =
    useState<BranchSimpleResponse | null>(null);
  const [sessionDate, setSessionDate] = useState<string>(todayYmd);
  const [startTime, setStartTime] = useState("17:30");
  const [endTime, setEndTime] = useState("19:00");
  const [note, setNote] = useState("");

  const [coachIds, setCoachIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [memberPicker, setMemberPicker] = useState<"coach" | "student" | null>(
    null,
  );

  const contextQuery = useSessionCreationContext(selectedCourse?.id);
  const ctx = contextQuery.data;
  const branchDetailQuery = useBranch(selectedBranch?.branchId);
  const branchSchedules = useMemo(
    () => branchDetailQuery.data?.courseSchedules ?? [],
    [branchDetailQuery.data?.courseSchedules],
  );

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

  // Hydrate default coaches & students whenever course context finishes loading.
  useEffect(() => {
    if (!ctx) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setStartTime((prev) => prev || "17:30");
      setEndTime((prev) => prev || "19:00");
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
        branchId: selectedBranch?.branchId ?? null,
        branchSchedules,
        sessionDate,
        startTime,
        endTime,
        note,
        coachPersonIds: coachIds,
        studentEnrollmentIds: studentIds,
      }),
    [
      branchSchedules,
      coachIds,
      endTime,
      note,
      selectedBranch?.branchId,
      selectedCourse?.id,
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
  };

  const handleSubmit = async () => {
    if (!selectedCourse) return;
    const payload = buildSessionCreatePayload({
      courseId: selectedCourse.id,
      branchId: selectedBranch?.branchId ?? null,
      branchSchedules,
      sessionDate,
      startTime,
      endTime,
      note,
      coachPersonIds: coachIds,
      studentEnrollmentIds: studentIds,
    });
    await createMutation.mutateAsync(payload);
  };

  const steps: StepFlowStep[] = [
    {
      key: "course",
      label: "Khóa học",
      revisionKey: selectedCourse?.id ?? "",
      canProceed:
        Boolean(selectedCourse) &&
        !contextQuery.isLoading &&
        !contextQuery.isError,
      content: (
        <CourseStepContent
          courseName={displayCourse?.name}
          loading={Boolean(selectedCourse) && contextQuery.isLoading}
          errorMessage={
            selectedCourse && contextQuery.isError
              ? getApiErrorMessage(
                  contextQuery.error,
                  "Không thể tải dữ liệu khóa học.",
                )
              : null
          }
          onOpenCoursePicker={() => setCoursePickerOpen(true)}
        />
      ),
    },
    {
      key: "branch-date",
      label: "Cơ sở & Ngày",
      revisionKey: `${selectedBranch?.branchId ?? ""}-${sessionDate}`,
      canProceed:
        Boolean(selectedBranch) && !validation.errors.sessionDate,
      content: (
        <BranchDateStepContent
          selectedBranch={selectedBranch}
          sessionDate={sessionDate}
          onSelectBranch={setSelectedBranch}
          onChangeDate={setSessionDate}
        />
      ),
    },
    {
      key: "time",
      label: "Giờ tập",
      revisionKey: `${startTime}-${endTime}`,
      canProceed:
        !branchDetailQuery.isLoading && !validation.errors.time,
      content: (
        <ScheduleTimeStepContent
          branchName={selectedBranch?.name}
          branchSchedules={branchSchedules}
          branchSchedulesLoading={
            Boolean(selectedBranch) && branchDetailQuery.isLoading
          }
          branchSchedulesError={
            Boolean(selectedBranch) && branchDetailQuery.isError
          }
          onRetryBranchSchedules={() => void branchDetailQuery.refetch()}
          sessionDate={sessionDate}
          startTime={startTime}
          endTime={endTime}
          timeError={validation.errors.time}
          onChangeStartTime={setStartTime}
          onChangeEndTime={setEndTime}
        />
      ),
    },
    {
      key: "summary",
      label: "Tổng kết",
      canProceed: validation.valid,
      content: (
        <SummaryStepContent
          courseName={displayCourse?.name ?? ""}
          branchName={selectedBranch?.name ?? ""}
          sessionDate={sessionDate}
          startTime={startTime}
          endTime={endTime}
          coachCount={coachIds.length}
          studentCount={studentIds.length}
          note={note}
          onPressCoach={() => setMemberPicker("coach")}
          onPressStudent={() => setMemberPicker("student")}
          onChangeNote={setNote}
        />
      ),
    },
  ];

  return (
    <StackScreenLayout
      title="Tạo buổi tập"
      keyboardAware
      refreshEnabled={Boolean(selectedCourse?.id)}
      refreshing={contextQuery.isRefetching}
      onRefresh={() => void contextQuery.refetch()}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(insets.bottom, 20) },
      ]}
    >
      <StepFlow
        steps={steps}
        onSubmit={handleSubmit}
        onSubmitSuccess={() => {
          toast.show({ message: "Đã tạo buổi tập mới.", variant: "success" });
          router.back();
        }}
        getErrorMessage={(err) =>
          getApiErrorMessage(err, "Không thể tạo buổi tập.")
        }
        confirmDialog={{
          title: "Xác nhận tạo buổi tập",
          description: `${displayCourse?.name ?? ""} · ${selectedBranch?.name ?? ""} · ${toHm(startTime)} – ${toHm(endTime)} (${coachIds.length} HLV, ${studentIds.length} học viên).`,
          confirmLabel: "Lưu",
        }}
        submitting={createMutation.isPending}
      />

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
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
});
