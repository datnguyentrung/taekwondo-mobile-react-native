import { buildSessionDetailView } from "./sessionDetailView";
import type { SessionResponse } from "../api/class-session.dto";

jest.mock("@/theme", () => ({ Colors: { light: {} } }));

const base = {
  classSessionId: "id",
  course: { name: "Cơ bản - Ngoài sân", capacity: 50, currentStudentCount: 0, status: "ACTIVE" },
  scheduleLevel: "BASIC",
  sessionDate: "2026-12-01",
  status: "COMPLETED",
  attendanceClosed: true,
  attendanceReopenedUntil: null,
  startTime: "17:30:00",
  endTime: "19:00:00",
  note: null,
  primaryCoach: null,
  learningProgress: { scheduled: 10, active: 0, completed: 3, terminated: 0, cancelled: 0, postponed: 0, total: 13 },
} as unknown as SessionResponse;

test("maps the reference session", () => {
  const view = buildSessionDetailView(base);
  expect(view.dateLabel).toBe("Thứ ba, 01/12/2026");
  expect(view.timeLabel).toBe("17:30 – 19:00");
  expect(view.durationLabel).toBe("90 phút");
  expect(view.coachName).toBe("Chưa phân công");
  expect(view.noteLabel).toBe("Chưa có ghi chú");
  expect(view.attendanceLabel).toBe("Đã đóng điểm danh");
  expect(view.progress.percent).toBe(23);
  expect(view.course.isActive).toBe(true);
});

test("handles missing progress", () => {
  const view = buildSessionDetailView({ ...base, learningProgress: null });
  expect(view.progress.percent).toBe(0);
  expect(view.progress.total).toBe(0);
});
