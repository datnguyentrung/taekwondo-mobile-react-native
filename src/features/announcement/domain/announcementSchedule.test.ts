import { scheduleYearRange, splitScheduledAt, validateSchedule , scheduleFailureLabel } from "./announcementSchedule";

import { getAnnouncementErrorMessage } from "@/shared/domain/announcement-error-messages";

// 2026-12-18 09:00 in Asia/Ho_Chi_Minh
const NOW = Date.UTC(2026, 11, 18, 2, 0, 0);

describe("validateSchedule", () => {
  it("accepts a time inside the window and returns an offset-free local string", () => {
    expect(validateSchedule("2026-12-18", "09:05", NOW)).toEqual({
      ok: true,
      scheduledAt: "2026-12-18T09:05:00",
    });
  });
  it("rejects missing, past and too-soon values", () => {
    expect(validateSchedule("", "09:05", NOW).ok).toBe(false);
    expect(validateSchedule("2026-12-18", "08:00", NOW).ok).toBe(false);
    expect(validateSchedule("2026-12-18", "09:00", NOW).ok).toBe(false);
  });
  it("rejects more than 30 days ahead", () => {
    expect(validateSchedule("2027-01-17", "09:00", NOW).ok).toBe(true);
    expect(validateSchedule("2027-01-18", "09:01", NOW).ok).toBe(false);
  });
  it("uses VN date even when UTC is still the previous day", () => {
    // 2026-12-17T20:00Z is already 2026-12-18 03:00 in VN
    const lateUtc = Date.UTC(2026, 11, 17, 20, 0, 0);
    expect(validateSchedule("2026-12-18", "03:30", lateUtc).ok).toBe(true);
    expect(validateSchedule("2026-12-17", "23:00", lateUtc).ok).toBe(false);
  });
  it("splits and ranges", () => {
    expect(splitScheduledAt("2026-12-18T09:05:00")).toEqual({ date: "2026-12-18", time: "09:05" });
    expect(scheduleYearRange(NOW)).toEqual({ minYear: 2026, maxYear: 2027 });
  });
});

describe("schedule failure labels / rate limit copy", () => {
  it("maps new failure reasons to Vietnamese", () => {
    expect(scheduleFailureLabel("SCHEDULE_EXPIRED")).toBe("Lịch gửi đã quá hạn nên không được gửi");
    expect(scheduleFailureLabel("AUDIENCE_CHANGED")).toContain("đặt lại lịch");
    expect(scheduleFailureLabel("SOMETHING_ELSE")).toBeTruthy();
    expect(scheduleFailureLabel(null)).toBeNull();
  });
  it("has rate limit copy", () => {
    expect(getAnnouncementErrorMessage("ANNOUNCEMENT_RATE_LIMIT_EXCEEDED")).toBeTruthy();
  });
  it("sends offset-free local format", () => {
    const r = validateSchedule("2026-12-19", "10:00", Date.UTC(2026, 11, 18, 2));
    expect(r.ok && r.scheduledAt).toBe("2026-12-19T10:00:00");
  });
});
