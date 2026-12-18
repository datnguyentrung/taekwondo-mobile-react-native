import type { AnnouncementSelectedTarget } from "./announcement.types";
import {
  defaultSessionDateRange,
  optionToSelectedTarget,
  resolveSelectableTargetTypes,
  targetKey,
  targetTypeNeedsKeyword,
  toTargetRef,
  toggleTarget,
} from "./announcementTargets";

const tenant: AnnouncementSelectedTarget = {
  type: "TENANT",
  id: null,
  displayName: "Toàn trung tâm",
};
const course = (id: string): AnnouncementSelectedTarget => ({
  type: "COURSE",
  id,
  displayName: `Khóa ${id}`,
});
const branch = (id: string): AnnouncementSelectedTarget => ({
  type: "BRANCH",
  id,
  displayName: `Cơ sở ${id}`,
});

describe("toggleTarget", () => {
  it("makes TENANT exclusive: selecting it replaces everything", () => {
    const result = toggleTarget([course("a"), course("b")], tenant, 10);
    expect(result.targets).toEqual([tenant]);
  });

  it("drops TENANT when anything else is selected", () => {
    const result = toggleTarget([tenant], course("a"), 10);
    expect(result.targets).toEqual([course("a")]);
  });

  it("supports multi-select within the same type", () => {
    const first = toggleTarget([], course("a"), 10).targets;
    const second = toggleTarget(first, course("b"), 10).targets;
    expect(second.map(targetKey)).toEqual(["COURSE:a", "COURSE:b"]);
  });

  it("starts a fresh selection when the type changes", () => {
    const result = toggleTarget([course("a"), course("b")], branch("1"), 10);
    expect(result.targets).toEqual([branch("1")]);
  });

  it("toggles an already selected target off", () => {
    const result = toggleTarget([course("a"), course("b")], course("a"), 10);
    expect(result.targets).toEqual([course("b")]);
  });

  it("rejects additions beyond maxTargets and keeps the selection", () => {
    const current = [course("a"), course("b")];
    const result = toggleTarget(current, course("c"), 2);
    expect(result.rejected).toBe("LIMIT_EXCEEDED");
    expect(result.targets).toEqual(current);
  });
});

describe("target helpers", () => {
  it("omits id for TENANT refs", () => {
    expect(toTargetRef(tenant)).toEqual({ type: "TENANT" });
    expect(toTargetRef(course("a"))).toEqual({ type: "COURSE", id: "a" });
  });

  it("requires a keyword for PERSON and USER only", () => {
    expect(targetTypeNeedsKeyword("PERSON")).toBe(true);
    expect(targetTypeNeedsKeyword("USER")).toBe(true);
    expect(targetTypeNeedsKeyword("COURSE")).toBe(false);
  });

  it("limits chips to capability types in display order, narrowed by context", () => {
    expect(
      resolveSelectableTargetTypes(["COURSE", "TENANT", "BRANCH"]),
    ).toEqual(["TENANT", "BRANCH", "COURSE"]);
    expect(
      resolveSelectableTargetTypes(["COURSE", "TENANT", "BRANCH"], ["COURSE"]),
    ).toEqual(["COURSE"]);
  });

  it("defaults the CLASS_SESSION window to -7d..+30d", () => {
    expect(defaultSessionDateRange(new Date(2026, 11, 18))).toEqual({
      fromDate: "2026-12-11",
      toDate: "2027-01-17",
    });
  });

  it("maps structured option fields into a subtitle without parsing description", () => {
    const target = optionToSelectedTarget({
      type: "CLASS_SESSION",
      id: "s1",
      displayName: "Buổi 1",
      description: "ignored",
      courseName: "Taekwondo A",
      sessionDate: "2026-12-20",
      startTime: "18:00",
      endTime: "19:00",
    });
    expect(target.subtitle).toBe("20/12/2026 · 18:00-19:00 · Taekwondo A");
    expect(target.meta?.sessionDate).toBe("2026-12-20");
  });
});
