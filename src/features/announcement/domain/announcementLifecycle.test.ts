import {
  getDetailActionState,
  isAfterVnNow,
  validateRevokeReason,
  vnNowIso,
} from "./announcementLifecycle";

const actions = {
  canRetry: true,
  retryableFailedCount: 2,
  canRevoke: true,
  canRemindUnread: true,
  nextRemindAvailableAt: null,
  remindCount: 1,
  remindMax: 3,
};

describe("announcementLifecycle", () => {
  it("computes Vietnam time independent of device TZ", () => {
    // 2026-12-18T02:00:00Z == 09:00 in Asia/Ho_Chi_Minh
    expect(vnNowIso(Date.UTC(2026, 11, 18, 2, 0, 0))).toBe("2026-12-18T09:00:00");
    expect(isAfterVnNow("2026-12-18T09:00:01", Date.UTC(2026, 11, 18, 2, 0, 0))).toBe(true);
    expect(isAfterVnNow("2026-12-18T08:59:59", Date.UTC(2026, 11, 18, 2, 0, 0))).toBe(false);
  });

  it("validates the revoke reason 5-500 after trimming", () => {
    expect(validateRevokeReason("  abcd ").ok).toBe(false);
    expect(validateRevokeReason(" abcde ")).toEqual({ ok: true, reason: "abcde" });
    expect(validateRevokeReason("x".repeat(501)).ok).toBe(false);
    expect(validateRevokeReason("x".repeat(500)).ok).toBe(true);
  });

  it("shows server-allowed actions for a live announcement", () => {
    const state = getDetailActionState({ actions, lifecycle: null });
    expect(state).toMatchObject({
      revoked: false,
      canRetry: true,
      canRevoke: true,
      canRemind: true,
      remindsLeft: 2,
    });
  });

  it("hides retry, remind and revoke once revoked", () => {
    const state = getDetailActionState({
      actions,
      lifecycle: { revoked: true, revokedAt: "2026-12-18T09:00:00", revokedByName: "A", revokeReason: "Nhầm lớp" },
    });
    expect(state).toMatchObject({ revoked: true, canRetry: false, canRevoke: false, canRemind: false });
  });

  it("reports cooldown only while nextRemindAvailableAt is in the future", () => {
    const now = Date.UTC(2026, 11, 18, 2, 0, 0);
    const cooling = getDetailActionState(
      { actions: { ...actions, nextRemindAvailableAt: "2026-12-19T09:00:00" }, lifecycle: null },
      false,
      now,
    );
    expect(cooling.coolingDownUntil).toBe("2026-12-19T09:00:00");
    const done = getDetailActionState(
      { actions: { ...actions, nextRemindAvailableAt: "2026-12-17T09:00:00" }, lifecycle: null },
      false,
      now,
    );
    expect(done.coolingDownUntil).toBeNull();
  });

  it("falls back to the capability retry flag without server actions", () => {
    expect(getDetailActionState({ actions: null, lifecycle: null }, true).canRetry).toBe(true);
    expect(getDetailActionState({ actions: null, lifecycle: null }, true).canRevoke).toBe(false);
  });
});
