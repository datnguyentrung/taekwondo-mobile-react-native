import {
  createEnumContract,
  LeadAcquisitionSourceContract,
  LeadStatusContract,
  TrialRegistrationStatusContract,
} from "./java-enums";
import * as JavaEnums from "./java-enums";

describe("java-enums contract", () => {
  it("exports LeadAcquisitionSource with DIRECT and LeadStatus", () => {
    expect(LeadAcquisitionSourceContract.isValidCode("DIRECT")).toBe(true);
    expect(LeadAcquisitionSourceContract.isValidCode("UNKNOWN_NEW")).toBe(false);
    expect(LeadStatusContract.isValidCode("NEW")).toBe(true);
  });

  it("exports TrialRegistrationStatus with all 4 trial statuses", () => {
    expect(TrialRegistrationStatusContract.codes).toEqual([
      "BOOKED",
      "ATTENDED",
      "NO_SHOW",
      "CANCELLED",
    ]);
  });

  it("does not re-introduce removed LeadRegistrationChannel", () => {
    expect(
      (JavaEnums as Record<string, unknown>).LeadRegistrationChannelContract,
    ).toBeUndefined();
  });

  it("preserves unknown server codes on getLabel fallback", () => {
    expect(TrialRegistrationStatusContract.getLabel("FUTURE_STATUS")).toBe(
      "FUTURE_STATUS",
    );
    expect(TrialRegistrationStatusContract.getLabel(null, "Chưa rõ")).toBe(
      "Chưa rõ",
    );
  });

  it("supports duplicate-safe reverse lookup without overwriting", () => {
    const contract = createEnumContract([
      { code: "A", label: "Nhãn chung" },
      { code: "B", label: "Nhãn chung" },
      { code: "C", label: "Riêng" },
    ] as const);

    expect(contract.getCodesByLabel("Nhãn chung")).toEqual(["A", "B"]);
    expect(contract.getCodesByLabel("Riêng")).toEqual(["C"]);
    expect(contract.getCodesByLabel("Không có")).toEqual([]);
  });
});
