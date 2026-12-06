/**
 * Checks whether a leave request is past the BR04 deadline
 * (must be submitted strictly before 00:00 on `sessionDate`).
 */
export function isLeaveRequestExpired(sessionDate: string, now: Date = new Date()): boolean {
  const parts = sessionDate.slice(0, 10).split("-");
  if (parts.length !== 3) return true;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return true;
  }
  const deadline = new Date(year, month - 1, day, 0, 0, 0, 0);
  return now.getTime() >= deadline.getTime();
}

/**
 * Formats the exact deadline error toast message for expired sessions.
 */
export function formatLeaveDeadlineMessage(sessionDate: string): string {
  const parts = sessionDate.slice(0, 10).split("-");
  const formatted =
    parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : sessionDate;
  return `Đã hết hạn xin nghỉ phép\nĐơn cần gửi trước 00:00 ngày ${formatted}`;
}
