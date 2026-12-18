import {
  buildSessionCreatePayload,
  computeDurationMinutes,
  suggestDateForWeekday,
  validateSessionCreateForm,
} from "./classSessionCreateValidation";

describe("classSessionCreateValidation", () => {
  it("computes duration and rejects endTime <= startTime", () => {
    expect(computeDurationMinutes("17:30", "19:00")).toBe(90);
    expect(computeDurationMinutes("19:00", "19:00")).toBeNull();
    expect(computeDurationMinutes("19:30", "18:00")).toBeNull();
  });

  it("suggests upcoming date matching ISO weekday", () => {
    // 2026-12-18 is Friday (ISO 5); Saturday (ISO 6) -> 2026-12-19
    expect(suggestDateForWeekday(6, "2026-12-18")).toBe("2026-12-19");
    expect(suggestDateForWeekday(5, "2026-12-18")).toBe("2026-12-18");
  });

  it("rejects mismatched weekday in preset mode and allows in custom mode", () => {
    const base = {
      courseId: "c1",
      mode: "preset" as const,
      courseScheduleId: "s1",
      scheduleWeekday: 6,
      sessionDate: "2026-12-18",
      startTime: "17:30",
      endTime: "19:00",
      note: "",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    };
    expect(validateSessionCreateForm(base).valid).toBe(false);
    expect(
      validateSessionCreateForm({ ...base, mode: "custom", courseScheduleId: null }).valid,
    ).toBe(true);
  });

  it("builds payload with SCHEDULED status and empty string note", () => {
    const payload = buildSessionCreatePayload({
      courseId: "c1",
      mode: "custom",
      courseScheduleId: "s1",
      sessionDate: "2026-12-19",
      startTime: "18:00:00",
      endTime: "19:30:00",
      note: "  ",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    });
    expect(payload).toEqual({
      courseId: "c1",
      courseScheduleId: null,
      sessionDate: "2026-12-19",
      status: "SCHEDULED",
      startTime: "18:00",
      endTime: "19:30",
      note: "",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    });
  });
});
