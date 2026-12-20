import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import {
  CourseMemberRosterScreen,
  isCourseMemberKind,
} from "@/features/course-member-roster";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function CourseMemberRosterRoute() {
  const params = useLocalSearchParams<{ courseId?: string; memberKind?: string }>();
  const courseId = Array.isArray(params.courseId) ? params.courseId[0] : params.courseId;
  const memberKind = Array.isArray(params.memberKind) ? params.memberKind[0] : params.memberKind;

  if (!courseId || !memberKind || !isCourseMemberKind(memberKind)) {
    return <Redirect href="/courses" />;
  }

  return (
    <RequireAnyPermission
      permissions={[
        Permission.STUDENT_ENROLLMENT_READ,
        Permission.COURSE_STAFF_ASSIGNMENT_READ,
      ]}
    >
      <CourseMemberRosterScreen courseId={courseId} memberKind={memberKind} />
    </RequireAnyPermission>
  );
}
