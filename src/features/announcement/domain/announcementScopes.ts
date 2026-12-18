import type { AnnouncementTargetType } from "../api/announcement.dto";

/** Scopes a course host may offer. */
export type CourseAnnouncementScope =
  | "COURSE"
  | "COURSE_SCHEDULE"
  | "CLASS_SESSION";

const COURSE_SCOPE_ORDER: readonly CourseAnnouncementScope[] = [
  "COURSE",
  "COURSE_SCHEDULE",
  "CLASS_SESSION",
];

/**
 * Only scopes the server allows. COURSE needs BOTH the capability list and a
 * successful per-course validate (assigned-only senders never get it);
 * COURSE_SCHEDULE / CLASS_SESSION come from `capabilities.allowedTargetTypes`
 * (assigned scope is enforced per target by the server at selection time).
 */
export function resolveCourseScopes(input: {
  capabilityTypes: readonly AnnouncementTargetType[] | undefined;
  courseAllowed: boolean;
}): CourseAnnouncementScope[] {
  const types = input.capabilityTypes ?? [];
  return COURSE_SCOPE_ORDER.filter((scope) =>
    scope === "COURSE"
      ? input.courseAllowed && types.includes("COURSE")
      : types.includes(scope),
  );
}

export const COURSE_SCOPE_LABELS: Readonly<
  Record<CourseAnnouncementScope, { title: string; subtitle: string }>
> = {
  COURSE: {
    title: "Cả khóa học",
    subtitle: "Mọi lớp và học viên của khóa học",
  },
  COURSE_SCHEDULE: {
    title: "Một hoặc nhiều lớp",
    subtitle: "Chọn các lớp trong khóa học",
  },
  CLASS_SESSION: {
    title: "Một buổi tập",
    subtitle: "Chọn buổi tập của khóa học",
  },
};
