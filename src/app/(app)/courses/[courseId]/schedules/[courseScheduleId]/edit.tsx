import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { CourseScheduleEditScreen } from "@/features/course/screens/CourseScheduleEditScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function CourseScheduleEditRoute() {
  const params = useLocalSearchParams<{
    courseId?: string;
    courseScheduleId?: string;
  }>();
  const courseId = Array.isArray(params.courseId)
    ? params.courseId[0]
    : params.courseId;
  const courseScheduleId = Array.isArray(params.courseScheduleId)
    ? params.courseScheduleId[0]
    : params.courseScheduleId;

  return courseId && courseScheduleId ? (
    <RequireAnyPermission
      permissions={[Permission.COURSE_UPDATE, Permission.CLASS_SCHEDULE_UPDATE]}
    >
      <CourseScheduleEditScreen
        courseId={courseId}
        courseScheduleId={courseScheduleId}
      />
    </RequireAnyPermission>
  ) : (
    <Redirect href="/courses" />
  );
}
