import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import type { CourseScheduleUpdateRequest } from "@/features/course/api/course.dto";
import {
  CourseScheduleClassPicker,
  CourseScheduleFormFields,
  useCourseScheduleFormState,
} from "@/features/course/components/CourseScheduleFormFields";
import { CourseScheduleStaffAssignmentsSection } from "@/features/course/components/CourseScheduleStaffAssignmentsSection";
import { mapCourseApiToView } from "@/features/course/domain/course.mappers";
import {
  useCourseDetail,
  useUpdateCourseSchedule,
} from "@/features/course/queries/courseCatalogQueries";
import { useCourseScheduleStaffAssignments } from "@/features/course-staff-assignment";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminEmptyState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { CourseScheduleListSkeleton } from "@/features/course/components/CourseSkeletons";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import {
  UnderlineTabs,
  type UnderlineTabItem,
} from "@/shared/ui/UnderlineTabs";
import { useToast } from "@/shared/ui/Toast";

export function CourseScheduleEditScreen({
  courseId,
  courseScheduleId,
}: {
  courseId: string;
  courseScheduleId: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const query = useCourseDetail(courseId);
  const update = useUpdateCourseSchedule();

  const canUpdateSchedule = useCan(Permission.COURSE_UPDATE);
  const canReadAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_READ);
  const canCreateAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_CREATE);
  const canUpdateAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_UPDATE);
  const canEndAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_DELETE);

  const course = useMemo(
    () => (query.data ? mapCourseApiToView(query.data) : undefined),
    [query.data],
  );
  const schedule = useMemo(
    () =>
      course?.schedules.find(
        (item) => item.courseScheduleId === courseScheduleId,
      ),
    [course?.schedules, courseScheduleId],
  );

  const assignmentsQuery = useCourseScheduleStaffAssignments(
    schedule?.courseScheduleId,
    Boolean(schedule) && canReadAssignments,
  );
  const { refreshing, onRefresh } = useScreenRefresh([query, assignmentsQuery]);

  const canManageAssignments =
    canReadAssignments ||
    canCreateAssignment ||
    canUpdateAssignment ||
    canEndAssignment;
  const canShowStaffSection = Boolean(schedule) && canManageAssignments;
  const canSubmitSchedule =
    canUpdateSchedule && !schedule?.successorScheduleId;

  const [section, setSection] = useState<"schedule" | "staff">(
    !canUpdateSchedule && canReadAssignments ? "staff" : "schedule",
  );
  const [staffFooterActions, setStaffFooterActions] = useState<
    FloatingActionItem[]
  >([]);

  useEffect(() => {
    if (!canUpdateSchedule && canShowStaffSection) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSection("staff");
    }
  }, [canShowStaffSection, canUpdateSchedule]);

  const handleCancel = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(`/courses/${courseId}/schedules` as never);
    }
  }, [courseId, router]);

  const handleSubmit = useCallback(
    async (request: CourseScheduleUpdateRequest) => {
      if (!schedule) return;
      try {
        await update.mutateAsync({
          courseId,
          courseScheduleId: schedule.courseScheduleId,
          request,
        });
        toast.show({
          message: "Cập nhật lịch học thành công",
          variant: "success",
        });
        handleCancel();
      } catch (error) {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể cập nhật lịch học. Vui lòng thử lại.",
          ),
          variant: "error",
        });
      }
    },
    [courseId, handleCancel, schedule, toast, update],
  );

  const form = useCourseScheduleFormState({
    active: Boolean(schedule),
    mode: "edit",
    schedule,
    submitting: update.isPending,
    canSubmitSchedule,
    onCancel: handleCancel,
    onSubmit: (request) => void handleSubmit(request),
  });

  const handleStaffFooterActionsChange = useCallback(
    (actions: FloatingActionItem[]) => {
      setStaffFooterActions(actions);
    },
    [],
  );

  const tabOptions: UnderlineTabItem<"schedule" | "staff">[] = [];
  if (canUpdateSchedule) {
    tabOptions.push({ value: "schedule", label: "Thông tin lịch" });
  }
  if (canShowStaffSection) {
    tabOptions.push({ value: "staff", label: "Nhân sự phụ trách" });
  }

  const footerActions: FloatingActionItem[] = schedule
    ? section === "staff"
      ? staffFooterActions
      : form.scheduleActions
    : [];

  return (
    <StackScreenLayout
      title="Chỉnh sửa lịch"
      keyboardAware
      refreshing={refreshing}
      onRefresh={onRefresh}
      floatingContent={
        footerActions.length ? (
          <FloatingActionBar actions={footerActions} />
        ) : undefined
      }
    >
      <View
        style={[
          styles.content,
          footerActions.length
            ? styles.contentWithFloatingBar
            : styles.contentDefaultBottom,
        ]}
      >
        {query.isPending && !schedule ? (
          <CourseScheduleListSkeleton count={2} />
        ) : !schedule ? (
          <AdminEmptyState message="Không tìm thấy lịch học." />
        ) : (
          <>
            {tabOptions.length > 0 ? (
              <UnderlineTabs
                items={tabOptions}
                value={section}
                onChange={setSection}
              />
            ) : null}
            {section === "staff" && canShowStaffSection ? (
              <CourseScheduleStaffAssignmentsSection
                key={`${courseId}-${schedule.courseScheduleId}`}
                visible
                courseId={courseId}
                courseScheduleId={schedule.courseScheduleId}
                scheduleStartDate={schedule.startDate}
                canRead={canReadAssignments}
                canCreate={canCreateAssignment}
                canUpdate={canUpdateAssignment}
                canEnd={canEndAssignment}
                onFooterActionsChange={handleStaffFooterActionsChange}
              />
            ) : (
              <CourseScheduleFormFields
                schedule={schedule}
                submitting={update.isPending}
                canSubmitSchedule={canSubmitSchedule}
                form={form}
              />
            )}
            <CourseScheduleClassPicker form={form} useModal />
          </>
        )}
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 16,
  },
  contentWithFloatingBar: {
    paddingBottom: 140,
  },
  contentDefaultBottom: {
    paddingBottom: 32,
  },
});
