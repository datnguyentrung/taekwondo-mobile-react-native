import { vnNowIso } from "./announcementLifecycle";

export const SCHEDULE_MIN_LEAD_MINUTES = 1;
export const SCHEDULE_MAX_DAYS = 30;
export const SCHEDULE_TIMEZONE_LABEL = "giờ Việt Nam (UTC+7)";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Parse a local "yyyy-MM-ddTHH:mm:ss" as a UTC-based instant (offset-free math). */
function localToMs(local: string): number {
  return Date.parse(`${local.slice(0, 19)}Z`);
}

export type ScheduleValidation =
  | { ok: true; scheduledAt: string }
  | { ok: false; message: string };

/**
 * Validates a VN-local date + time against the server window
 * (now + 1 minute .. now + 30 days). All maths is on VN-local strings, so the
 * device time zone never matters.
 */
export function validateSchedule(
  dateYmd: string | null | undefined,
  timeHm: string | null | undefined,
  nowMs: number = Date.now(),
): ScheduleValidation {
  if (!dateYmd || !DATE_RE.test(dateYmd) || !timeHm || !TIME_RE.test(timeHm)) {
    return { ok: false, message: "Chọn ngày và giờ gửi." };
  }
  const scheduledAt = `${dateYmd}T${timeHm}:00`;
  const target = localToMs(scheduledAt);
  const now = localToMs(vnNowIso(nowMs));
  if (Number.isNaN(target)) return { ok: false, message: "Thời gian không hợp lệ." };
  if (target < now + SCHEDULE_MIN_LEAD_MINUTES * 60_000) {
    return { ok: false, message: "Giờ gửi phải sau thời điểm hiện tại ít nhất 1 phút." };
  }
  if (target > now + SCHEDULE_MAX_DAYS * 24 * 3_600_000) {
    return { ok: false, message: `Chỉ hẹn giờ tối đa ${SCHEDULE_MAX_DAYS} ngày tới.` };
  }
  return { ok: true, scheduledAt };
}

export function splitScheduledAt(value: string | null | undefined): {
  date: string;
  time: string;
} {
  if (!value) return { date: "", time: "" };
  return { date: value.slice(0, 10), time: value.slice(11, 16) };
}

/** Today's date (VN) and the max pickable year, for the wheel picker. */
export function scheduleYearRange(nowMs: number = Date.now()): {
  minYear: number;
  maxYear: number;
} {
  const now = vnNowIso(nowMs);
  const year = Number(now.slice(0, 4));
  const max = vnNowIso(nowMs + SCHEDULE_MAX_DAYS * 24 * 3_600_000);
  return { minYear: year, maxYear: Number(max.slice(0, 4)) };
}

export const SCHEDULED_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Đã hẹn giờ",
  PROCESSING: "Đang gửi",
  SENT: "Đã gửi",
  CANCELED: "Đã hủy",
  FAILED: "Thất bại",
};

export const SCHEDULED_STATUS_TONES: Record<string, "success" | "warning" | "primary" | "neutral"> = {
  SCHEDULED: "neutral",
  PROCESSING: "warning",
  SENT: "success",
  CANCELED: "neutral",
  FAILED: "primary",
};

export const SCHEDULE_FAILURE_LABELS: Record<string, string> = {
  SCHEDULE_EXPIRED: "Lịch gửi đã quá hạn nên không được gửi",
  AUDIENCE_CHANGED:
    "Số người nhận thay đổi nhiều, vui lòng kiểm tra và đặt lại lịch",
};

export function scheduleFailureLabel(reason: string | null | undefined): string | null {
  if (!reason) return null;
  return SCHEDULE_FAILURE_LABELS[reason] ?? "Gửi thất bại. Vui lòng tạo lại thông báo.";
}

export const SCHEDULE_RECIPIENT_WARNING =
  "Người nhận được xác định tại thời điểm gửi, nên có thể thay đổi so với bản xem trước (học viên mới, thay đổi lớp...).";
