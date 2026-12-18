import type {
  AnnouncementDetail,
  AnnouncementDetailActions,
} from "../api/announcement.dto";

export const REVOKE_REASON_MIN = 5;
export const REVOKE_REASON_MAX = 500;

/**
 * Current time in Asia/Ho_Chi_Minh as "yyyy-MM-ddTHH:mm:ss". Vietnam has no
 * DST (fixed UTC+7), so this is independent of the device time zone.
 */
export function vnNowIso(nowMs: number = Date.now()): string {
  return new Date(nowMs + 7 * 60 * 60 * 1000).toISOString().slice(0, 19);
}

/** Lexicographic compare is valid for same-format local ISO strings. */
export function isAfterVnNow(value: string | null | undefined, nowMs?: number): boolean {
  if (!value) return false;
  return value.slice(0, 19) > vnNowIso(nowMs);
}

export type RevokeReasonValidation =
  | { ok: true; reason: string }
  | { ok: false; message: string };

export function validateRevokeReason(input: string): RevokeReasonValidation {
  const reason = input.trim();
  if (reason.length < REVOKE_REASON_MIN) {
    return {
      ok: false,
      message: `Lý do cần ít nhất ${REVOKE_REASON_MIN} ký tự.`,
    };
  }
  if (reason.length > REVOKE_REASON_MAX) {
    return {
      ok: false,
      message: `Lý do tối đa ${REVOKE_REASON_MAX} ký tự.`,
    };
  }
  return { ok: true, reason };
}

export type DetailActionState = {
  revoked: boolean;
  canRetry: boolean;
  canRevoke: boolean;
  canRemind: boolean;
  /** Reminder is allowed by the server but still cooling down. */
  coolingDownUntil: string | null;
  remindsLeft: number | null;
};

/**
 * Single place deciding which detail actions are visible. A revoked
 * announcement shows none of retry/remind/revoke, whatever `actions` says.
 */
export function getDetailActionState(
  detail: Pick<AnnouncementDetail, "actions" | "lifecycle"> | null | undefined,
  fallbackCanRetry = false,
  nowMs?: number,
): DetailActionState {
  const revoked = Boolean(detail?.lifecycle?.revoked);
  const actions: AnnouncementDetailActions | null | undefined = detail?.actions;
  if (revoked) {
    return {
      revoked: true,
      canRetry: false,
      canRevoke: false,
      canRemind: false,
      coolingDownUntil: null,
      remindsLeft: null,
    };
  }
  const coolingDownUntil =
    actions && isAfterVnNow(actions.nextRemindAvailableAt, nowMs)
      ? actions.nextRemindAvailableAt
      : null;
  const remindsLeft = actions
    ? Math.max(0, actions.remindMax - actions.remindCount)
    : null;
  return {
    revoked: false,
    canRetry: actions
      ? actions.canRetry && actions.retryableFailedCount > 0
      : fallbackCanRetry,
    canRevoke: Boolean(actions?.canRevoke),
    canRemind: Boolean(actions?.canRemindUnread),
    coolingDownUntil,
    remindsLeft,
  };
}
