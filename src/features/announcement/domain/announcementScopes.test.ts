import { resolveCourseScopes } from "./announcementScopes";

describe("resolveCourseScopes", () => {
  it("offers every scope to a tenant sender whose course validated", () => {
    expect(
      resolveCourseScopes({
        capabilityTypes: ["TENANT", "COURSE", "COURSE_SCHEDULE", "CLASS_SESSION"],
        courseAllowed: true,
      }),
    ).toEqual(["COURSE", "COURSE_SCHEDULE", "CLASS_SESSION"]);
  });

  it("never offers COURSE when validate denied the course (assigned-only)", () => {
    expect(
      resolveCourseScopes({
        capabilityTypes: ["COURSE_SCHEDULE", "CLASS_SESSION", "PERSON"],
        courseAllowed: false,
      }),
    ).toEqual(["COURSE_SCHEDULE", "CLASS_SESSION"]);
  });

  it("does not offer COURSE from validate alone without the capability", () => {
    expect(
      resolveCourseScopes({ capabilityTypes: ["CLASS_SESSION"], courseAllowed: true }),
    ).toEqual(["CLASS_SESSION"]);
  });

  it("offers nothing while capabilities are unknown", () => {
    expect(resolveCourseScopes({ capabilityTypes: undefined, courseAllowed: true })).toEqual([]);
  });
});
