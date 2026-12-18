import { Redirect, useLocalSearchParams } from "expo-router";

import type { CourseScheduleView } from "@/features/course/domain/course.types";
import { CourseScheduleListScreen } from "@/features/course/screens/CourseScheduleListScreen";

export default function CourseScheduleListRoute() {
  const params = useLocalSearchParams<{ courseId?: string; sessionType?: string; notify?: string }>();
  const notifyParam = Array.isArray(params.notify) ? params.notify[0] : params.notify;
  const courseId = Array.isArray(params.courseId) ? params.courseId[0] : params.courseId;
  const rawSessionType = Array.isArray(params.sessionType) ? params.sessionType[0] : params.sessionType;
  const sessionType: CourseScheduleView["sessionType"] | undefined =
    rawSessionType === "REQUIRED" || rawSessionType === "STANDARD"
      ? rawSessionType
      : undefined;
  return courseId ? <CourseScheduleListScreen courseId={courseId} sessionType={sessionType} notifyMode={notifyParam === "1"} /> : <Redirect href="/courses" />;
}
