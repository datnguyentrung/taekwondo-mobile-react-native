import { buildSupplementSubmission } from "./supplementAttendanceAdapter";

describe("buildSupplementSubmission", () => {
  it("routes student participants to session-attendance endpoint", () => {
    const result = buildSupplementSubmission({
      classSessionId: "session-1",
      target: {
        kind: "student",
        personId: "person-1",
        fullName: "Nguyễn Văn A",
      },
      attendanceStatus: "PRESENT",
      evaluationStatus: "GOOD",
      trialStatus: "BOOKED",
      note: "  Đi đúng giờ  ",
      nowIso: "2026-12-07T10:00:00.000Z",
    });

    expect(result).toEqual({
      endpoint: "session-attendance",
      payload: {
        classSessionId: "session-1",
        personId: "person-1",
        attendanceStatus: "PRESENT",
        evaluationStatus: "GOOD",
        checkInTime: "2026-12-07T10:00:00.000Z",
        note: "Đi đúng giờ",
      },
    });
  });

  it("routes lead participants to trial-registration endpoint with checkedInAt only when ATTENDED", () => {
    const booked = buildSupplementSubmission({
      classSessionId: "session-2",
      target: {
        kind: "lead",
        leadId: "lead-1",
        fullName: "Nguyễn Văn B",
      },
      attendanceStatus: "PRESENT",
      evaluationStatus: "PENDING",
      trialStatus: "BOOKED",
      coachPersonId: "coach-1",
      note: "Hẹn tập thử tối thứ 2",
      nowIso: "2026-12-07T10:00:00.000Z",
    });

    expect(booked).toEqual({
      endpoint: "trial-registration",
      payload: {
        leadId: "lead-1",
        classSessionId: "session-2",
        coachPersonId: "coach-1",
        status: "BOOKED",
        checkedInAt: null,
        coachFeedback: null,
        outcomeNote: "Hẹn tập thử tối thứ 2",
      },
    });

    const attended = buildSupplementSubmission({
      classSessionId: "session-2",
      target: {
        kind: "lead",
        leadId: "lead-1",
        fullName: "Nguyễn Văn B",
      },
      attendanceStatus: "PRESENT",
      evaluationStatus: "PENDING",
      trialStatus: "ATTENDED",
      nowIso: "2026-12-07T10:00:00.000Z",
    });

    expect(attended).toEqual({
      endpoint: "trial-registration",
      payload: {
        leadId: "lead-1",
        classSessionId: "session-2",
        coachPersonId: null,
        status: "ATTENDED",
        checkedInAt: "2026-12-07T10:00:00.000Z",
        coachFeedback: null,
        outcomeNote: null,
      },
    });
  });
});
