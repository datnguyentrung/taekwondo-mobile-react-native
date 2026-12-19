import type { BranchCourseScheduleItem } from "@/features/branch";
import {
  buildSessionCreatePayload,
  computeDurationMinutes,
  findOverlappingBranchSchedule,
  validateSessionCreateForm,
} from "./classSessionCreateValidation";

const branchSchedules: BranchCourseScheduleItem[] = [
  {
    courseScheduleId: "sched-fri-1",
    weekday: "FRIDAY",
    startTime: "18:00:00",
    endTime: "19:30:00",
    startDate: "2026-12-01",
    endDate: null,
    status: "ACTIVE",
    sessionType: "REQUIRED",
  },
  {
    courseScheduleId: "sched-fri-inactive",
    weekday: "FRIDAY",
    startTime: "15:00:00",
    endTime: "16:30:00",
    startDate: "2026-12-01",
    endDate: null,
    status: "INACTIVE",
    sessionType: "STANDARD",
  },
  {
    courseScheduleId: "sched-fri-ended",
    weekday: "FRIDAY",
    startTime: "13:00:00",
    endTime: "14:30:00",
    startDate: "2026-11-01",
    endDate: "2026-12-10",
    status: "ACTIVE",
    sessionType: "STANDARD",
  },
];

describe("classSessionCreateValidation", () => {
  it("computes duration and rejects endTime <= startTime", () => {
    expect(computeDurationMinutes("17:30", "19:00")).toBe(90);
    expect(computeDurationMinutes("19:00", "19:00")).toBeNull();
    expect(computeDurationMinutes("19:30", "18:00")).toBeNull();
  });

  it("requires a selected branch", () => {
    const result = validateSessionCreateForm({
      courseId: "c1",
      branchId: null,
      branchSchedules,
      sessionDate: "2026-12-18",
      startTime: "16:00",
      endTime: "17:30",
      note: "",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.branch).toBe("Vui lòng chọn cơ sở.");
  });

  it("detects overlap with active branch schedule on matching weekday and effective date range", () => {
    // 2026-12-18 is Friday
    const overlap = validateSessionCreateForm({
      courseId: "c1",
      branchId: 2,
      branchSchedules,
      sessionDate: "2026-12-18",
      startTime: "17:30",
      endTime: "18:30",
      note: "",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    });
    expect(overlap.valid).toBe(false);
    expect(overlap.errors.time).toContain("18:00 – 19:30");

    // Boundary touching: 19:30 - 21:00 does not overlap 18:00 - 19:30
    const adjacent = validateSessionCreateForm({
      courseId: "c1",
      branchId: 2,
      branchSchedules,
      sessionDate: "2026-12-18",
      startTime: "19:30",
      endTime: "21:00",
      note: "",
      coachPersonIds: ["p1"],
      studentEnrollmentIds: ["e1"],
    });
    expect(adjacent.valid).toBe(true);
  });

  it("ignores inactive schedules, expired schedules, and other weekdays", () => {
    // 2026-12-18 is Friday: INACTIVE (15:00-16:30) and ended (13:00-14:30) should not conflict
    expect(
      findOverlappingBranchSchedule({
        sessionDate: "2026-12-18",
        startTime: "15:00",
        endTime: "16:30",
        branchSchedules,
      }),
    ).toBeNull();
    expect(
      findOverlappingBranchSchedule({
        sessionDate: "2026-12-18",
        startTime: "13:00",
        endTime: "14:30",
        branchSchedules,
      }),
    ).toBeNull();
    // 2026-12-19 is Saturday
    expect(
      findOverlappingBranchSchedule({
        sessionDate: "2026-12-19",
        startTime: "18:00",
        endTime: "19:30",
        branchSchedules,
      }),
    ).toBeNull();
  });

  it("builds ad-hoc payload with courseScheduleId null and branchId set", () => {
    const payload = buildSessionCreatePayload({
      courseId: "c1",
      branchId: 2,
      branchSchedules,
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
      branchId: 2,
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
