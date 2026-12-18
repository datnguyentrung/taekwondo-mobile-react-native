import {
  branchTarget,
  classScheduleTarget,
  classSessionTarget,
  courseScheduleTarget,
  personTarget,
} from "./announcementContextTargets";

describe("announcementContextTargets", () => {
  it("sends BRANCH id as a string", () => {
    expect(branchTarget({ branchId: 12, name: "CS1" })).toMatchObject({
      type: "BRANCH",
      id: "12",
    });
  });

  it("uses the courseScheduleId for COURSE_SCHEDULE", () => {
    const target = courseScheduleTarget({
      courseScheduleId: "cs-1",
      courseName: "Võ cơ bản",
      weekday: "MONDAY",
      startTime: "18:00:00",
      endTime: "19:00:00",
      branchName: "CS1",
    });
    expect(target.type).toBe("COURSE_SCHEDULE");
    expect(target.id).toBe("cs-1");
    expect(target.subtitle).toContain("18:00-19:00");
    expect(target.displayName).toContain("Thứ 2");
  });

  it("uses the class schedule id for CLASS_SCHEDULE", () => {
    expect(classScheduleTarget({ classScheduleId: "k-1" }).id).toBe("k-1");
  });

  it("uses personId, not the student code", () => {
    const target = personTarget({ personId: "p-1", fullName: "A", studentCode: "HV001" });
    expect(target.id).toBe("p-1");
    expect(target.subtitle).toBe("HV001");
  });

  it("formats session metadata without Date math", () => {
    const target = classSessionTarget({
      classSessionId: "s-1",
      courseName: "Khóa A",
      sessionDate: "2026-12-18",
      startTime: "18:00:00",
      endTime: "19:30:00",
    });
    expect(target.subtitle).toBe("18/12/2026 · 18:00-19:30");
    expect(target.meta?.startTime).toBe("18:00");
  });
});
