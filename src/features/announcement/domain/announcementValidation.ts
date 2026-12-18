import type {
  AnnouncementLimits,
  AnnouncementPreviewResponse,
  AnnouncementRequestableAudience,
} from "../api/announcement.dto";
import type {
  AnnouncementDraftErrors,
  AnnouncementSelectedTarget,
} from "./announcement.types";
import { listPlaceholders, placeholderLabel } from "./announcementTemplates";
import { hasTenantTarget, targetKey } from "./announcementTargets";

/** Sends reaching at least this many unique accounts need an explicit confirmation. */
export const LARGE_SEND_ACCOUNT_THRESHOLD = 100;

export type ContentFields = {
  title: string;
  body: string;
};

export type ValidatableDraft = ContentFields & {
  targets: readonly AnnouncementSelectedTarget[];
  audiences: readonly AnnouncementRequestableAudience[];
  urgent: boolean;
};

export function validateContent(
  content: ContentFields,
  limits: Pick<AnnouncementLimits, "maxTitleLength" | "maxBodyLength">,
): Pick<AnnouncementDraftErrors, "title" | "body"> {
  const errors: Pick<AnnouncementDraftErrors, "title" | "body"> = {};
  const title = content.title.trim();
  const body = content.body.trim();
  if (!title) errors.title = "Vui lòng nhập tiêu đề.";
  else if (title.length > limits.maxTitleLength) {
    errors.title = `Tiêu đề tối đa ${limits.maxTitleLength} ký tự.`;
  }
  if (!body) errors.body = "Vui lòng nhập nội dung.";
  else if (body.length > limits.maxBodyLength) {
    errors.body = `Nội dung tối đa ${limits.maxBodyLength} ký tự.`;
  }
  return errors;
}

export function validateDraft(
  draft: ValidatableDraft,
  options: {
    limits: AnnouncementLimits;
    canSendUrgent: boolean;
    audiencesRequired: boolean;
  },
): AnnouncementDraftErrors {
  const errors: AnnouncementDraftErrors = validateContent(draft, options.limits);

  if (draft.targets.length === 0) {
    errors.targets = "Vui lòng chọn phạm vi gửi.";
  } else if (draft.targets.length > options.limits.maxTargets) {
    errors.targets = `Chỉ chọn tối đa ${options.limits.maxTargets} phạm vi.`;
  }
  if (options.audiencesRequired && draft.audiences.length === 0) {
    errors.audiences = "Vui lòng chọn ít nhất một nhóm người nhận.";
  }
  if (draft.urgent && !options.canSendUrgent) {
    errors.urgent = "Bạn không có quyền gửi thông báo khẩn.";
  }
  const placeholders = listPlaceholders(`${draft.title}\n${draft.body}`);
  if (placeholders.length > 0) {
    errors.placeholders = `Còn ${placeholders.length} trường chưa điền: ${placeholders
      .map(placeholderLabel)
      .join(", ")}.`;
  }
  return errors;
}

export function hasErrors(errors: AnnouncementDraftErrors): boolean {
  return Object.values(errors).some(Boolean);
}

/**
 * Stable identity of what the server would receive. Any change (including
 * target / audience order-insensitive differences) must invalidate preview and
 * the idempotency key. The preview token is intentionally excluded.
 */
export function buildRequestFingerprint(draft: ValidatableDraft): string {
  return JSON.stringify({
    t: draft.title.trim(),
    b: draft.body.trim(),
    u: draft.urgent,
    g: draft.targets.map(targetKey).sort(),
    a: [...draft.audiences].sort(),
  });
}

const DEFAULT_PREVIEW_TTL_MS = 10 * 60 * 1000;

/**
 * Preview lifetime is measured on the device clock from the moment the
 * response arrived. The server sends zone-less VN LocalDateTimes, so only the
 * difference between `previewExpiresAt` and `resolvedAt` (same zone) is used.
 */
export function isPreviewExpired(
  preview: Pick<AnnouncementPreviewResponse, "previewExpiresAt" | "resolvedAt">,
  receivedAtMs: number,
  nowMs: number,
): boolean {
  let ttlMs = DEFAULT_PREVIEW_TTL_MS;
  if (preview.previewExpiresAt && preview.resolvedAt) {
    const diff = Date.parse(preview.previewExpiresAt) - Date.parse(preview.resolvedAt);
    if (Number.isFinite(diff) && diff > 0) ttlMs = diff;
  }
  return nowMs - receivedAtMs > ttlMs;
}

export type ConfirmationReason = "TENANT_WIDE" | "LARGE" | "URGENT";

export function getConfirmationReasons(input: {
  targets: readonly Pick<AnnouncementSelectedTarget, "type">[];
  urgent: boolean;
  preview: Pick<AnnouncementPreviewResponse, "uniqueAccountCount"> | null;
}): ConfirmationReason[] {
  const reasons: ConfirmationReason[] = [];
  if (hasTenantTarget(input.targets as AnnouncementSelectedTarget[])) {
    reasons.push("TENANT_WIDE");
  }
  if (
    input.preview &&
    input.preview.uniqueAccountCount >= LARGE_SEND_ACCOUNT_THRESHOLD
  ) {
    reasons.push("LARGE");
  }
  if (input.urgent) reasons.push("URGENT");
  return reasons;
}

export function confirmationText(reasons: readonly ConfirmationReason[]): string {
  if (reasons.includes("TENANT_WIDE")) {
    return "Tôi xác nhận gửi thông báo tới toàn bộ trung tâm.";
  }
  if (reasons.includes("URGENT")) {
    return "Tôi xác nhận đây là thông báo khẩn và muốn gửi ngay.";
  }
  return "Tôi xác nhận gửi thông báo tới số lượng lớn người nhận.";
}
