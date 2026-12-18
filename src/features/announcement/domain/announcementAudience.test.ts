import {
  defaultAudiences,
  effectiveAudiences,
  isDirectOnly,
  resolveAllowedAudiences,
} from "./announcementAudience";

describe("resolveAllowedAudiences", () => {
  it("intersects capabilities with the validated audiences", () => {
    expect(
      resolveAllowedAudiences({
        capabilityAudiences: ["STUDENT", "GUARDIAN", "STAFF"],
        validatedAudiences: ["STUDENT", "GUARDIAN"],
        targets: [{ type: "COURSE" }],
      }),
    ).toEqual(["STUDENT", "GUARDIAN"]);
  });

  it("never exposes DIRECT and falls back to capabilities before validation", () => {
    expect(
      resolveAllowedAudiences({
        capabilityAudiences: ["STUDENT", "DIRECT"],
        targets: [{ type: "COURSE" }],
      }),
    ).toEqual(["STUDENT"]);
  });

  it("drops STAFF for PERSON targets and hides selector for USER/ROLE", () => {
    expect(
      resolveAllowedAudiences({
        capabilityAudiences: ["STUDENT", "GUARDIAN", "STAFF"],
        targets: [{ type: "PERSON" }],
      }),
    ).toEqual(["STUDENT", "GUARDIAN"]);
    expect(isDirectOnly([{ type: "USER" }, { type: "ROLE" }])).toBe(true);
    expect(
      resolveAllowedAudiences({
        capabilityAudiences: ["STAFF"],
        targets: [{ type: "USER" }],
      }),
    ).toEqual([]);
  });
});

describe("effectiveAudiences", () => {
  it("defaults to students + guardians until the user touches the chips", () => {
    expect(defaultAudiences(["STUDENT", "GUARDIAN", "STAFF"])).toEqual([
      "STUDENT",
      "GUARDIAN",
    ]);
    expect(effectiveAudiences([], false, ["STUDENT", "GUARDIAN", "STAFF"])).toEqual([
      "STUDENT",
      "GUARDIAN",
    ]);
  });

  it("clips a touched selection to what is still allowed", () => {
    expect(effectiveAudiences(["STAFF", "STUDENT"], true, ["STUDENT"])).toEqual([
      "STUDENT",
    ]);
    expect(effectiveAudiences([], true, ["STUDENT"])).toEqual([]);
  });
});
