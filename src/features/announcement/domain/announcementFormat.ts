import type {
  AnnouncementAudienceType,
  AnnouncementPublishStatus,
  AnnouncementPushStatus,
  AnnouncementTargetView,
} from "../api/announcement.dto";
import { TARGET_TYPE_LABELS } from "./announcementTargets";

/**
 * Formats a backend `LocalDateTime` ("2026-12-18T09:30:00") as VN local time
 * by string slicing. Never goes through `Date` so device timezone is irrelevant.
 */
export function formatServerDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[4]}:${match[5]} ${match[3]}/${match[2]}/${match[1]}`;
}

export function formatServerDate(value: string | null | undefined): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export const PUBLISH_STATUS_LABELS: Readonly<
  Record<AnnouncementPublishStatus, string>
> = {
  QUEUED: "Đang xếp hàng",
  PROCESSING: "Đang gửi push",
  COMPLETED: "Hoàn tất",
  PARTIALLY_FAILED: "Push lỗi một phần",
  FAILED: "Push thất bại",
};

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export const PUBLISH_STATUS_TONES: Readonly<
  Record<AnnouncementPublishStatus, StatusTone>
> = {
  QUEUED: "info",
  PROCESSING: "info",
  COMPLETED: "success",
  PARTIALLY_FAILED: "warning",
  FAILED: "danger",
};

/** Polling continues only while the push pipeline is still working. */
export function isPublishInProgress(
  status: AnnouncementPublishStatus | null | undefined,
): boolean {
  return status === "QUEUED" || status === "PROCESSING";
}

/** `ACCEPTED` only means FCM took the message; never "đã nhận". */
export const PUSH_STATUS_LABELS: Readonly<Record<AnnouncementPushStatus, string>> =
  {
    PENDING: "Chờ gửi",
    PROCESSING: "Đang gửi",
    ACCEPTED: "FCM tiếp nhận",
    FAILED: "Thất bại",
    SKIPPED: "Không push",
    COALESCED: "Gộp theo tài khoản",
  };

export const PUSH_ERROR_LABELS: Readonly<Record<string, string>> = {
  INVALID_TOKEN: "Thiết bị không còn hợp lệ",
  INVALID_PAYLOAD: "Nội dung push không hợp lệ",
  CONFIG_ERROR: "Lỗi cấu hình gửi push",
  TRANSIENT_EXHAUSTED: "Lỗi tạm thời, đã hết lượt thử",
  ATTEMPTS_EXHAUSTED: "Đã hết lượt thử",
  PUSH_DISABLED: "Người nhận tắt push",
  NO_DEVICE: "Chưa có thiết bị nhận push",
};

export function pushErrorLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  return PUSH_ERROR_LABELS[code] ?? "Lỗi gửi push";
}

export const AUDIENCE_TYPE_LABELS: Readonly<
  Record<AnnouncementAudienceType, string>
> = {
  STUDENT: "Học viên",
  GUARDIAN: "Phụ huynh",
  STAFF: "Nhân sự",
  DIRECT: "Gửi trực tiếp",
};

export function formatAudiences(
  audiences: readonly AnnouncementAudienceType[] | null | undefined,
): string {
  if (!audiences || audiences.length === 0) return "—";
  return audiences.map((item) => AUDIENCE_TYPE_LABELS[item] ?? item).join(", ");
}

export function formatTargetViews(
  targets: readonly AnnouncementTargetView[] | null | undefined,
): string {
  if (!targets || targets.length === 0) return "—";
  return targets
    .map((target) => target.displayName || TARGET_TYPE_LABELS[target.type])
    .join(", ");
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "0%";
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}
