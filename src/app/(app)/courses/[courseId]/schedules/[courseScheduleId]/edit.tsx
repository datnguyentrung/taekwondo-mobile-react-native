import { Redirect, useLocalSearchParams } from "expo-router";

import { CourseScheduleEditScreen } from "@/features/course/screens/CourseScheduleEditScreen";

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
    <CourseScheduleEditScreen
      courseId={courseId}
      courseScheduleId={courseScheduleId}
    />
  ) : (
    <Redirect href="/courses" />
  );
}
