import { AxiosError, type AxiosResponse } from "axios";

import { getApiErrorMessage } from "@/infrastructure/http/httpError";

import { classifyAnnouncementError } from "./announcementErrors";

function httpError(
  status: number,
  code?: string,
  headers: Record<string, string> = {},
) {
  const response = {
    status,
    data: code ? { code } : {},
    headers,
    statusText: "",
    config: {},
  } as unknown as AxiosResponse;
  return new AxiosError("fail", "ERR_BAD_REQUEST", undefined, undefined, response);
}

describe("classifyAnnouncementError", () => {
  it("maps 409 preview codes to a re-preview action with Vietnamese copy", () => {
    const result = classifyAnnouncementError(
      httpError(409, "ANNOUNCEMENT_PREVIEW_CHANGED"),
    );
    expect(result.action).toBe("REPREVIEW");
    expect(result.message).toBe(
      "Danh sách người nhận đã thay đổi. Vui lòng xem trước lại.",
    );
  });

  it.each([
    "ANNOUNCEMENT_PREVIEW_EXPIRED",
    "ANNOUNCEMENT_PREVIEW_INVALID",
    "ANNOUNCEMENT_PREVIEW_REQUIRED",
  ])("re-previews on %s", (code) => {
    expect(classifyAnnouncementError(httpError(400, code)).action).toBe("REPREVIEW");
  });

  it("refetches capabilities on 403", () => {
    expect(
      classifyAnnouncementError(httpError(403, "ANNOUNCEMENT_ACCESS_DENIED")).action,
    ).toBe("REFETCH_CAPABILITIES");
    expect(classifyAnnouncementError(httpError(403)).action).toBe(
      "REFETCH_CAPABILITIES",
    );
  });

  it("waits on 429 using Retry-After when present", () => {
    const withHeader = classifyAnnouncementError(
      httpError(429, "ANNOUNCEMENT_RATE_LIMIT_EXCEEDED", { "retry-after": "12" }),
    );
    expect(withHeader).toMatchObject({ action: "WAIT", retryAfterSeconds: 12 });
    expect(
      classifyAnnouncementError(httpError(429)).retryAfterSeconds,
    ).toBeGreaterThan(0);
  });

  it("asks for a fresh request id on idempotency conflicts", () => {
    expect(
      classifyAnnouncementError(httpError(409, "ANNOUNCEMENT_IDEMPOTENCY_CONFLICT"))
        .action,
    ).toBe("REGENERATE_REQUEST_ID");
  });

  it("treats missing responses and 5xx as unknown send outcome", () => {
    expect(
      classifyAnnouncementError(new AxiosError("timeout", "ECONNABORTED")).action,
    ).toBe("UNKNOWN_OUTCOME");
    expect(classifyAnnouncementError(httpError(503)).action).toBe("UNKNOWN_OUTCOME");
  });

  it("leaves validation style errors alone", () => {
    expect(
      classifyAnnouncementError(httpError(400, "ANNOUNCEMENT_INVALID_CONTENT")).action,
    ).toBe("NONE");
  });
});

describe("getApiErrorMessage with announcement codes", () => {
  it.each([
    ["ANNOUNCEMENT_NO_RECIPIENTS", 422],
    ["ANNOUNCEMENT_TARGET_LIMIT_EXCEEDED", 400],
    ["ANNOUNCEMENT_URGENT_ACCESS_DENIED", 403],
    ["ANNOUNCEMENT_NOT_FOUND", 404],
    ["ANNOUNCEMENT_RETRY_NOT_ALLOWED", 409],
  ])("has dedicated copy for %s", (code, status) => {
    const message = getApiErrorMessage(httpError(status, code), "fallback");
    expect(message).not.toBe("fallback");
    expect(message).toMatch(/[ăâêôơưđáàạảãéèẹẻẽíìịỉĩóòọỏõúùụủũýỳỵỷỹ]/i);
  });
});

describe("classifyAnnouncementError - phase 5 codes", () => {
  it("maps revoked (410) to REVOKED", () => {
    const r = classifyAnnouncementError(httpError(410, "ANNOUNCEMENT_REVOKED"));
    expect(r.action).toBe("REVOKED");
    expect(r.message).toBe("Thông báo đã được thu hồi.");
  });

  it.each([
    [429, "ANNOUNCEMENT_REMIND_COOLDOWN"],
    [409, "ANNOUNCEMENT_REMIND_LIMIT_REACHED"],
    [422, "ANNOUNCEMENT_REMIND_NOTHING_TO_SEND"],
    [409, "ANNOUNCEMENT_SCHEDULE_NOT_EDITABLE"],
  ])("%s %s refetches the detail (cooldown is not a blind wait)", (status, code) => {
    const r = classifyAnnouncementError(httpError(status, code));
    expect(r.action).toBe("REFETCH_DETAIL");
    expect(r.message.length).toBeGreaterThan(5);
  });

  it("has Vietnamese copy for schedule codes", () => {
    for (const [status, code] of [
      [400, "ANNOUNCEMENT_SCHEDULE_INVALID_TIME"],
      [404, "ANNOUNCEMENT_SCHEDULED_NOT_FOUND"],
      [403, "ANNOUNCEMENT_SCHEDULE_DISABLED"],
    ] as const) {
      expect(classifyAnnouncementError(httpError(status, code)).message).toBe(
        getApiErrorMessage(httpError(status, code), ""),
      );
    }
    expect(classifyAnnouncementError(httpError(403, "ANNOUNCEMENT_SCHEDULE_DISABLED")).action).toBe(
      "REFETCH_CAPABILITIES",
    );
  });
});
