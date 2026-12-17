import { CourseLevelLabel } from "@/features/course/constants/course.constants";
import { CourseStatusLabel } from "@/features/course/constants/course.constants";

import type { SessionResponse } from "../api/class-session.dto";
import { SessionStatusLabel } from "../constants/class-session.constants";
import { parseDateString } from "./calendarDate";

const WEEKDAYS = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

export interface SessionDetailView {
  courseName: string;
  levelLabel: string;
  status: SessionResponse["status"];
  statusLabel: string;
  dateLabel: string;
  timeLabel: string;
  durationLabel: string;
  coachName: string;
  hasCoach: boolean;
  attendanceLabel: string;
  noteLabel: string;
  hasNote: boolean;
  progress: {
    percent: number;
    total: number;
    completed: number;
    scheduled: number;
    active: number;
    postponed: number;
    cancelled: number;
    terminated: number;
  };
  course: {
    enrolled: number;
    capacity: number;
    statusLabel: string;
    isActive: boolean;
  };
}

function hhmm(time: string): string {
  const [h, m] = time.split(":");
  return h && m ? `${h}:${m}` : time;
}

function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Pure mapping from the session API payload to what the student-facing detail
 * screen renders. Hides ids/timestamps and resolves every empty-value fallback.
 */
export function buildSessionDetailView(session: SessionResponse): SessionDetailView {
  const date = parseDateString(session.sessionDate);
  const [year, month, day] = session.sessionDate.split("-");
  const duration = minutesOf(session.endTime) - minutesOf(session.startTime);
  const progress = session.learningProgress;
  const total = progress?.total ?? 0;
  const completed = progress?.completed ?? 0;
  const coachName = session.primaryCoach?.fullName?.trim();
  const note = session.note?.trim();
  const { course } = session;

  return {
    courseName: course.name,
    levelLabel: CourseLevelLabel[session.scheduleLevel] ?? session.scheduleLevel,
    status: session.status,
    statusLabel: SessionStatusLabel[session.status] ?? session.status,
    dateLabel: `${WEEKDAYS[date.getDay()]}, ${day}/${month}/${year}`,
    timeLabel: `${hhmm(session.startTime)} – ${hhmm(session.endTime)}`,
    durationLabel: duration > 0 ? `${duration} phút` : "",
    coachName: coachName || "Chưa phân công",
    hasCoach: Boolean(coachName),
    attendanceLabel: session.attendanceClosed ? "Đã đóng điểm danh" : "Đang mở điểm danh",
    noteLabel: note || "Chưa có ghi chú",
    hasNote: Boolean(note),
    progress: {
      percent: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,
      total,
      completed,
      scheduled: progress?.scheduled ?? 0,
      active: progress?.active ?? 0,
      postponed: progress?.postponed ?? 0,
      cancelled: progress?.cancelled ?? 0,
      terminated: progress?.terminated ?? 0,
    },
    course: {
      enrolled: course.currentStudentCount,
      capacity: course.capacity,
      statusLabel: CourseStatusLabel[course.status] ?? course.status,
      isActive: course.status === "ACTIVE" || course.status === "OPEN",
    },
  };
}
