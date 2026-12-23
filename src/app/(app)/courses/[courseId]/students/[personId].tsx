import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { StudentCourseOverviewScreen } from "@/features/student-enrollment";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CourseStudentOverviewRoute() {
  const params = useLocalSearchParams<{ courseId?: string; personId?: string }>();
  const courseId = Array.isArray(params.courseId) ? params.courseId[0] : params.courseId;
  const personId = Array.isArray(params.personId) ? params.personId[0] : params.personId;

  if (!courseId || !personId) {
    return <Redirect href="/courses" />;
  }

  return (
    <RequirePermission permission={Permission.STUDENT_ENROLLMENT_READ}>
      <StudentCourseOverviewScreen courseId={courseId} personId={personId} />
    </RequirePermission>
  );
}
