import { isAxiosError } from "axios";

import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/infrastructure/http/httpError";

/** What the UI should do next after an announcement call failed. */
export type AnnouncementErrorAction =
  /** 403 / access codes: capability data is stale, refetch and re-check. */
  | "REFETCH_CAPABILITIES"
  /** Recipient set or preview token is no longer valid: run preview again. */
  | "REPREVIEW"
  /** 429: wait `retryAfterSeconds` before trying again. */
  | "WAIT"
  /** Same clientRequestId used for different content: use a fresh id. */
  | "REGENERATE_REQUEST_ID"
  /** No/ambiguous response: the send may have succeeded; ask the server. */
  | "UNKNOWN_OUTCOME"
  /** Server state differs from what the screen shows: refetch the detail/list. */
  | "REFETCH_DETAIL"
  /** Announcement was revoked: show the revoked state, no content. */
  | "REVOKED"
  | "NONE";

export type ClassifiedAnnouncementError = {
  code: string | null;
  status: number | null;
  message: string;
  action: AnnouncementErrorAction;
  retryAfterSeconds?: number;
};

const REPREVIEW_CODES = new Set([
  "ANNOUNCEMENT_PREVIEW_CHANGED",
  "ANNOUNCEMENT_PREVIEW_EXPIRED",
  "ANNOUNCEMENT_PREVIEW_INVALID",
  "ANNOUNCEMENT_PREVIEW_REQUIRED",
]);

const CAPABILITY_CODES = new Set([
  "ANNOUNCEMENT_ACCESS_DENIED",
  "ANNOUNCEMENT_URGENT_ACCESS_DENIED",
]);

const REFETCH_DETAIL_CODES = new Set([
  "ANNOUNCEMENT_REMIND_COOLDOWN",
  "ANNOUNCEMENT_REMIND_LIMIT_REACHED",
  "ANNOUNCEMENT_REMIND_NOTHING_TO_SEND",
  "ANNOUNCEMENT_SCHEDULE_NOT_EDITABLE",
]);

const DEFAULT_WAIT_SECONDS = 30;

function parseRetryAfter(error: unknown): number | undefined {
  if (!isAxiosError(error)) return undefined;
  const raw = error.response?.headers?.["retry-after"];
  const seconds = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

export function classifyAnnouncementError(
  error: unknown,
  fallback = "Không thể xử lý thông báo. Vui lòng thử lại.",
): ClassifiedAnnouncementError {
  const code = getApiErrorCode(error);
  const status = isAxiosError(error) ? (error.response?.status ?? null) : null;
  const message = getApiErrorMessage(error, fallback);
  const base = { code, status, message };

  if (isAxiosError(error) && !error.response) {
    return { ...base, action: "UNKNOWN_OUTCOME" };
  }
  if (code && REPREVIEW_CODES.has(code)) {
    return { ...base, action: "REPREVIEW" };
  }
  if (code === "ANNOUNCEMENT_REVOKED" || (status === 410 && !code)) {
    return { ...base, action: "REVOKED" };
  }
  // Cooldown is a 429 too, but the wait comes from detail.nextRemindAvailableAt.
  if (code && REFETCH_DETAIL_CODES.has(code)) {
    return { ...base, action: "REFETCH_DETAIL" };
  }
  if (code === "ANNOUNCEMENT_IDEMPOTENCY_CONFLICT") {
    return { ...base, action: "REGENERATE_REQUEST_ID" };
  }
  if (status === 429 || code === "ANNOUNCEMENT_RATE_LIMIT_EXCEEDED") {
    return {
      ...base,
      action: "WAIT",
      retryAfterSeconds: parseRetryAfter(error) ?? DEFAULT_WAIT_SECONDS,
    };
  }
  if (status === 403 || (code && CAPABILITY_CODES.has(code))) {
    return { ...base, action: "REFETCH_CAPABILITIES" };
  }
  if (status !== null && status >= 500) {
    return { ...base, action: "UNKNOWN_OUTCOME" };
  }
  return { ...base, action: "NONE" };
}
