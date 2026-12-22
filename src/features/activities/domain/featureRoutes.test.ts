import { featureForPath } from "./featureRoutes";

describe("featureForPath", () => {
  it.each([
    ["/courses/123/schedules", undefined, "course-list"],
    ["/account/courses/123", undefined, "course-list"],
    ["/account/course-registration", undefined, "course-list"],
    ["/history/student", undefined, "attendance-history"],
    ["/students/123", "coach", "student-list"],
    ["/students/123", undefined, "student-list"],
    ["/coaches", undefined, "student-list"],
    ["/admin/permissions/12/edit", undefined, "role-permission-admin"],
    ["/admin/leave-requests", undefined, "leave-request-review"],
    ["/marketing/content/12", undefined, "marketing-content"],
    ["/marketing/leads/12", undefined, "marketing-leads"],
    ["/marketing/staff/12", undefined, "marketing-team"],
    ["/marketing", undefined, "marketing-overview"],
    ["/tkd/practice/123", undefined, "sparring"],
    ["/practice/123", undefined, "sparring"],
  ])("maps %s to its feature", (path, personType, expected) => {
    expect(featureForPath(path, personType)).toBe(expected);
  });

  it("does not match unrelated paths or prefixes", () => {
    expect(featureForPath("/account/development-features")).toBeUndefined();
    expect(featureForPath("/courses-other")).toBeUndefined();
  });
});
