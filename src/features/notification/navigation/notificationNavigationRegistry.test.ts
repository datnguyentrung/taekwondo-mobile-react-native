import {
  parseNotificationPayload,
  resolveNotificationHref,
} from "./notificationNavigationRegistry";

describe("notificationNavigationRegistry", () => {
  it("resolves SESSION_ATTENDANCE using payload classSessionId", () => {
    const href = resolveNotificationHref({
      referenceType: "SESSION_ATTENDANCE",
      referenceId: "att-1",
      payload: JSON.stringify({
        event: "ATTENDANCE_RECORDED",
        classSessionId: "sess-123",
      }),
    });
    expect(href).toBe("/(app)/class-sessions/sess-123");
  });

  it("supports legacy ARRAY payload for COURSE_SCHEDULE_CHANGE", () => {
    const href = resolveNotificationHref({
      referenceType: "COURSE_SCHEDULE_CHANGE",
      referenceId: "course-fallback",
      payload: JSON.stringify([{ courseId: "course-999" }]),
    });
    expect(href).toBe("/(app)/courses/course-999/schedules");
  });

  it("returns null safely for unknown referenceType or invalid JSON payload", () => {
    expect(
      resolveNotificationHref({
        referenceType: "UNKNOWN_REF",
        referenceId: "123",
        payload: "{bad-json",
      }),
    ).toBeNull();

    expect(parseNotificationPayload("{bad-json")).toEqual({
      objectPayload: null,
      arrayPayload: null,
    });
  });

  it("resolves finance and security routes, and ignores device alerts", () => {
    expect(
      resolveNotificationHref({
        referenceType: "WALLET_TOP_UP_REQUEST",
        referenceId: "req-1",
        payload: "{}",
      }),
    ).toBe("/(app)/account/wallet/pending-requests");

    expect(
      resolveNotificationHref({
        referenceType: "ACCOUNT_SECURITY",
        referenceId: "user-1",
        payload: "{}",
      }),
    ).toBe("/(app)/account");

    expect(
      resolveNotificationHref({
        referenceType: "DEVICE_ALERT",
        referenceId: "dev-1",
        payload: "{}",
      }),
    ).toBeNull();
  });

  it("resolves CRM, Marketing, and BeltExam deep links to domain screens", () => {
    expect(
      resolveNotificationHref({
        referenceType: "LEAD",
        referenceId: "lead-1",
        payload: JSON.stringify({ leadId: "lead-1" }),
      }),
    ).toBe("/(app)/marketing/leads/lead-1");

    expect(
      resolveNotificationHref({
        referenceType: "TRIAL_REGISTRATION",
        referenceId: "trial-1",
        payload: JSON.stringify({ classSessionId: "sess-9" }),
      }),
    ).toBe("/(app)/class-sessions/sess-9/trial-students");

    expect(
      resolveNotificationHref({
        referenceType: "MARKETING_TARGET",
        referenceId: "tgt-1",
        payload: JSON.stringify({ marketingTeamId: "team-2" }),
      }),
    ).toBe("/(app)/marketing/groups/team-2/kpi");

    expect(
      resolveNotificationHref({
        referenceType: "MARKETING_SOCIAL_ACCOUNT",
        referenceId: "acc-3",
        payload: JSON.stringify({ marketingSocialAccountId: "acc-3" }),
      }),
    ).toBe("/(app)/marketing/social-accounts/acc-3");

    expect(
      resolveNotificationHref({
        referenceType: "BELT_EXAM",
        referenceId: "exam-1",
        payload: "{}",
      }),
    ).toBe("/(app)/account/general-info");
  });
});
