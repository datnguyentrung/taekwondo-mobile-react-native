import { formatLeaveDeadlineMessage, isLeaveRequestExpired } from "./leaveDeadline";

describe("leaveDeadline", () => {
  it("allows requests strictly before 00:00 on the session date", () => {
    const beforeMidnight = new Date(2026, 11, 8, 23, 59, 59, 999);
    expect(isLeaveRequestExpired("2026-12-09", beforeMidnight)).toBe(false);
  });

  it("marks requests as expired at 00:00 on the session date and after", () => {
    const atMidnight = new Date(2026, 11, 9, 0, 0, 0, 0);
    const later = new Date(2026, 11, 9, 14, 30, 0, 0);
    expect(isLeaveRequestExpired("2026-12-09", atMidnight)).toBe(true);
    expect(isLeaveRequestExpired("2026-12-09", later)).toBe(true);
  });

  it("formats the exact Vietnamese deadline message", () => {
    expect(formatLeaveDeadlineMessage("2026-12-09")).toBe(
      "Đã hết hạn xin nghỉ phép\nĐơn cần gửi trước 00:00 ngày 09/12/2026",
    );
  });
});
