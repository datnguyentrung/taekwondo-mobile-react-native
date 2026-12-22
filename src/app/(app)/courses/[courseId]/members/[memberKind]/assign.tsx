import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import {
  isCourseMemberKind,
  StaffAssignmentScreen,
} from "@/features/course-member-roster";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CourseStaffAssignmentRoute() {
  const params = useLocalSearchParams<{
    courseId?: string;
    memberKind?: string;
  }>();
  const courseId = Array.isArray(params.courseId)
    ? params.courseId[0]
    : params.courseId;
  const memberKind = Array.isArray(params.memberKind)
    ? params.memberKind[0]
    : params.memberKind;

  if (
    !courseId ||
    !memberKind ||
    !isCourseMemberKind(memberKind) ||
    memberKind === "students"
  ) {
    return <Redirect href="/courses" />;
  }

  return (
    <RequirePermission permission={Permission.COURSE_STAFF_ASSIGNMENT_CREATE}>
      <StaffAssignmentScreen courseId={courseId} memberKind={memberKind} />
    </RequirePermission>
  );
}
