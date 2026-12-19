import type { BranchCourseScheduleItem } from "@/features/branch";
import type { Weekday } from "@/features/course/constants/schedule.constants";
import type { SessionCreateRequest } from "../api/class-session.dto";

export interface SessionCreateFormInput {
  courseId?: string;
  branchId?: number | null;
  branchSchedules?: BranchCourseScheduleItem[];
  sessionDate: string;
  startTime: string;
  endTime: string;
  note: string;
  coachPersonIds: string[];
  studentEnrollmentIds: string[];
}

export interface SessionValidationResult {
  valid: boolean;
  errors: {
    course?: string;
    branch?: string;
    sessionDate?: string;
    time?: string;
    coaches?: string;
    students?: string;
  };
}

const ISO_TO_WEEKDAY: Record<number, Weekday> = {
  1: "MONDAY",
  2: "TUESDAY",
  3: "WEDNESDAY",
  4: "THURSDAY",
  5: "FRIDAY",
  6: "SATURDAY",
  7: "SUNDAY",
};

/** Parses HH:mm or HH:mm:ss to minutes from midnight; returns null if invalid. */
export function parseTimeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim());
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

export function computeDurationMinutes(startTime: string, endTime: string): number | null {
  const s = parseTimeToMinutes(startTime);
  const e = parseTimeToMinutes(endTime);
  if (s === null || e === null || e <= s) return null;
  return e - s;
}

/** Normalizes HH:mm(:ss) to HH:mm for display. */
export function toHm(value?: string | null): string {
  if (!value) return "";
  const parts = value.trim().split(":");
  if (parts.length < 2) return value;
  return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
}

/** Returns ISO weekday (1 = Mon .. 7 = Sun) for YYYY-MM-DD. */
export function getIsoWeekday(ymd: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const day = d.getDay();
  return day === 0 ? 7 : day;
}

export function formatWeekdayLabel(weekday?: number | null): string {
  if (!weekday) return "Lịch học";
  if (weekday === 7) return "Chủ nhật";
  return `Thứ ${weekday + 1}`;
}

/**
 * Finds the first active branch course schedule that overlaps with (sessionDate, startTime, endTime).
 * Boundary-touching intervals (e.g. 18:00-19:30 and 19:30-21:00) do not overlap.
 */
export function findOverlappingBranchSchedule(input: {
  sessionDate: string;
  startTime: string;
  endTime: string;
  branchSchedules?: BranchCourseScheduleItem[];
}): BranchCourseScheduleItem | null {
  const schedules = input.branchSchedules ?? [];
  if (schedules.length === 0) return null;

  const isoWeekday = getIsoWeekday(input.sessionDate);
  if (!isoWeekday) return null;
  const sessionWeekday = ISO_TO_WEEKDAY[isoWeekday];

  const startMin = parseTimeToMinutes(input.startTime);
  const endMin = parseTimeToMinutes(input.endTime);
  if (startMin === null || endMin === null || endMin <= startMin) return null;

  const date = input.sessionDate.trim();
  for (const schedule of schedules) {
    if (schedule.status !== "ACTIVE") continue;
    if (schedule.weekday !== sessionWeekday) continue;
    if (date < schedule.startDate) continue;
    if (schedule.endDate && date > schedule.endDate) continue;

    const schedStart = parseTimeToMinutes(schedule.startTime);
    const schedEnd = parseTimeToMinutes(schedule.endTime);
    if (schedStart === null || schedEnd === null) continue;

    if (startMin < schedEnd && endMin > schedStart) {
      return schedule;
    }
  }
  return null;
}

export function validateSessionCreateForm(
  input: SessionCreateFormInput,
): SessionValidationResult {
  const errors: SessionValidationResult["errors"] = {};

  if (!input.courseId) {
    errors.course = "Vui lòng chọn khóa học.";
  }
  if (!input.branchId) {
    errors.branch = "Vui lòng chọn cơ sở.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.sessionDate.trim())) {
    errors.sessionDate = "Vui lòng chọn ngày tập.";
  }
  const duration = computeDurationMinutes(input.startTime, input.endTime);
  if (duration === null) {
    errors.time = "Giờ kết thúc phải lớn hơn giờ bắt đầu.";
  } else if (input.branchId && input.branchSchedules?.length) {
    const conflict = findOverlappingBranchSchedule({
      sessionDate: input.sessionDate,
      startTime: input.startTime,
      endTime: input.endTime,
      branchSchedules: input.branchSchedules,
    });
    if (conflict) {
      errors.time = `Khung giờ trùng với lịch học có sẵn của cơ sở (${toHm(conflict.startTime)} – ${toHm(conflict.endTime)}).`;
    }
  }
  if (input.coachPersonIds.length === 0) {
    errors.coaches = "Cần chọn ít nhất 1 huấn luyện viên.";
  }
  if (input.studentEnrollmentIds.length === 0) {
    errors.students = "Cần chọn ít nhất 1 học viên.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildSessionCreatePayload(
  input: SessionCreateFormInput,
): SessionCreateRequest {
  return {
    courseId: input.courseId as string,
    courseScheduleId: null,
    branchId: input.branchId ?? null,
    sessionDate: input.sessionDate.trim(),
    status: "SCHEDULED",
    startTime: toHm(input.startTime),
    endTime: toHm(input.endTime),
    note: input.note.trim(),
    coachPersonIds: input.coachPersonIds,
    studentEnrollmentIds: input.studentEnrollmentIds,
  };
}
