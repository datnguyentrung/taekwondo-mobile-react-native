import type { AnnouncementSelectedTarget } from "./announcement.types";
import {
  LARGE_SEND_ACCOUNT_THRESHOLD,
  buildRequestFingerprint,
  getConfirmationReasons,
  hasErrors,
  isPreviewExpired,
  validateContent,
  validateDraft,
} from "./announcementValidation";

const limits = {
  maxTitleLength: 10,
  maxBodyLength: 20,
  maxTargets: 2,
  maxPageSize: 100,
};
const target = (id: string): AnnouncementSelectedTarget => ({
  type: "COURSE",
  id,
  displayName: id,
});
const baseDraft = {
  title: "Tiêu đề",
  body: "Nội dung",
  urgent: false,
  targets: [target("a")],
  audiences: ["STUDENT" as const],
};

describe("validateContent", () => {
  it("requires non-blank title and body", () => {
    const errors = validateContent({ title: "  ", body: "" }, limits);
    expect(errors.title).toBeDefined();
    expect(errors.body).toBeDefined();
  });

  it("enforces limits taken from capabilities", () => {
    const errors = validateContent(
      { title: "x".repeat(11), body: "y".repeat(21) },
      limits,
    );
    expect(errors.title).toContain("10");
    expect(errors.body).toContain("20");
  });
});

describe("validateDraft", () => {
  const options = { limits, canSendUrgent: true, audiencesRequired: true };

  it("accepts a complete draft", () => {
    expect(hasErrors(validateDraft(baseDraft, options))).toBe(false);
  });

  it("flags missing targets, audiences and over-limit targets", () => {
    expect(validateDraft({ ...baseDraft, targets: [] }, options).targets).toBeDefined();
    expect(
      validateDraft({ ...baseDraft, audiences: [] }, options).audiences,
    ).toBeDefined();
    expect(
      validateDraft(
        { ...baseDraft, targets: [target("a"), target("b"), target("c")] },
        options,
      ).targets,
    ).toContain("2");
  });

  it("does not require audiences for direct-only targets", () => {
    const errors = validateDraft(
      { ...baseDraft, audiences: [] },
      { ...options, audiencesRequired: false },
    );
    expect(errors.audiences).toBeUndefined();
  });

  it("rejects urgent without permission", () => {
    expect(
      validateDraft({ ...baseDraft, urgent: true }, { ...options, canSendUrgent: false })
        .urgent,
    ).toBeDefined();
  });

  it("blocks unresolved template placeholders", () => {
    const errors = validateDraft(
      { ...baseDraft, title: "Lớp {{ten_lop}}" },
      options,
    );
    expect(errors.placeholders).toContain("{{ten_lop}}");
  });
});

describe("buildRequestFingerprint", () => {
  it("is order-insensitive for targets and audiences", () => {
    const a = buildRequestFingerprint({
      ...baseDraft,
      targets: [target("a"), target("b")],
      audiences: ["STUDENT", "GUARDIAN"],
    });
    const b = buildRequestFingerprint({
      ...baseDraft,
      targets: [target("b"), target("a")],
      audiences: ["GUARDIAN", "STUDENT"],
    });
    expect(a).toBe(b);
  });

  it.each([
    ["title", { title: "Khác" }],
    ["body", { body: "Khác" }],
    ["urgent", { urgent: true }],
    ["targets", { targets: [target("z")] }],
    ["audiences", { audiences: ["GUARDIAN" as const] }],
  ])("changes when %s changes", (_name, patch) => {
    expect(buildRequestFingerprint({ ...baseDraft, ...patch })).not.toBe(
      buildRequestFingerprint(baseDraft),
    );
  });

  it("ignores surrounding whitespace", () => {
    expect(buildRequestFingerprint({ ...baseDraft, title: "  Tiêu đề  " })).toBe(
      buildRequestFingerprint(baseDraft),
    );
  });
});

describe("getConfirmationReasons", () => {
  it("asks for confirmation on tenant-wide, large and urgent sends", () => {
    expect(
      getConfirmationReasons({
        targets: [{ type: "TENANT" }],
        urgent: true,
        preview: { uniqueAccountCount: LARGE_SEND_ACCOUNT_THRESHOLD },
      }),
    ).toEqual(["TENANT_WIDE", "LARGE", "URGENT"]);
  });

  it("needs none for a small targeted send", () => {
    expect(
      getConfirmationReasons({
        targets: [{ type: "COURSE" }],
        urgent: false,
        preview: { uniqueAccountCount: 5 },
      }),
    ).toEqual([]);
  });
});

describe("isPreviewExpired", () => {
  const preview = {
    resolvedAt: "2026-12-18T10:00:00",
    previewExpiresAt: "2026-12-18T10:10:00",
  };
  it("uses the server TTL (expires - resolved) from the receive time", () => {
    expect(isPreviewExpired(preview, 1_000, 1_000 + 9 * 60_000)).toBe(false);
    expect(isPreviewExpired(preview, 1_000, 1_000 + 11 * 60_000)).toBe(true);
  });

  it("falls back to 10 minutes without server timestamps", () => {
    expect(
      isPreviewExpired({ resolvedAt: null, previewExpiresAt: null }, 0, 11 * 60_000),
    ).toBe(true);
  });
});
