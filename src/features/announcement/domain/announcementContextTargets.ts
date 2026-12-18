import type { AnnouncementSelectedTarget } from "./announcement.types";
import { formatIsoDate, weekdayLabel } from "./announcementTargets";

/**
 * Builders turning a host screen's entity into a locked announcement target.
 * ID rules (match the backend contract):
 *  - BRANCH id is numeric on the host but travels as a string.
 *  - CLASS_SCHEDULE id is the class-schedule (khung giờ) id.
 *  - COURSE_SCHEDULE id is the courseScheduleId, never classScheduleId.
 *  - PERSON id is personId, never studentCode.
 */

function hhmm(value: string | null | undefined): string | null {
  if (!value) return null;
  const [h, m] = value.split(":");
  return h && m ? `${h}:${m}` : value;
}

function timeRange(
  start: string | null | undefined,
  end: string | null | undefined,
): string | null {
  const s = hhmm(start);
  const e = hhmm(end);
  return s && e ? `${s}-${e}` : null;
}

function join(parts: readonly (string | null | undefined)[]): string | null {
  const items = parts.filter((part): part is string => Boolean(part));
  return items.length > 0 ? items.join(" · ") : null;
}

export function classSessionTarget(input: {
  classSessionId: string;
  courseName?: string | null;
  sessionDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  branchName?: string | null;
  statusLabel?: string | null;
}): AnnouncementSelectedTarget {
  const range = timeRange(input.startTime, input.endTime);
  const date = input.sessionDate ? formatIsoDate(input.sessionDate) : null;
  return {
    type: "CLASS_SESSION",
    id: input.classSessionId,
    displayName: input.courseName?.trim() || "Buổi tập",
    subtitle: join([date, range, input.branchName, input.statusLabel]),
    meta: {
      courseName: input.courseName ?? null,
      branchName: input.branchName ?? null,
      sessionDate: input.sessionDate ?? null,
      startTime: hhmm(input.startTime),
      endTime: hhmm(input.endTime),
    },
  };
}

export function courseTarget(input: {
  courseId: string;
  courseName?: string | null;
  branchName?: string | null;
}): AnnouncementSelectedTarget {
  return {
    type: "COURSE",
    id: input.courseId,
    displayName: input.courseName?.trim() || "Khóa học",
    subtitle: join([input.branchName]),
    meta: {
      courseName: input.courseName ?? null,
      branchName: input.branchName ?? null,
    },
  };
}

export function courseScheduleTarget(input: {
  courseScheduleId: string;
  courseName?: string | null;
  weekday?: string | number | null;
  startTime?: string | null;
  endTime?: string | null;
  branchName?: string | null;
}): AnnouncementSelectedTarget {
  const day =
    typeof input.weekday === "string" && input.weekday
      ? weekdayLabel(input.weekday)
      : null;
  const range = timeRange(input.startTime, input.endTime);
  return {
    type: "COURSE_SCHEDULE",
    id: input.courseScheduleId,
    displayName: join([input.courseName, day]) ?? "Lớp học",
    subtitle: join([range, input.branchName]),
    meta: {
      courseName: input.courseName ?? null,
      branchName: input.branchName ?? null,
      startTime: hhmm(input.startTime),
      endTime: hhmm(input.endTime),
    },
  };
}

export function classScheduleTarget(input: {
  classScheduleId: string;
  weekday?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  branchName?: string | null;
}): AnnouncementSelectedTarget {
  const day = input.weekday ? weekdayLabel(input.weekday) : null;
  const range = timeRange(input.startTime, input.endTime);
  return {
    type: "CLASS_SCHEDULE",
    id: input.classScheduleId,
    displayName: join([day, range]) ?? "Ca học",
    subtitle: join([input.branchName]),
    meta: {
      branchName: input.branchName ?? null,
      startTime: hhmm(input.startTime),
      endTime: hhmm(input.endTime),
    },
  };
}

export function branchTarget(input: {
  branchId: number | string;
  name?: string | null;
  address?: string | null;
}): AnnouncementSelectedTarget {
  return {
    type: "BRANCH",
    id: String(input.branchId),
    displayName: input.name?.trim() || "Cơ sở",
    subtitle: join([input.address]),
    meta: {
      branchName: input.name ?? null,
      branchAddress: input.address ?? null,
    },
  };
}

export function trainingPlanTarget(input: {
  trainingPlanId: string;
  name?: string | null;
}): AnnouncementSelectedTarget {
  return {
    type: "TRAINING_PLAN",
    id: input.trainingPlanId,
    displayName: input.name?.trim() || "Gói học",
    subtitle: null,
  };
}

export function personTarget(input: {
  personId: string;
  fullName?: string | null;
  studentCode?: string | null;
}): AnnouncementSelectedTarget {
  return {
    type: "PERSON",
    id: input.personId,
    displayName: input.fullName?.trim() || "Học viên",
    subtitle: join([input.studentCode]),
  };
}
