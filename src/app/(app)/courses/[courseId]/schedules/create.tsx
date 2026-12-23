import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { CourseScheduleCreateScreen } from "@/features/course/screens/CourseScheduleCreateScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function CourseScheduleCreateRoute() {
  const params = useLocalSearchParams<{
    courseId?: string;
    sessionType?: string;
  }>();
  const courseId = Array.isArray(params.courseId)
    ? params.courseId[0]
    : params.courseId;
  const rawSessionType = Array.isArray(params.sessionType)
    ? params.sessionType[0]
    : params.sessionType;
  const initialSessionType: "REQUIRED" | "STANDARD" =
    rawSessionType === "REQUIRED" ? "REQUIRED" : "STANDARD";

  return courseId ? (
    <RequireAnyPermission
      permissions={[Permission.COURSE_UPDATE, Permission.CLASS_SCHEDULE_UPDATE]}
    >
      <CourseScheduleCreateScreen
        courseId={courseId}
        initialSessionType={initialSessionType}
      />
    </RequireAnyPermission>
  ) : (
    <Redirect href="/courses" />
  );
}
