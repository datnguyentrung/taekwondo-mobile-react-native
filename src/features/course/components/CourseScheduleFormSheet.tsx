import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import type { CourseScheduleUpdateRequest } from "@/features/course/api/course.dto";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import { CourseScheduleStaffAssignmentsSection } from "@/features/course/components/CourseScheduleStaffAssignmentsSection";
import {
  CourseScheduleClassPicker,
  CourseScheduleFormFields,
  useCourseScheduleFormState,
} from "@/features/course/components/CourseScheduleFormFields";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";

export type CourseScheduleFormSheetProps = {
  visible: boolean;
  mode: "create" | "edit";
  courseId?: string;
  schedule?: CourseScheduleView;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (request: CourseScheduleUpdateRequest) => void;
};

export function CourseScheduleFormSheet({
  visible,
  mode,
  courseId,
  schedule,
  submitting = false,
  onClose,
  onSubmit,
}: CourseScheduleFormSheetProps) {
  const [section, setSection] = useState<"schedule" | "staff">("schedule");
  const [staffFooterActions, setStaffFooterActions] = useState<
    FloatingActionItem[]
  >([]);
  const canUpdateSchedule = useCan(Permission.COURSE_UPDATE);
  const canReadAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_READ);
  const canCreateAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_CREATE);
  const canUpdateAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_UPDATE);
  const canEndAssignment = useCan(Permission.COURSE_STAFF_ASSIGNMENT_DELETE);

  const isEdit = mode === "edit";
  const canManageAssignments =
    canReadAssignments ||
    canCreateAssignment ||
    canUpdateAssignment ||
    canEndAssignment;
  const canShowStaffSection =
    isEdit && Boolean(courseId && schedule) && canManageAssignments;
  const canSubmitSchedule =
    (mode === "create" || canUpdateSchedule) && !schedule?.successorScheduleId;

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSection(
      mode === "edit" && !canUpdateSchedule && canReadAssignments
        ? "staff"
        : "schedule",
    );
  }, [canReadAssignments, canUpdateSchedule, mode, visible]);

  const form = useCourseScheduleFormState({
    active: visible,
    mode,
    schedule,
    submitting,
    canSubmitSchedule,
    onCancel: onClose,
    onSubmit,
  });

  const handleStaffFooterActionsChange = useCallback(
    (actions: FloatingActionItem[]) => {
      setStaffFooterActions(actions);
    },
    [],
  );

  const tabOptions: SegmentedControlOption<"schedule" | "staff">[] = [];
  if (canUpdateSchedule) {
    tabOptions.push({ value: "schedule", label: "Thông tin lịch" });
  }
  if (canShowStaffSection) {
    tabOptions.push({ value: "staff", label: "Nhân sự phụ trách" });
  }

  const footerActions: FloatingActionItem[] =
    section === "staff" ? staffFooterActions : form.scheduleActions;

  return (
    <BottomSheetWindow
      visible={visible}
      title={isEdit ? "Chỉnh sửa lịch" : "Tạo lịch học"}
      heightRatio={0.9}
      accessibilityLabel={`Biểu mẫu ${isEdit ? "chỉnh sửa" : "tạo"} lịch học`}
      onClose={onClose}
      overlay={<CourseScheduleClassPicker form={form} useModal={false} />}
      footer={
        footerActions.length ? (
          <FloatingActionBar placement="sheet" actions={footerActions} />
        ) : undefined
      }
    >
      <View style={styles.form}>
        {isEdit && tabOptions.length > 0 ? (
          <SegmentedControl
            options={tabOptions}
            value={section}
            onChange={setSection}
          />
        ) : null}
        {section === "staff" && canShowStaffSection && courseId && schedule ? (
          <CourseScheduleStaffAssignmentsSection
            key={`${courseId}-${schedule.courseScheduleId}-${visible}`}
            visible={visible}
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
            submitting={submitting}
            canSubmitSchedule={canSubmitSchedule}
            form={form}
          />
        )}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  form: { flexGrow: 1, paddingTop: 16, paddingBottom: 24, gap: 16 },
});
