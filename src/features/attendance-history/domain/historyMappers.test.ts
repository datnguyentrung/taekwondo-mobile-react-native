import type { CoachTimesheetResponse } from "@/features/coach-timesheet/api/coach-timesheet.dto";
import type { StudentAttendanceResponse } from "@/features/session-attendance/api/session-attendance.dto";

import {
  mapCoachTimesheetToHistoryRecord,
  mapStudentAttendanceToHistoryRecord,
} from "./historyMappers";

describe("historyMappers", () => {
  it("maps student attendance API shape to a student history card model", () => {
    const attendance: StudentAttendanceResponse = {
      sessionAttendanceId: "attendance-1",
      studentAttendanceId: "attendance-1",
      classSessionId: "session-1",
      studentEnrollmentId: "enrollment-1",
      courseStaffAssignmentId: null,
      checkInTime: "2026-08-09T01:00:00.000Z",
      attendanceStatus: "PRESENT",
      evaluationStatus: "GOOD",
      note: "Đi học đúng giờ",
      allowedActions: { update: false, delete: false },
      createdAt: "2026-08-09T01:00:00.000Z",
      updatedAt: "2026-08-09T01:00:00.000Z",
    };

    expect(
      mapStudentAttendanceToHistoryRecord(attendance, {
        branchLabel: "Cơ sở 2",
        shiftLabel: "Ca 1",
      }),
    ).toMatchObject({
      id: "attendance-1",
      mode: "student",
      dateLabel: "09-08-2026",
      branchLabel: "Cơ sở 2",
      shiftLabel: "Ca 1",
      statusLabel: "Có mặt",
      badgeLabel: "Tốt",
      tone: "success",
    });
  });

  it("handles classSession.course without courseSchedules and reads branch from studentEnrollment.courseSchedules", () => {
    const attendance = {
      sessionAttendanceId: "ed531890-6707-466f-862f-350c49e2445b",
      classSession: {
        classSessionId: "4cb0c1f5-8603-4a85-b0ba-5226b238a998",
        course: {
          courseId: "ffd90d41-554f-43c8-8c98-a3ee897998db",
          name: "Cơ bản - Ngoài sân",
          level: "BASIC",
          capacity: 50,
          currentStudentCount: 0,
          status: "ACTIVE",
        },
        scheduleLevel: "BASIC",
        sessionDate: "2026-12-22",
        status: "COMPLETED",
        attendanceClosed: true,
        startTime: "17:30:00",
        endTime: "19:00:00",
        primaryCoach: null,
      },
      studentEnrollment: {
        studentEnrollmentId: "41d8fc4a-3168-46ae-8297-de20af9306e4",
        studentPerson: {
          personId: "b8a6b4a5-8883-431b-b904-a72934602758",
          fullName: "Trần Phúc Anh",
        },
        courseSchedules: [
          {
            courseScheduleId: "77449a90-9b9b-44f8-9e2c-9365ca5e13c0",
            branch: {
              branchId: 1,
              name: "Cơ sở 1",
            },
            weekday: "WEDNESDAY",
          },
        ],
      },
      checkInTime: null,
      attendanceStatus: "ABSENT",
      evaluationStatus: null,
      note: null,
      createdAt: "2026-12-22T23:09:41.040263",
    } as unknown as StudentAttendanceResponse;

    expect(
      mapStudentAttendanceToHistoryRecord(attendance, {
        branchLabel: "Cơ sở 2",
        shiftLabel: "Ca 1",
      }),
    ).toMatchObject({
      id: "ed531890-6707-466f-862f-350c49e2445b",
      mode: "student",
      name: "Trần Phúc Anh",
      branchLabel: "Cơ sở 1",
      branchId: 1,
      weekday: "WEDNESDAY",
      scheduleLevel: "BASIC",
      statusLabel: "Vắng mặt",
    });
  });

  it("maps coach timesheet API shape to a coach history card model", () => {
    const timesheet: CoachTimesheetResponse = {
      coachTimesheetId: "timesheet-1",
      courseStaffAssignmentId: "assignment-1",
      classSessionId: "session-1",
      checkInTime: "2026-08-09T01:00:00.000Z",
      checkOutTime: "2026-08-09T02:30:00.000Z",
      note: "Đã hoàn thành ca dạy",
      allowedActions: { update: false, delete: false },
      createdAt: "2026-08-09T01:00:00.000Z",
      updatedAt: "2026-08-09T02:30:00.000Z",
    };

    expect(
      mapCoachTimesheetToHistoryRecord(timesheet, {
        branchLabel: "Cơ sở 2",
        shiftLabel: "Ca 1",
      }),
    ).toMatchObject({
      id: "timesheet-1",
      mode: "coach",
      dateLabel: "09-08-2026",
      statusLabel: "Đã chấm công",
      badgeLabel: "1 giờ 30 phút",
      tone: "success",
    });
  });
});
