import type {
  SessionCreateRequest,
  SessionScheduleOption,
} from "../api/class-session.dto";

export type ScheduleMode = "preset" | "custom";

export interface SessionCreateFormInput {
  courseId?: string;
  mode: ScheduleMode;
  courseScheduleId?: string | null;
  scheduleWeekday?: number | null;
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
    sessionDate?: string;
    schedule?: string;
    time?: string;
    coaches?: string;
    students?: string;
  };
}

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

/** Suggests the nearest upcoming YYYY-MM-DD on or after `fromDate` matching `isoWeekday` (1..7). */
export function suggestDateForWeekday(isoWeekday: number, fromYmd: string): string {
  const current = getIsoWeekday(fromYmd);
  if (!current || isoWeekday < 1 || isoWeekday > 7) return fromYmd;
  const diff = (isoWeekday - current + 7) % 7;
  const [y, m, d] = fromYmd.split("-").map(Number);
  const next = new Date(y, m - 1, d + diff);
  const yy = String(next.getFullYear());
  const mm = String(next.getMonth() + 1).padStart(2, "0");
  const dd = String(next.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function formatWeekdayLabel(weekday?: number | null): string {
  if (!weekday) return "Lịch học";
  if (weekday === 7) return "Chủ nhật";
  return `Thứ ${weekday + 1}`;
}

export function formatScheduleLabel(schedule: SessionScheduleOption): string {
  const day = formatWeekdayLabel(schedule.weekday);
  const start = toHm(schedule.startTime);
  const end = toHm(schedule.endTime);
  return start && end ? `${day} · ${start} – ${end}` : day;
}

export function validateSessionCreateForm(
  input: SessionCreateFormInput,
): SessionValidationResult {
  const errors: SessionValidationResult["errors"] = {};

  if (!input.courseId) {
    errors.course = "Vui lòng chọn khóa học.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.sessionDate.trim())) {
    errors.sessionDate = "Vui lòng chọn ngày tập.";
  }
  if (input.mode === "preset") {
    if (!input.courseScheduleId) {
      errors.schedule = "Vui lòng chọn lịch học.";
    } else if (input.scheduleWeekday) {
      const actual = getIsoWeekday(input.sessionDate);
      if (actual && actual !== input.scheduleWeekday) {
        errors.sessionDate = `Ngày tập phải rơi vào ${formatWeekdayLabel(input.scheduleWeekday)} hoặc chuyển sang Tùy chỉnh.`;
      }
    }
  }
  const duration = computeDurationMinutes(input.startTime, input.endTime);
  if (duration === null) {
    errors.time = "Giờ kết thúc phải lớn hơn giờ bắt đầu.";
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
    courseScheduleId: input.mode === "preset" ? (input.courseScheduleId ?? null) : null,
    sessionDate: input.sessionDate.trim(),
    status: "SCHEDULED",
    startTime: toHm(input.startTime),
    endTime: toHm(input.endTime),
    note: input.note.trim(),
    coachPersonIds: input.coachPersonIds,
    studentEnrollmentIds: input.studentEnrollmentIds,
  };
}
